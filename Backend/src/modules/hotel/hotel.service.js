import {
  ActivityLog,
  Hotel,
  HotelPricingRule,
  RoomInventory,
  RoomType,
  SupplierProfile,
} from "../../models/index.js";
import { ApiError } from "../../utils/ApiError.js";
import {
  calculateHotelStayAvailabilityAndPrice,
  enumerateStayNights,
  toUtcMidnight,
} from "./hotelPricing.engine.js";

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const toSlug = (name) =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const getSupplierOrThrow = async (userId) => {
  const supplier = await SupplierProfile.findOne({ userId });
  if (!supplier) {
    throw new ApiError(404, "Supplier profile not found");
  }
  return supplier;
};

// ==================== SUPPLIER HOTELS & ROOMS ====================

export const createSupplierHotel = async (userId, payload) => {
  const supplier = await getSupplierOrThrow(userId);
  let slug = payload.slug || toSlug(payload.name);

  const dup = await Hotel.findOne({ slug });
  if (dup) {
    slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
  }

  const hotel = await Hotel.create({
    ...payload,
    slug,
    supplierId: supplier._id,
    status: "DRAFT",
    isActive: true,
    createdBy: userId,
  });

  await ActivityLog.create({
    actorUserId: userId,
    action: "HOTEL_CREATED",
    entityType: "Hotel",
    entityId: hotel._id.toString(),
    changes: { name: hotel.name, city: hotel.city },
  });

  return hotel;
};

export const listSupplierHotels = async (userId, { page = 1, limit = 20 }) => {
  const supplier = await getSupplierOrThrow(userId);
  const filter = { supplierId: supplier._id, deletedAt: null };
  const skip = (page - 1) * limit;

  const [hotels, total] = await Promise.all([
    Hotel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Hotel.countDocuments(filter),
  ]);

  return {
    hotels,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const getSupplierHotelById = async (userId, hotelId) => {
  const supplier = await getSupplierOrThrow(userId);
  const hotel = await Hotel.findOne({
    _id: hotelId,
    supplierId: supplier._id,
    deletedAt: null,
  }).select("+contactDetails +adminNotes +statusHistory");

  if (!hotel) throw new ApiError(404, "Hotel not found");
  const rooms = await RoomType.find({ hotelId: hotel._id, deletedAt: null });
  return { hotel, rooms };
};

export const updateSupplierHotel = async (userId, hotelId, updates) => {
  const supplier = await getSupplierOrThrow(userId);
  const hotel = await Hotel.findOne({
    _id: hotelId,
    supplierId: supplier._id,
    deletedAt: null,
  });
  if (!hotel) throw new ApiError(404, "Hotel not found");

  if (updates.slug && updates.slug !== hotel.slug) {
    const dup = await Hotel.findOne({ slug: updates.slug, _id: { $ne: hotelId } });
    if (dup) throw new ApiError(409, "Hotel slug already in use");
  }

  Object.assign(hotel, updates, { updatedBy: userId });
  await hotel.save();

  await ActivityLog.create({
    actorUserId: userId,
    action: "HOTEL_UPDATED",
    entityType: "Hotel",
    entityId: hotel._id.toString(),
    changes: { updatedFields: Object.keys(updates) },
  });

  return hotel;
};

export const submitSupplierHotel = async (userId, hotelId) => {
  const supplier = await getSupplierOrThrow(userId);
  const hotel = await Hotel.findOne({
    _id: hotelId,
    supplierId: supplier._id,
    deletedAt: null,
  }).select("+statusHistory");

  if (!hotel) throw new ApiError(404, "Hotel not found");
  if (!["DRAFT", "REJECTED"].includes(hotel.status)) {
    throw new ApiError(400, `Cannot submit hotel from status ${hotel.status}`);
  }

  const fromStatus = hotel.status;
  hotel.status = "SUBMITTED";
  hotel.statusHistory.push({
    fromStatus,
    toStatus: "SUBMITTED",
    remarks: "Submitted by supplier for review",
    changedBy: userId,
  });
  await hotel.save();

  await ActivityLog.create({
    actorUserId: userId,
    action: "HOTEL_SUBMITTED",
    entityType: "Hotel",
    entityId: hotel._id.toString(),
    changes: { from: fromStatus, to: "SUBMITTED" },
  });

  return hotel;
};

export const createRoomType = async (
  actorUser,
  hotelId,
  payload,
  { supplierUserId = null } = {}
) => {
  const filter = { _id: hotelId, deletedAt: null };
  if (supplierUserId) {
    const supplier = await getSupplierOrThrow(supplierUserId);
    filter.supplierId = supplier._id;
  }

  const hotel = await Hotel.findOne(filter);
  if (!hotel) throw new ApiError(404, "Hotel not found");

  const roomType = await RoomType.create({
    ...payload,
    hotelId: hotel._id,
    supplierId: hotel.supplierId,
  });

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ROOM_TYPE_CREATED",
    entityType: "RoomType",
    entityId: roomType._id.toString(),
    changes: { hotelId: hotel._id.toString(), name: roomType.name },
  });

  return roomType;
};

