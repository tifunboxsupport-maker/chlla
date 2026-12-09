import {
  ActivityLog,
  DriverProfile,
  SupplierProfile,
  Vehicle,
  VehicleCategory,
} from "../../models/index.js";
import { ApiError } from "../../utils/ApiError.js";
import { storageProvider } from "../../utils/storage.js";

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const toSlug = (name) =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const validateDocuments = (documents = []) => {
  for (const doc of documents) {
    storageProvider.validateDocumentMetadata({
      fileRef: doc.fileRef,
      mimeType: doc.mimeType,
    });
  }
};

// ==================== CATEGORIES ====================

export const listCategories = async ({ activeOnly = false } = {}) => {
  const filter = activeOnly ? { isActive: true } : {};
  return VehicleCategory.find(filter).sort({ displayOrder: 1, name: 1 });
};

export const createCategory = async (actorUser, payload) => {
  const slug = payload.slug || toSlug(payload.name);
  const existing = await VehicleCategory.findOne({
    $or: [{ name: payload.name }, { slug }],
  });
  if (existing) {
    throw new ApiError(409, "Vehicle category with this name or slug already exists");
  }

  const category = await VehicleCategory.create({ ...payload, slug });

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "VEHICLE_CATEGORY_CREATED",
    entityType: "VehicleCategory",
    entityId: category._id.toString(),
    changes: { name: category.name, slug: category.slug },
  });

  return category;
};

export const updateCategory = async (actorUser, id, updates) => {
  const category = await VehicleCategory.findById(id);
  if (!category) {
    throw new ApiError(404, "Vehicle category not found");
  }

  if (updates.name || updates.slug) {
    const conflict = await VehicleCategory.findOne({
      _id: { $ne: id },
      $or: [
        ...(updates.name ? [{ name: updates.name }] : []),
        ...(updates.slug ? [{ slug: updates.slug }] : []),
      ],
    });
    if (conflict) {
      throw new ApiError(409, "Category name or slug already in use");
    }
  }

  Object.assign(category, updates);
  await category.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "VEHICLE_CATEGORY_UPDATED",
    entityType: "VehicleCategory",
    entityId: category._id.toString(),
    changes: { updatedFields: Object.keys(updates) },
  });

  return category;
};

export const deleteCategory = async (actorUser, id) => {
  const category = await VehicleCategory.findById(id);
  if (!category) {
    throw new ApiError(404, "Vehicle category not found");
  }

  const inUseCount = await Vehicle.countDocuments({
    categoryId: id,
    deletedAt: null,
  });
  if (inUseCount > 0) {
    throw new ApiError(
      409,
      "Cannot delete category while active vehicles are assigned to it"
    );
  }

  await category.deleteOne();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "VEHICLE_CATEGORY_DELETED",
    entityType: "VehicleCategory",
    entityId: id,
    changes: { name: category.name },
  });
};

// ==================== SUPPLIER VEHICLES ====================

const getSupplierOrThrow = async (userId) => {
  const supplier = await SupplierProfile.findOne({ userId });
  if (!supplier) {
    throw new ApiError(
      404,
      "Supplier profile not found. Please complete your supplier profile first."
    );
  }
  return supplier;
};

export const listSupplierVehicles = async (userId, query) => {
  const supplier = await getSupplierOrThrow(userId);
  return listAdminVehicles({ ...query, supplierId: supplier._id.toString() });
};

export const getSupplierVehicleById = async (userId, vehicleId) => {
  const supplier = await getSupplierOrThrow(userId);
  const vehicle = await Vehicle.findOne({
    _id: vehicleId,
    supplierId: supplier._id,
    deletedAt: null,
  })
    .select("+compliance +documents +adminRemarks +verificationHistory +driverAssignmentHistory")
    .populate("categoryId", "name slug vehicleType")
    .populate("assignedDriverId", "licenceNumber verificationStatus availabilityStatus");

  if (!vehicle) {
    throw new ApiError(404, "Vehicle not found");
  }
  return vehicle;
};

