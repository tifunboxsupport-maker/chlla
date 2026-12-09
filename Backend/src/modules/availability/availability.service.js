import crypto from "node:crypto";
import {
  ActivityLog,
  SupplierProfile,
  Vehicle,
  VehicleAvailability,
  VehicleCategory,
  VehiclePricing,
} from "../../models/index.js";
import { ApiError } from "../../utils/ApiError.js";
import { distanceProvider } from "../../utils/location.js";
import { calculateVehicleFareEstimate } from "../pricing/pricing.engine.js";
import { groupIdenticalVehicles } from "../vehicle/vehicle.service.js";

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Interval convention: [startAt, endAt) — end time is EXCLUSIVE.
 * Two intervals overlap iff existing.startAt < reqEnd && existing.endAt > reqStart.
 */
const buildOverlapFilter = (vehicleId, startAt, endAt, now = new Date()) => ({
  vehicleId,
  startAt: { $lt: endAt },
  endAt: { $gt: startAt },
  $or: [
    { recordType: { $in: ["BLOCK", "MAINTENANCE"] }, status: "ACTIVE" },
    { recordType: "BOOKING", status: { $in: ["ACTIVE", "CONFIRMED"] } },
    { recordType: "HOLD", status: "ACTIVE", expiresAt: { $gt: now } },
  ],
});

export const expireStaleHolds = async (vehicleId = null) => {
  const filter = {
    recordType: "HOLD",
    status: "ACTIVE",
    expiresAt: { $lte: new Date() },
  };
  if (vehicleId) filter.vehicleId = vehicleId;

  const res = await VehicleAvailability.updateMany(filter, {
    $set: { status: "EXPIRED" },
  });
  return res.modifiedCount;
};

/**
 * Concurrency-safe per-vehicle atomic lock using MongoDB single-document findOneAndUpdate.
 * Works on both standalone MongoDB and Replica Sets/Atlas.
 */
export const withVehicleLock = async (vehicleId, fn, leaseMs = 5000) => {
  const lockId = crypto.randomUUID();
  const now = new Date();
  const lockUntil = new Date(now.getTime() + leaseMs);

  const locked = await Vehicle.findOneAndUpdate(
    {
      _id: vehicleId,
      deletedAt: null,
      $or: [
        { availabilityLockUntil: null },
        { availabilityLockUntil: { $lt: now } },
      ],
    },
    {
      $set: {
        availabilityLockUntil: lockUntil,
        availabilityLockId: lockId,
      },
    },
    { new: true }
  );

  if (!locked) {
    throw new ApiError(
      409,
      "Vehicle availability is currently being reserved by another request. Please retry."
    );
  }

  try {
    return await fn(locked);
  } finally {
    await Vehicle.updateOne(
      { _id: vehicleId, availabilityLockId: lockId },
      { $set: { availabilityLockUntil: null, availabilityLockId: null } }
    );
  }
};

/**
 * Concurrency-safe hold creation (reusable by future Booking checkout).
 */
export const createVehicleHold = async ({
  vehicleId,
  startAt,
  endAt,
  userId,
  ttlMinutes = 10,
  reason = "Temporary checkout hold",
}) => {
  if (endAt <= startAt) {
    throw new ApiError(400, "endAt must be strictly after startAt");
  }

  return withVehicleLock(vehicleId, async (vehicle) => {
    if (
      vehicle.verificationStatus !== "VERIFIED" ||
      vehicle.operationalStatus !== "ACTIVE"
    ) {
      throw new ApiError(400, "Vehicle is not eligible for reservation");
    }

    const now = new Date();
    await expireStaleHolds(vehicleId);

    const conflict = await VehicleAvailability.findOne(
      buildOverlapFilter(vehicleId, startAt, endAt, now)
    );
    if (conflict) {
      throw new ApiError(
        409,
        "Vehicle is not available for the selected date and time range"
      );
    }

    const holdToken = crypto.randomUUID();
    const expiresAt = new Date(now.getTime() + ttlMinutes * 60 * 1000);

    const hold = await VehicleAvailability.create({
      vehicleId: vehicle._id,
      supplierId: vehicle.supplierId,
      recordType: "HOLD",
      status: "ACTIVE",
      startAt,
      endAt,
      reason,
      expiresAt,
      holdToken,
      createdBy: userId,
    });

    return hold;
  });
};