export const updateRoomType = async (
  actorUser,
  roomId,
  updates,
  { supplierUserId = null } = {}
) => {
  const filter = { _id: roomId, deletedAt: null };
  if (supplierUserId) {
    const supplier = await getSupplierOrThrow(supplierUserId);
    filter.supplierId = supplier._id;
  }

  const roomType = await RoomType.findOneAndUpdate(
    filter,
    { $set: updates },
    { new: true, runValidators: true }
  );
  if (!roomType) throw new ApiError(404, "Room type not found");

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ROOM_TYPE_UPDATED",
    entityType: "RoomType",
    entityId: roomType._id.toString(),
    changes: { updatedFields: Object.keys(updates) },
  });

  return roomType;
};

// ==================== INVENTORY & PRICING RULES ====================

const enumerateInclusiveDates = (startDate, endDate) => {
  const start = toUtcMidnight(startDate);
  const end = toUtcMidnight(endDate);
  if (end < start) throw new ApiError(400, "endDate must be >= startDate");

  const dates = [];
  const cursor = new Date(start);
  while (cursor <= end) {
    dates.push(new Date(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
};

export const upsertHotelInventory = async (
  actorUser,
  hotelId,
  payload,
  { supplierUserId = null } = {}
) => {
  const filter = { _id: hotelId, deletedAt: null };
  if (supplierUserId) {
    const supplier = await getSupplierOrThrow(supplierUserId);
    filter.supplierId = supplier._id;
  }

  const hotel = await Hotel.findOne(filter);
  if (!hotel) throw new ApiError(404, "Hotel not found");

  const roomType = await RoomType.findOne({
    _id: payload.roomTypeId,
    hotelId: hotel._id,
    deletedAt: null,
  });
  if (!roomType) throw new ApiError(404, "Room type not found for this hotel");

  const dates = enumerateInclusiveDates(payload.startDate, payload.endDate);
  if (dates.length > 366) {
    throw new ApiError(400, "Cannot update more than 366 days in a single call");
  }

  const updatedRecords = [];

  for (const date of dates) {
    if (payload.blockDelta !== undefined) {
      // Atomic conditional update: prevents overselling or negative availableRooms
      const delta = payload.blockDelta;
      const condFilter = {
        roomTypeId: roomType._id,
        date,
        ...(delta > 0
          ? { availableRooms: { $gte: delta } }
          : { blockedRooms: { $gte: Math.abs(delta) } }),
      };

      const updated = await RoomInventory.findOneAndUpdate(
        condFilter,
        {
          $inc: { blockedRooms: delta, availableRooms: -delta },
          $set: {
            updatedBy: actorUser.id,
            ...(payload.blockReason !== undefined && {
              blockReason: payload.blockReason,
            }),
          },
        },
        { new: true }
      );

      if (!updated) {
        throw new ApiError(
          409,
          `Insufficient available/blocked rooms on ${date.toISOString().slice(0, 10)} for atomic delta (${delta})`
        );
      }
      updatedRecords.push(updated);
      continue;
    }

    const existing = await RoomInventory.findOne({
      roomTypeId: roomType._id,
      date,
    });

    const totalRooms =
      payload.totalRooms !== undefined
        ? payload.totalRooms
        : existing?.totalRooms ?? roomType.defaultTotalRooms;
    const bookedRooms = existing?.bookedRooms ?? 0;
    const blockedRooms =
      payload.blockedRooms !== undefined
        ? payload.blockedRooms
        : existing?.blockedRooms ?? 0;

    const availableRooms = totalRooms - bookedRooms - blockedRooms;
    if (availableRooms < 0) {
      throw new ApiError(
        400,
        `Negative availability on ${date.toISOString().slice(0, 10)}: total (${totalRooms}) < booked (${bookedRooms}) + blocked (${blockedRooms})`
      );
    }

    const setFields = {
      hotelId: hotel._id,
      roomTypeId: roomType._id,
      supplierId: hotel.supplierId,
      date,
      totalRooms,
      bookedRooms,
      blockedRooms,
      availableRooms,
      updatedBy: actorUser.id,
    };

    if (payload.priceOverride !== undefined)
      setFields.priceOverride = payload.priceOverride;
    if (payload.pricingTier !== undefined)
      setFields.pricingTier = payload.pricingTier;
    if (payload.minStayNights !== undefined)
      setFields.minStayNights = payload.minStayNights;
    if (payload.maxStayNights !== undefined)
      setFields.maxStayNights = payload.maxStayNights;
    if (payload.closedToArrival !== undefined)
      setFields.closedToArrival = payload.closedToArrival;
    if (payload.closedToDeparture !== undefined)
      setFields.closedToDeparture = payload.closedToDeparture;
    if (payload.blockReason !== undefined)
      setFields.blockReason = payload.blockReason;

    const doc = await RoomInventory.findOneAndUpdate(
      { roomTypeId: roomType._id, date },
      { $set: setFields },
      { new: true, upsert: true, runValidators: true }
    );
    updatedRecords.push(doc);
  }

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "HOTEL_INVENTORY_UPDATED",
    entityType: "RoomInventory",
    entityId: roomType._id.toString(),
    changes: {
      hotelId: hotel._id.toString(),
      daysUpdated: updatedRecords.length,
      startDate: payload.startDate,
      endDate: payload.endDate,
    },
  });

  return updatedRecords;
};

export const getHotelInventory = async (
  hotelId,
  { roomTypeId, startDate, endDate },
  { supplierUserId = null } = {}
) => {
  const hotelFilter = { _id: hotelId, deletedAt: null };
  if (supplierUserId) {
    const supplier = await getSupplierOrThrow(supplierUserId);
    hotelFilter.supplierId = supplier._id;
  }

  const hotel = await Hotel.findOne(hotelFilter);
  if (!hotel) throw new ApiError(404, "Hotel not found");

  const filter = { hotelId: hotel._id };
  if (roomTypeId) filter.roomTypeId = roomTypeId;
  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = toUtcMidnight(startDate);
    if (endDate) filter.date.$lte = toUtcMidnight(endDate);
  }

  return RoomInventory.find(filter)
    .populate("roomTypeId", "name basePricePerNight")
    .sort({ date: 1 });
};