export const createSupplierVehicle = async (userId, payload) => {
  const supplier = await getSupplierOrThrow(userId);

  const category = await VehicleCategory.findById(payload.categoryId);
  if (!category || !category.isActive) {
    throw new ApiError(400, "Invalid or inactive vehicle category");
  }

  const dup = await Vehicle.findOne({
    registrationNumber: payload.registrationNumber,
  });
  if (dup) {
    throw new ApiError(
      409,
      "A vehicle with this registration number already exists"
    );
  }

  validateDocuments(payload.documents);

  const vehicle = await Vehicle.create({
    ...payload,
    supplierId: supplier._id,
    vehicleType: payload.vehicleType || category.vehicleType,
    verificationStatus: "PENDING",
    operationalStatus: "INACTIVE",
  });

  await vehicle.populate("categoryId", "name slug vehicleType");

  await ActivityLog.create({
    actorUserId: userId,
    action: "VEHICLE_CREATED",
    entityType: "Vehicle",
    entityId: vehicle._id.toString(),
    changes: {
      registrationNumber: vehicle.registrationNumber,
      categoryId: vehicle.categoryId._id,
    },
  });

  return vehicle;
};

export const updateSupplierVehicle = async (userId, vehicleId, payload) => {
  const supplier = await getSupplierOrThrow(userId);
  const vehicle = await Vehicle.findOne({
    _id: vehicleId,
    supplierId: supplier._id,
    deletedAt: null,
  }).select("+compliance +documents");

  if (!vehicle) {
    throw new ApiError(404, "Vehicle not found");
  }

  if (payload.categoryId) {
    const category = await VehicleCategory.findById(payload.categoryId);
    if (!category || !category.isActive) {
      throw new ApiError(400, "Invalid or inactive vehicle category");
    }
  }

  if (
    payload.registrationNumber &&
    payload.registrationNumber !== vehicle.registrationNumber
  ) {
    const dup = await Vehicle.findOne({
      registrationNumber: payload.registrationNumber,
      _id: { $ne: vehicle._id },
    });
    if (dup) {
      throw new ApiError(409, "Registration number already in use");
    }
  }

  if (payload.documents) {
    validateDocuments(payload.documents);
  }

  Object.assign(vehicle, payload);
  await vehicle.save();

  await ActivityLog.create({
    actorUserId: userId,
    action: payload.documents ? "VEHICLE_DOCUMENTS_UPDATED" : "VEHICLE_UPDATED",
    entityType: "Vehicle",
    entityId: vehicle._id.toString(),
    changes: { updatedFields: Object.keys(payload) },
  });

  return vehicle;
};

export const submitSupplierVehicle = async (userId, vehicleId) => {
  const supplier = await getSupplierOrThrow(userId);
  const vehicle = await Vehicle.findOne({
    _id: vehicleId,
    supplierId: supplier._id,
    deletedAt: null,
  }).select("+verificationHistory");

  if (!vehicle) {
    throw new ApiError(404, "Vehicle not found");
  }

  if (!["PENDING", "REJECTED"].includes(vehicle.verificationStatus)) {
    throw new ApiError(
      400,
      `Cannot submit vehicle from status ${vehicle.verificationStatus}`
    );
  }

  const fromStatus = vehicle.verificationStatus;
  vehicle.verificationStatus = "UNDER_REVIEW";
  vehicle.verificationHistory.push({
    fromStatus,
    toStatus: "UNDER_REVIEW",
    remarks: "Submitted by supplier for verification",
    changedBy: userId,
  });
  await vehicle.save();

  await ActivityLog.create({
    actorUserId: userId,
    action: "VEHICLE_SUBMITTED_FOR_VERIFICATION",
    entityType: "Vehicle",
    entityId: vehicle._id.toString(),
    changes: { from: fromStatus, to: "UNDER_REVIEW" },
  });

  return vehicle;
};