const parseDateTimeWindow = (query) => {
  let startAt = query.startAt ? new Date(query.startAt) : null;
  let endAt = query.endAt ? new Date(query.endAt) : null;

  if (!startAt && query.pickupDate) {
    const timePart = query.pickupTime || "00:00";
    startAt = new Date(`${query.pickupDate}T${timePart}:00.000Z`);
  }
  if (!endAt && query.returnDate) {
    const timePart = query.returnTime || "23:59";
    endAt = new Date(`${query.returnDate}T${timePart}:00.000Z`);
  }

  if ((startAt && Number.isNaN(startAt.getTime())) || (endAt && Number.isNaN(endAt.getTime()))) {
    throw new ApiError(400, "Invalid pickup or return date/time format");
  }

  if (startAt && !endAt) {
    endAt = new Date(startAt.getTime() + 24 * 60 * 60 * 1000);
  }

  if (startAt && endAt && endAt <= startAt) {
    throw new ApiError(400, "Return date/time must be after pickup date/time");
  }

  return { startAt, endAt };
};

export const searchAvailableVehicles = async (query) => {
  const { startAt, endAt } = parseDateTimeWindow(query);
  const now = new Date();

  await expireStaleHolds();

  const activeCategories = await VehicleCategory.find({ isActive: true }).select(
    "_id slug name"
  );
  const activeCatIds = activeCategories.map((c) => c._id);

  const filter = {
    verificationStatus: "VERIFIED",
    operationalStatus: "ACTIVE",
    deletedAt: null,
    categoryId: { $in: activeCatIds },
  };

  if (query.categorySlug) {
    const cat = activeCategories.find((c) => c.slug === query.categorySlug);
    if (!cat) {
      return {
        vehicles: [],
        pagination: { total: 0, page: query.page, limit: query.limit, totalPages: 0 },
      };
    }
    filter.categoryId = cat._id;
  } else if (query.categoryId) {
    filter.categoryId = query.categoryId;
  }

  if (query.pickupCity) {
    const cityRegex = new RegExp(escapeRegex(query.pickupCity), "i");
    filter.$or = [{ city: cityRegex }, { operatingLocations: cityRegex }];
  }

  if (query.passengerCount) {
    filter.seatingCapacity = { $gte: query.passengerCount };
  }
  if (query.luggageCapacity !== undefined) {
    filter.luggageCapacity = { $gte: query.luggageCapacity };
  }
  if (query.fuelType) filter.fuelType = query.fuelType;
  if (query.transmissionType) filter.transmissionType = query.transmissionType;
  if (query.operatingMode) {
    filter.operatingMode = { $in: [query.operatingMode, "BOTH"] };
  }
  if (query.serviceType) {
    filter.serviceTypes = query.serviceType;
  }
  if (query.features) {
    const featureList = query.features
      .split(",")
      .map((f) => f.trim())
      .filter(Boolean);
    if (featureList.length > 0) {
      filter.features = { $all: featureList };
    }
  }

  // Exclude vehicles with overlapping availability blocks/holds/bookings
  if (startAt && endAt) {
    const busyVehicleIds = await VehicleAvailability.distinct("vehicleId", {
      startAt: { $lt: endAt },
      endAt: { $gt: startAt },
      $or: [
        { recordType: { $in: ["BLOCK", "MAINTENANCE"] }, status: "ACTIVE" },
        { recordType: "BOOKING", status: { $in: ["ACTIVE", "CONFIRMED"] } },
        { recordType: "HOLD", status: "ACTIVE", expiresAt: { $gt: now } },
      ],
    });
    if (busyVehicleIds.length > 0) {
      filter._id = { $nin: busyVehicleIds };
    }
  }

  const candidates = await Vehicle.find(filter)
    .select(
      "categoryId supplierId vehicleName brand model manufacturingYear vehicleType transmissionType fuelType seatingCapacity luggageCapacity acAvailable description images features operatingMode serviceTypes city operatingLocations"
    )
    .populate("categoryId", "name slug vehicleType displayImage")
    .populate("supplierId", "businessName brandName city verificationStatus");

  const candidateIds = candidates.map((c) => c._id);
  const samplePricings = await VehiclePricing.find({
    vehicleId: { $in: candidateIds },
    isActive: true,
    approvalStatus: "APPROVED",
    deletedAt: null,
  })
    .select("vehicleId perKmRate perDayRate baseFare")
    .lean();

  const samplePricingMap = new Map();
  for (const sp of samplePricings) {
    const key = sp.vehicleId.toString();
    if (!samplePricingMap.has(key)) {
      samplePricingMap.set(key, sp);
    }
  }

  const resolvedDist = await distanceProvider.resolveDistanceKm({
    providedDistanceKm: query.estimatedDistanceKm,
  });

  const enriched = [];
  for (const v of candidates) {
    let pricingEstimate = null;
    if (query.serviceType) {
      const mode =
        query.operatingMode ||
        (v.operatingMode === "BOTH" ? "WITH_DRIVER" : v.operatingMode);
      const needsDistance = ["ONE_WAY", "ROUND_TRIP", "OUTSTATION"].includes(
        query.serviceType
      );

      if (needsDistance && resolvedDist.distanceKm === null) {
        pricingEstimate = {
          available: false,
          reason:
            "Estimated distance (estimatedDistanceKm) is required for distance-based fare estimation",
        };
      } else {
        try {
          const est = await calculateVehicleFareEstimate({
            vehicleId: v._id.toString(),
            serviceType: query.serviceType,
            operatingMode: mode,
            city: query.pickupCity || v.city,
            estimatedDistanceKm: resolvedDist.distanceKm || 0,
            startDateTime: startAt || new Date(),
            endDateTime: endAt || undefined,
          });
          pricingEstimate = { available: true, ...est };
        } catch {
          pricingEstimate = {
            available: false,
            reason: "No pricing rule configured for this service combination",
          };
        }
      }
    }

    const numericPrice = pricingEstimate?.available
      ? pricingEstimate.breakdown.nonRefundableEstimatedTotal
      : null;

    if (query.minPrice !== undefined && (numericPrice === null || numericPrice < query.minPrice)) {
      continue;
    }
    if (query.maxPrice !== undefined && (numericPrice === null || numericPrice > query.maxPrice)) {
      continue;
    }

    const sp = samplePricingMap.get(v._id.toString());
    enriched.push({
      id: v._id,
      vehicleName: v.vehicleName,
      brand: v.brand,
      model: v.model,
      manufacturingYear: v.manufacturingYear,
      category: v.categoryId,
      images: v.images,
      seatingCapacity: v.seatingCapacity,
      luggageCapacity: v.luggageCapacity,
      transmissionType: v.transmissionType,
      fuelType: v.fuelType,
      acAvailable: v.acAvailable,
      features: v.features,
      operatingMode: v.operatingMode,
      serviceTypes: v.serviceTypes,
      city: v.city,
      perKmRate: sp?.perKmRate || 0,
      baseFare: sp?.baseFare || 0,
      perDayRate: sp?.perDayRate || 0,
      availabilityStatus: "AVAILABLE",
      pricingEstimate,
    });
  }

  const grouped = groupIdenticalVehicles(enriched);

  grouped.sort((a, b) => {
    if (query.sortBy === "price_asc") {
      return (
        (a.pricingEstimate?.breakdown?.nonRefundableEstimatedTotal ?? Infinity) -
        (b.pricingEstimate?.breakdown?.nonRefundableEstimatedTotal ?? Infinity)
      );
    }
    if (query.sortBy === "price_desc") {
      return (
        (b.pricingEstimate?.breakdown?.nonRefundableEstimatedTotal ?? -Infinity) -
        (a.pricingEstimate?.breakdown?.nonRefundableEstimatedTotal ?? -Infinity)
      );
    }
    if (query.sortBy === "capacity_desc") {
      return b.seatingCapacity - a.seatingCapacity;
    }
    return a.seatingCapacity - b.seatingCapacity;
  });

  const total = grouped.length;
  const startIdx = (query.page - 1) * query.limit;
  const paged = grouped.slice(startIdx, startIdx + query.limit);

  return {
    vehicles: paged,
    pagination: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit),
    },
  };
};