export const createHotelPricingRule = async (
  actorUser,
  hotelId,
  payload,
  { supplierUserId = null } = {}
) => {
  const filter = { _id: hotelId, deletedAt: null };
  if (supplierUserId) {
    const supplier = await getSupplierOrThrow(supplierUserId);
    filter.supplierId = supplier._id;
  }
  const hotel = await Hotel.findOne(filter);
  if (!hotel) throw new ApiError(404, "Hotel not found");

  const rule = await HotelPricingRule.create({
    ...payload,
    hotelId: hotel._id,
    supplierId: hotel.supplierId,
    createdBy: actorUser.id,
  });

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "HOTEL_PRICING_RULE_CREATED",
    entityType: "HotelPricingRule",
    entityId: rule._id.toString(),
    changes: { hotelId: hotel._id.toString(), pricingTier: rule.pricingTier },
  });

  return rule;
};

// ==================== ADMIN HOTELS ====================

export const listAdminHotels = async ({
  page = 1,
  limit = 20,
  search,
  city,
  status,
  category,
}) => {
  const filter = { deletedAt: null };
  if (city) filter.city = new RegExp(escapeRegex(city), "i");
  if (status) filter.status = status;
  if (category) filter.category = category;
  if (search) {
    const r = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: r }, { city: r }, { slug: r }];
  }

  const skip = (page - 1) * limit;
  const [hotels, total] = await Promise.all([
    Hotel.find(filter)
      .populate("supplierId", "businessName brandName verificationStatus")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Hotel.countDocuments(filter),
  ]);

  return {
    hotels,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const getAdminHotelById = async (id) => {
  const hotel = await Hotel.findOne({ _id: id, deletedAt: null })
    .select("+contactDetails +adminNotes +statusHistory")
    .populate("supplierId", "businessName brandName contactPerson contactEmail");
  if (!hotel) throw new ApiError(404, "Hotel not found");
  const rooms = await RoomType.find({ hotelId: hotel._id, deletedAt: null });
  return { hotel, rooms };
};

export const adminUpdateHotel = async (actorUser, id, updates) => {
  const hotel = await Hotel.findOneAndUpdate(
    { _id: id, deletedAt: null },
    { $set: { ...updates, updatedBy: actorUser.id } },
    { new: true, runValidators: true }
  );
  if (!hotel) throw new ApiError(404, "Hotel not found");

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_HOTEL_UPDATED",
    entityType: "Hotel",
    entityId: hotel._id.toString(),
    changes: { updatedFields: Object.keys(updates) },
  });

  return hotel;
};