export const updateSupplierVehicleStatus = async (
  userId,
  vehicleId,
  operationalStatus
) => {
  if (!["ACTIVE", "INACTIVE", "MAINTENANCE"].includes(operationalStatus)) {
    throw new ApiError(
      403,
      "Suppliers may only set status to ACTIVE, INACTIVE, or MAINTENANCE"
    );
  }

  const supplier = await getSupplierOrThrow(userId);
  const vehicle = await Vehicle.findOne({
    _id: vehicleId,
    supplierId: supplier._id,
    deletedAt: null,
  });

  if (!vehicle) {
    throw new ApiError(404, "Vehicle not found");
  }

  if (vehicle.operationalStatus === "SUSPENDED") {
    throw new ApiError(
      403,
      "Vehicle is SUSPENDED by administration and cannot be reactivated by supplier"
    );
  }

  if (operationalStatus === "ACTIVE" && vehicle.verificationStatus !== "VERIFIED") {
    throw new ApiError(
      403,
      "Vehicle must be VERIFIED before it can be activated"
    );
  }

  const prev = vehicle.operationalStatus;
  vehicle.operationalStatus = operationalStatus;
  await vehicle.save();

  await ActivityLog.create({
    actorUserId: userId,
    action: "SUPPLIER_VEHICLE_STATUS_UPDATED",
    entityType: "Vehicle",
    entityId: vehicle._id.toString(),
    changes: { from: prev, to: operationalStatus },
  });

  return vehicle;
};

// ==================== ADMIN VEHICLES ====================

export const listAdminVehicles = async ({
  page = 1,
  limit = 20,
  search,
  city,
  categoryId,
  seatingCapacity,
  fuelType,
  transmissionType,
  operatingMode,
  serviceType,
  verificationStatus,
  operationalStatus,
  supplierId,
  sortBy = "createdAt",
  sortOrder = "desc",
}) => {
  const filter = { deletedAt: null };
  if (city) filter.city = new RegExp(escapeRegex(city), "i");
  if (categoryId) filter.categoryId = categoryId;
  if (seatingCapacity) filter.seatingCapacity = { $gte: seatingCapacity };
  if (fuelType) filter.fuelType = fuelType;
  if (transmissionType) filter.transmissionType = transmissionType;
  if (operatingMode) filter.operatingMode = operatingMode;
  if (serviceType) filter.serviceTypes = serviceType;
  if (verificationStatus) filter.verificationStatus = verificationStatus;
  if (operationalStatus) filter.operationalStatus = operationalStatus;
  if (supplierId) filter.supplierId = supplierId;

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { vehicleName: safeRegex },
      { brand: safeRegex },
      { model: safeRegex },
      { registrationNumber: safeRegex },
      { city: safeRegex },
    ];
  }

  const skip = (page - 1) * limit;
  const sort = { [sortBy]: sortOrder === "asc" ? 1 : -1 };

  const [vehicles, total] = await Promise.all([
    Vehicle.find(filter)
      .populate("categoryId", "name slug vehicleType")
      .populate("supplierId", "businessName brandName supplierType")
      .populate("assignedDriverId", "licenceNumber verificationStatus availabilityStatus")
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Vehicle.countDocuments(filter),
  ]);

  return {
    vehicles,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const getAdminVehicleById = async (vehicleId) => {
  const vehicle = await Vehicle.findOne({ _id: vehicleId, deletedAt: null })
    .select("+compliance +documents +adminRemarks +verificationHistory +driverAssignmentHistory")
    .populate("categoryId", "name slug vehicleType")
    .populate("supplierId", "businessName brandName supplierType contactPerson")
    .populate("assignedDriverId", "licenceNumber verificationStatus availabilityStatus");

  if (!vehicle) {
    throw new ApiError(404, "Vehicle not found");
  }
  return vehicle;
};

export const updateAdminVehicle = async (actorUser, vehicleId, payload) => {
  const vehicle = await Vehicle.findOne({
    _id: vehicleId,
    deletedAt: null,
  }).select("+compliance +documents");

  if (!vehicle) {
    throw new ApiError(404, "Vehicle not found");
  }

  if (payload.documents) {
    validateDocuments(payload.documents);
  }

  Object.assign(vehicle, payload);
  await vehicle.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_VEHICLE_UPDATED",
    entityType: "Vehicle",
    entityId: vehicle._id.toString(),
    changes: { updatedFields: Object.keys(payload) },
  });

  return vehicle;
};