export const getPublicVehicleAvailability = async (vehicleId, { startAt, endAt }) => {
  const vehicle = await Vehicle.findOne({
    _id: vehicleId,
    verificationStatus: "VERIFIED",
    operationalStatus: "ACTIVE",
    deletedAt: null,
  });

  if (!vehicle) {
    throw new ApiError(404, "Eligible vehicle not found");
  }

  const now = new Date();
  await expireStaleHolds(vehicleId);

  const windowStart = startAt || now;
  const windowEnd =
    endAt || new Date(windowStart.getTime() + 30 * 24 * 60 * 60 * 1000);

  const busyWindows = await VehicleAvailability.find({
    vehicleId,
    startAt: { $lt: windowEnd },
    endAt: { $gt: windowStart },
    $or: [
      { recordType: { $in: ["BLOCK", "MAINTENANCE"] }, status: "ACTIVE" },
      { recordType: "BOOKING", status: { $in: ["ACTIVE", "CONFIRMED"] } },
      { recordType: "HOLD", status: "ACTIVE", expiresAt: { $gt: now } },
    ],
  })
    .select("recordType startAt endAt -_id")
    .sort({ startAt: 1 });

  return {
    vehicleId,
    available: busyWindows.length === 0,
    window: { startAt: windowStart, endAt: windowEnd, endExclusive: true },
    unavailableSlots: busyWindows,
  };
};