export const adminUpdateHotelStatus = async (
  actorUser,
  id,
  { status, isActive, remarks }
) => {
  const hotel = await Hotel.findOne({ _id: id, deletedAt: null }).select(
    "+adminNotes +statusHistory"
  );
  if (!hotel) throw new ApiError(404, "Hotel not found");

  const fromStatus = hotel.status;
  hotel.status = status;
  if (isActive !== undefined) hotel.isActive = isActive;
  if (remarks) hotel.adminNotes = remarks;
  hotel.updatedBy = actorUser.id;
  hotel.statusHistory.push({
    fromStatus,
    toStatus: status,
    remarks,
    changedBy: actorUser.id,
  });
  await hotel.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_HOTEL_STATUS_UPDATED",
    entityType: "Hotel",
    entityId: hotel._id.toString(),
    changes: { from: fromStatus, to: status, isActive: hotel.isActive, remarks },
  });

  return hotel;
};

// ==================== PUBLIC HOTEL SEARCH & DETAILS ====================

const PUBLIC_HOTEL_FIELDS =
  "name slug shortDescription description category starRating address city state country postalCode lat lng images amenities checkInTime checkOutTime policies cancellationPolicy rules seo";

export const listPublicHotels = async ({ city, category, page = 1, limit = 20 }) => {
  const filter = { status: "APPROVED", isActive: true, deletedAt: null };
  if (city) filter.city = new RegExp(escapeRegex(city), "i");
  if (category) filter.category = category;

  const skip = (page - 1) * limit;
  const [hotels, total] = await Promise.all([
    Hotel.find(filter)
      .select(PUBLIC_HOTEL_FIELDS)
      .sort({ starRating: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Hotel.countDocuments(filter),
  ]);

  return {
    hotels,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const getPublicHotelBySlug = async (slug) => {
  const hotel = await Hotel.findOne({
    slug: slug.toLowerCase(),
    status: "APPROVED",
    isActive: true,
    deletedAt: null,
  }).select(PUBLIC_HOTEL_FIELDS);

  if (!hotel) throw new ApiError(404, "Hotel not found");
  return hotel;
};

export const getPublicHotelRooms = async (hotelId) => {
  const hotel = await Hotel.findOne({
    _id: hotelId,
    status: "APPROVED",
    isActive: true,
    deletedAt: null,
  });
  if (!hotel) throw new ApiError(404, "Hotel not found");

  return RoomType.find({
    hotelId: hotel._id,
    isActive: true,
    deletedAt: null,
  }).select("-supplierId");
};

export const searchPublicHotels = async (input) => {
  const hotelFilter = { status: "APPROVED", isActive: true, deletedAt: null };
  if (input.city) hotelFilter.city = new RegExp(escapeRegex(input.city), "i");
  if (input.category) hotelFilter.category = input.category;
  if (input.amenities?.length > 0) {
    hotelFilter.amenities = { $all: input.amenities };
  }

  const hotels = await Hotel.find(hotelFilter).select(PUBLIC_HOTEL_FIELDS);
  const hasDates = Boolean(input.checkIn && input.checkOut);
  const nights = hasDates ? enumerateStayNights(input.checkIn, input.checkOut) : [];

  const results = [];

  for (const hotel of hotels) {
    const roomFilter = {
      hotelId: hotel._id,
      isActive: true,
      deletedAt: null,
      maxAdults: { $gte: Math.ceil(input.adults / input.rooms) },
    };
    if (input.roomTypeName) {
      roomFilter.name = new RegExp(escapeRegex(input.roomTypeName), "i");
    }
    if (input.mealPlan && input.mealPlan !== "ROOM_ONLY") {
      roomFilter.mealPlans = { $elemMatch: { plan: input.mealPlan } };
    }

    const roomTypes = await RoomType.find(roomFilter).select("-supplierId");
    if (roomTypes.length === 0) continue;

    const availableRooms = [];
    for (const rt of roomTypes) {
      if (hasDates) {
        const calc = await calculateHotelStayAvailabilityAndPrice({
          hotelId: hotel._id,
          roomTypeId: rt._id,
          checkIn: input.checkIn,
          checkOut: input.checkOut,
          rooms: input.rooms,
          adults: input.adults,
          children: input.children,
          mealPlan: input.mealPlan || "ROOM_ONLY",
        });
        if (!calc.available) continue;

        const total = calc.breakdown.totalPayableAmount;
        if (input.minPrice !== undefined && total < input.minPrice) continue;
        if (input.maxPrice !== undefined && total > input.maxPrice) continue;

        availableRooms.push({
          roomType: rt,
          pricing: calc.breakdown,
          numberOfNights: nights.length,
        });
      } else {
        const base = rt.basePricePerNight;
        if (input.minPrice !== undefined && base < input.minPrice) continue;
        if (input.maxPrice !== undefined && base > input.maxPrice) continue;

        availableRooms.push({
          roomType: rt,
          startingPricePerNight: base,
        });
      }
    }

    if (availableRooms.length === 0) continue;

    const minStartingPrice = Math.min(
      ...availableRooms.map(
        (r) => r.pricing?.totalPayableAmount ?? r.startingPricePerNight
      )
    );

    results.push({
      hotel,
      availableRooms,
      startingPrice: minStartingPrice,
    });
  }

  results.sort((a, b) => {
    if (input.sortBy === "price_desc") return b.startingPrice - a.startingPrice;
    if (input.sortBy === "star_desc") return b.hotel.starRating - a.hotel.starRating;
    if (input.sortBy === "name_asc") return a.hotel.name.localeCompare(b.hotel.name);
    return a.startingPrice - b.startingPrice;
  });

  const total = results.length;
  const startIdx = (input.page - 1) * input.limit;
  const paged = results.slice(startIdx, startIdx + input.limit);

  return {
    hotels: paged,
    pagination: {
      total,
      page: input.page,
      limit: input.limit,
      totalPages: Math.ceil(total / input.limit),
    },
  };
};