export const verifyVehicle = async (
  actorUser,
  vehicleId,
  { verificationStatus, remarks, activateImmediately }
) => {
  const vehicle = await Vehicle.findOne({
    _id: vehicleId,
    deletedAt: null,
  }).select("+adminRemarks +verificationHistory");

  if (!vehicle) {
    throw new ApiError(404, "Vehicle not found");
  }

  const fromStatus = vehicle.verificationStatus;
  vehicle.verificationStatus = verificationStatus;
  if (remarks) vehicle.adminRemarks = remarks;

  if (verificationStatus === "VERIFIED" && activateImmediately) {
    vehicle.operationalStatus = "ACTIVE";
  } else if (verificationStatus === "REJECTED") {
    vehicle.operationalStatus = "INACTIVE";
  }

  vehicle.verificationHistory.push({
    fromStatus,
    toStatus: verificationStatus,
    remarks,
    changedBy: actorUser.id,
  });

  await vehicle.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "VEHICLE_VERIFICATION_UPDATED",
    entityType: "Vehicle",
    entityId: vehicle._id.toString(),
    changes: { from: fromStatus, to: verificationStatus, remarks },
  });

  return vehicle;
};

export const updateAdminVehicleStatus = async (
  actorUser,
  vehicleId,
  operationalStatus
) => {
  const vehicle = await Vehicle.findOne({ _id: vehicleId, deletedAt: null });
  if (!vehicle) {
    throw new ApiError(404, "Vehicle not found");
  }

  if (operationalStatus === "ACTIVE" && vehicle.verificationStatus !== "VERIFIED") {
    throw new ApiError(
      400,
      "Cannot activate an unverified vehicle"
    );
  }

  const prev = vehicle.operationalStatus;
  vehicle.operationalStatus = operationalStatus;
  await vehicle.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_VEHICLE_STATUS_UPDATED",
    entityType: "Vehicle",
    entityId: vehicle._id.toString(),
    changes: { from: prev, to: operationalStatus },
  });

  return vehicle;
};

export const softDeleteVehicle = async (actorUser, vehicleId) => {
  const vehicle = await Vehicle.findOne({ _id: vehicleId, deletedAt: null });
  if (!vehicle) {
    throw new ApiError(404, "Vehicle not found");
  }

  vehicle.deletedAt = new Date();
  vehicle.operationalStatus = "INACTIVE";
  await vehicle.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "VEHICLE_SOFT_DELETED",
    entityType: "Vehicle",
    entityId: vehicle._id.toString(),
    changes: { deletedAt: vehicle.deletedAt },
  });
};

// ==================== DRIVER ASSOCIATION ====================