export const checkVehicleAvailability = async (input) => {
  const vehicle = await Vehicle.findOne({
    _id: input.vehicleId,
    verificationStatus: "VERIFIED",
    operationalStatus: "ACTIVE",
    deletedAt: null,
  });

  if (!vehicle) {
    return { available: false, reason: "Vehicle is not verified or active" };
  }

  if (input.serviceType && !vehicle.serviceTypes.includes(input.serviceType)) {
    return {
      available: false,
      reason: `Vehicle does not support ${input.serviceType}`,
    };
  }

  if (
    input.operatingMode &&
    vehicle.operatingMode !== "BOTH" &&
    vehicle.operatingMode !== input.operatingMode
  ) {
    return {
      available: false,
      reason: `Vehicle does not support ${input.operatingMode}`,
    };
  }

  const searchCity = input.pickupLocation?.city || input.city;
  if (searchCity) {
    const lower = searchCity.toLowerCase();
    const matchesCity =
      vehicle.city.toLowerCase() === lower ||
      (vehicle.operatingLocations || []).some((l) => l.toLowerCase() === lower);
    if (!matchesCity) {
      return {
        available: false,
        reason: `Vehicle does not operate in ${searchCity}`,
      };
    }
  }

  const now = new Date();
  await expireStaleHolds(input.vehicleId);

  const conflict = await VehicleAvailability.findOne(
    buildOverlapFilter(input.vehicleId, input.startAt, input.endAt, now)
  );

  if (conflict) {
    return {
      available: false,
      reason: `Vehicle is unavailable due to ${conflict.recordType}`,
    };
  }

  let pricingEstimate = null;
  if (input.serviceType && input.operatingMode) {
    try {
      pricingEstimate = await calculateVehicleFareEstimate({
        vehicleId: input.vehicleId,
        serviceType: input.serviceType,
        operatingMode: input.operatingMode,
        city: searchCity || vehicle.city,
        estimatedDistanceKm: input.estimatedDistanceKm || 0,
        startDateTime: input.startAt,
        endDateTime: input.endAt,
      });
    } catch (err) {
      pricingEstimate = { available: false, reason: err.message };
    }
  }

  return {
    available: true,
    checkedAt: now.toISOString(),
    guaranteed: false,
    pricingEstimate,
  };
};

// ==================== SUPPLIER AVAILABILITY ====================

const getSupplierOrThrow = async (userId) => {
  const supplier = await SupplierProfile.findOne({ userId });
  if (!supplier) {
    throw new ApiError(404, "Supplier profile not found");
  }
  return supplier;
};

export const listSupplierAvailability = async (userId, query) => {
  const supplier = await getSupplierOrThrow(userId);
  return listAdminAvailability({ ...query, supplierId: supplier._id.toString() });
};

export const getSupplierVehicleCalendar = async (userId, vehicleId) => {
  const supplier = await getSupplierOrThrow(userId);
  const vehicle = await Vehicle.findOne({
    _id: vehicleId,
    supplierId: supplier._id,
    deletedAt: null,
  });
  if (!vehicle) {
    throw new ApiError(404, "Vehicle not found");
  }
  await expireStaleHolds(vehicleId);
  return VehicleAvailability.find({ vehicleId, status: { $in: ["ACTIVE", "CONFIRMED"] } }).sort({
    startAt: 1,
  });
};

export const createSupplierBlock = async (userId, payload) => {
  const supplier = await getSupplierOrThrow(userId);
  const vehicle = await Vehicle.findOne({
    _id: payload.vehicleId,
    supplierId: supplier._id,
    deletedAt: null,
  });
  if (!vehicle) {
    throw new ApiError(404, "Vehicle not found");
  }

  return withVehicleLock(payload.vehicleId, async () => {
    const now = new Date();
    await expireStaleHolds(payload.vehicleId);

    const bookingOrHoldConflict = await VehicleAvailability.findOne({
      vehicleId: payload.vehicleId,
      startAt: { $lt: payload.endAt },
      endAt: { $gt: payload.startAt },
      $or: [
        { recordType: "BOOKING", status: { $in: ["ACTIVE", "CONFIRMED"] } },
        { recordType: "HOLD", status: "ACTIVE", expiresAt: { $gt: now } },
      ],
    });

    if (bookingOrHoldConflict) {
      throw new ApiError(
        409,
        "Cannot block dates that conflict with a confirmed booking or active hold"
      );
    }

    const block = await VehicleAvailability.create({
      vehicleId: vehicle._id,
      supplierId: supplier._id,
      recordType: payload.recordType,
      status: "ACTIVE",
      startAt: payload.startAt,
      endAt: payload.endAt,
      reason: payload.reason,
      createdBy: userId,
    });

    await ActivityLog.create({
      actorUserId: userId,
      action: "SUPPLIER_VEHICLE_BLOCK_CREATED",
      entityType: "VehicleAvailability",
      entityId: block._id.toString(),
      changes: {
        vehicleId: vehicle._id.toString(),
        recordType: block.recordType,
        startAt: block.startAt,
        endAt: block.endAt,
      },
    });

    return block;
  });
};