export const assignDriverToVehicle = async (
  actorUser,
  vehicleId,
  { driverId, notes },
  { supplierUserId = null } = {}
) => {
  const filter = { _id: vehicleId, deletedAt: null };
  if (supplierUserId) {
    const supplier = await getSupplierOrThrow(supplierUserId);
    filter.supplierId = supplier._id;
  }

  const vehicle = await Vehicle.findOne(filter).select("+driverAssignmentHistory");
  if (!vehicle) {
    throw new ApiError(404, "Vehicle not found");
  }

  const driver = await DriverProfile.findById(driverId);
  if (!driver) {
    throw new ApiError(404, "Driver profile not found");
  }

  if (driver.verificationStatus !== "VERIFIED") {
    throw new ApiError(
      400,
      "Only VERIFIED drivers can be assigned to a vehicle"
    );
  }

  if (
    driver.supplierId &&
    driver.supplierId.toString() !== vehicle.supplierId.toString()
  ) {
    throw new ApiError(
      403,
      "Driver belongs to a different supplier and cannot be assigned to this vehicle"
    );
  }

  if (supplierUserId && !driver.supplierId) {
    throw new ApiError(
      403,
      "Suppliers may only assign drivers associated with their supplier account"
    );
  }

  // Close previous active assignment if any
  if (vehicle.assignedDriverId) {
    for (const entry of vehicle.driverAssignmentHistory) {
      if (!entry.unassignedAt) {
        entry.unassignedAt = new Date();
        entry.unassignedBy = actorUser.id;
      }
    }
  }

  vehicle.assignedDriverId = driver._id;
  vehicle.driverAssignmentHistory.push({
    driverId: driver._id,
    assignedBy: actorUser.id,
    notes,
  });
  await vehicle.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "VEHICLE_DRIVER_ASSIGNED",
    entityType: "Vehicle",
    entityId: vehicle._id.toString(),
    changes: { driverId: driver._id.toString(), notes },
  });

  return vehicle;
};

export const unassignDriverFromVehicle = async (
  actorUser,
  vehicleId,
  driverId,
  { supplierUserId = null } = {}
) => {
  const filter = { _id: vehicleId, deletedAt: null };
  if (supplierUserId) {
    const supplier = await getSupplierOrThrow(supplierUserId);
    filter.supplierId = supplier._id;
  }

  const vehicle = await Vehicle.findOne(filter).select("+driverAssignmentHistory");
  if (!vehicle) {
    throw new ApiError(404, "Vehicle not found");
  }

  if (
    !vehicle.assignedDriverId ||
    vehicle.assignedDriverId.toString() !== driverId
  ) {
    throw new ApiError(400, "Specified driver is not currently assigned to this vehicle");
  }

  vehicle.assignedDriverId = null;
  for (const entry of vehicle.driverAssignmentHistory) {
    if (entry.driverId.toString() === driverId && !entry.unassignedAt) {
      entry.unassignedAt = new Date();
      entry.unassignedBy = actorUser.id;
    }
  }
  await vehicle.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "VEHICLE_DRIVER_UNASSIGNED",
    entityType: "Vehicle",
    entityId: vehicle._id.toString(),
    changes: { driverId },
  });

  return vehicle;
};

// ==================== PUBLIC LISTING ====================

const PUBLIC_VEHICLE_PROJECTION =
  "categoryId vehicleName brand model manufacturingYear vehicleType transmissionType fuelType seatingCapacity luggageCapacity acAvailable description images features operatingMode serviceTypes city operatingLocations";

/**
 * Deduplicates identical fleet units (e.g., 5 Swift Dzire cars) into one
 * representative listing with an `availableCount` of matching units.
 */
export const groupIdenticalVehicles = (vehicles = []) => {
  const groups = new Map();
  for (const v of vehicles) {
    const plain = typeof v.toObject === "function" ? v.toObject() : { ...v };
    const catKey =
      plain.category?._id?.toString() ||
      plain.categoryId?._id?.toString() ||
      plain.categoryId?.toString() ||
      plain.vehicleType ||
      "";
    const key = [
      String(plain.brand || "").trim().toLowerCase(),
      String(plain.model || plain.vehicleName || "").trim().toLowerCase(),
      catKey,
      String(plain.city || "").trim().toLowerCase(),
      plain.seatingCapacity || "",
      plain.transmissionType || "",
      plain.fuelType || "",
      plain.operatingMode || "",
    ].join("|");

    if (!groups.has(key)) {
      groups.set(key, { ...plain, availableCount: 1 });
    } else {
      const existing = groups.get(key);
      existing.availableCount += 1;
      // Prefer an entry with a valid pricing estimate or images
      if (!existing.pricingEstimate?.available && plain.pricingEstimate?.available) {
        existing.id = plain.id || plain._id;
        existing._id = plain._id || plain.id;
        existing.pricingEstimate = plain.pricingEstimate;
      }
      if ((!existing.images || existing.images.length === 0) && plain.images?.length > 0) {
        existing.images = plain.images;
      }
    }
  }
  return Array.from(groups.values());
};

export const listPublicVehicles = async ({
  page = 1,
  limit = 20,
  search,
  city,
  categoryId,
  categorySlug,
  seatingCapacity,
  fuelType,
  transmissionType,
  operatingMode,
  serviceType,
  features,
  sortBy = "createdAt",
  sortOrder = "desc",
}) => {
  const activeCategories = await VehicleCategory.find({ isActive: true }).select("_id slug");
  const activeCategoryIds = activeCategories.map((c) => c._id);

  const filter = {
    verificationStatus: "VERIFIED",
    operationalStatus: "ACTIVE",
    deletedAt: null,
    categoryId: { $in: activeCategoryIds },
  };

  if (categorySlug) {
    const cat = activeCategories.find((c) => c.slug === categorySlug);
    if (!cat) {
      return {
        vehicles: [],
        pagination: { total: 0, page, limit, totalPages: 0 },
      };
    }
    filter.categoryId = cat._id;
  } else if (categoryId) {
    const isActiveCat = activeCategoryIds.some(
      (id) => id.toString() === categoryId
    );
    if (!isActiveCat) {
      return {
        vehicles: [],
        pagination: { total: 0, page, limit, totalPages: 0 },
      };
    }
    filter.categoryId = categoryId;
  }

  if (city) filter.city = new RegExp(escapeRegex(city), "i");
  if (seatingCapacity) filter.seatingCapacity = { $gte: seatingCapacity };
  if (fuelType) filter.fuelType = fuelType;
  if (transmissionType) filter.transmissionType = transmissionType;
  if (operatingMode) {
    if (operatingMode === "BOTH") {
      filter.operatingMode = "BOTH";
    } else {
      filter.operatingMode = { $in: [operatingMode, "BOTH"] };
    }
  }
  if (serviceType) filter.serviceTypes = serviceType;
  if (features) {
    const featureList = features
      .split(",")
      .map((f) => f.trim())
      .filter(Boolean);
    if (featureList.length > 0) {
      filter.features = { $all: featureList };
    }
  }

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { vehicleName: safeRegex },
      { brand: safeRegex },
      { model: safeRegex },
      { city: safeRegex },
    ];
  }

  const skip = (page - 1) * limit;
  const sort = { [sortBy]: sortOrder === "asc" ? 1 : -1 };

  const allVehicles = await Vehicle.find(filter)
    .select(PUBLIC_VEHICLE_PROJECTION)
    .populate("categoryId", "name slug vehicleType displayImage")
    .sort(sort)
    .lean();

  const grouped = groupIdenticalVehicles(allVehicles);
  const total = grouped.length;
  const vehicles = grouped.slice(skip, skip + limit);

  return {
    vehicles,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const getPublicVehicleById = async (vehicleId) => {
  const vehicle = await Vehicle.findOne({
    _id: vehicleId,
    verificationStatus: "VERIFIED",
    operationalStatus: "ACTIVE",
    deletedAt: null,
  })
    .select(PUBLIC_VEHICLE_PROJECTION)
    .populate("categoryId", "name slug vehicleType displayImage isActive");

  if (!vehicle || !vehicle.categoryId || vehicle.categoryId.isActive === false) {
    throw new ApiError(404, "Vehicle not found");
  }

  return vehicle;
};