export const removeSupplierBlock = async (userId, blockId) => {
  const supplier = await getSupplierOrThrow(userId);
  const block = await VehicleAvailability.findOne({
    _id: blockId,
    supplierId: supplier._id,
  });

  if (!block) {
    throw new ApiError(404, "Availability block not found");
  }

  if (!["BLOCK", "MAINTENANCE"].includes(block.recordType)) {
    throw new ApiError(403, "Suppliers cannot delete bookings or holds");
  }

  if (block.isAdminOverride) {
    throw new ApiError(403, "Only administrators can remove admin-override blocks");
  }

  block.status = "CANCELLED";
  await block.save();

  await ActivityLog.create({
    actorUserId: userId,
    action: "SUPPLIER_VEHICLE_BLOCK_REMOVED",
    entityType: "VehicleAvailability",
    entityId: block._id.toString(),
    changes: { status: "CANCELLED" },
  });
};

// ==================== ADMIN AVAILABILITY ====================

export const listAdminAvailability = async ({
  page = 1,
  limit = 20,
  vehicleId,
  supplierId,
  recordType,
  status,
}) => {
  const filter = {};
  if (vehicleId) filter.vehicleId = vehicleId;
  if (supplierId) filter.supplierId = supplierId;
  if (recordType) filter.recordType = recordType;
  if (status) filter.status = status;

  const skip = (page - 1) * limit;
  const [records, total] = await Promise.all([
    VehicleAvailability.find(filter)
      .populate("vehicleId", "vehicleName registrationNumber city")
      .populate("supplierId", "businessName brandName")
      .sort({ startAt: 1 })
      .skip(skip)
      .limit(limit),
    VehicleAvailability.countDocuments(filter),
  ]);

  return {
    records,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const getAdminVehicleCalendar = async (vehicleId) => {
  const vehicle = await Vehicle.findOne({ _id: vehicleId, deletedAt: null });
  if (!vehicle) throw new ApiError(404, "Vehicle not found");
  await expireStaleHolds(vehicleId);
  return VehicleAvailability.find({ vehicleId }).sort({ startAt: 1 });
};

export const createAdminBlock = async (actorUser, payload) => {
  const vehicle = await Vehicle.findOne({
    _id: payload.vehicleId,
    deletedAt: null,
  });
  if (!vehicle) throw new ApiError(404, "Vehicle not found");

  const block = await VehicleAvailability.create({
    vehicleId: vehicle._id,
    supplierId: vehicle.supplierId,
    recordType: payload.recordType,
    status: "ACTIVE",
    startAt: payload.startAt,
    endAt: payload.endAt,
    reason: payload.reason,
    isAdminOverride: true,
    createdBy: actorUser.id,
  });

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_VEHICLE_BLOCK_CREATED",
    entityType: "VehicleAvailability",
    entityId: block._id.toString(),
    changes: {
      vehicleId: vehicle._id.toString(),
      recordType: block.recordType,
      isAdminOverride: true,
    },
  });

  return block;
};

export const updateAdminBlock = async (actorUser, id, updates) => {
  const block = await VehicleAvailability.findByIdAndUpdate(
    id,
    { $set: { ...updates, isAdminOverride: true } },
    { new: true, runValidators: true }
  );
  if (!block) throw new ApiError(404, "Availability record not found");

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_VEHICLE_BLOCK_UPDATED",
    entityType: "VehicleAvailability",
    entityId: block._id.toString(),
    changes: { updatedFields: Object.keys(updates) },
  });

  return block;
};

export const deleteAdminBlock = async (actorUser, id) => {
  const block = await VehicleAvailability.findByIdAndDelete(id);
  if (!block) throw new ApiError(404, "Availability record not found");

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_VEHICLE_BLOCK_DELETED",
    entityType: "VehicleAvailability",
    entityId: id,
    changes: { recordType: block.recordType, vehicleId: block.vehicleId.toString() },
  });
};
