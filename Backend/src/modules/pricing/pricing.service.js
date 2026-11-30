import {
  ActivityLog,
  SupplierProfile,
  Vehicle,
  VehicleCategory,
  VehiclePricing,
  VehiclePricingHistory,
} from "../../models/index.js";
import { ApiError } from "../../utils/ApiError.js";

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const recordPricingHistory = async ({
  pricingId,
  previousPricing,
  newPricing,
  changedBy,
  approvalInfo,
  effectiveDate,
}) => {
  await VehiclePricingHistory.create({
    pricingId,
    previousPricing,
    newPricing,
    changedBy,
    approvalInfo,
    effectiveDate: effectiveDate || new Date(),
  });
};

const validateScopeRefs = async ({ vehicleId, categoryId, supplierUserId }) => {
  let resolvedCategoryId = categoryId || null;
  let resolvedSupplierId = null;

  if (supplierUserId) {
    const supplier = await SupplierProfile.findOne({ userId: supplierUserId });
    if (!supplier) {
      throw new ApiError(404, "Supplier profile not found");
    }
    resolvedSupplierId = supplier._id;
  }

  if (vehicleId) {
    const vehicle = await Vehicle.findOne({ _id: vehicleId, deletedAt: null });
    if (!vehicle) {
      throw new ApiError(404, "Vehicle not found");
    }
    if (
      resolvedSupplierId &&
      vehicle.supplierId.toString() !== resolvedSupplierId.toString()
    ) {
      throw new ApiError(
        403,
        "You can only configure pricing for your own vehicles"
      );
    }
    if (resolvedSupplierId && vehicle.verificationStatus !== "VERIFIED") {
      throw new ApiError(
        400,
        "Suppliers can only configure pricing for VERIFIED vehicles"
      );
    }
    resolvedCategoryId = vehicle.categoryId;
    if (!resolvedSupplierId) {
      resolvedSupplierId = vehicle.supplierId;
    }
  } else if (categoryId) {
    const category = await VehicleCategory.findById(categoryId);
    if (!category) {
      throw new ApiError(404, "Vehicle category not found");
    }
  }

  return { resolvedCategoryId, resolvedSupplierId };
};

// ==================== ADMIN PRICING ====================

export const listAdminPricing = async ({
  page = 1,
  limit = 20,
  vehicleId,
  categoryId,
  supplierId,
  city,
  serviceType,
  operatingMode,
  pricingTier,
  approvalStatus,
  isActive,
}) => {
  const filter = { deletedAt: null };
  if (vehicleId) filter.vehicleId = vehicleId;
  if (categoryId) filter.categoryId = categoryId;
  if (supplierId) filter.supplierId = supplierId;
  if (city) filter.city = new RegExp(escapeRegex(city), "i");
  if (serviceType) filter.serviceType = serviceType;
  if (operatingMode) filter.operatingMode = operatingMode;
  if (pricingTier) filter.pricingTier = pricingTier;
  if (approvalStatus) filter.approvalStatus = approvalStatus;
  if (isActive !== undefined) filter.isActive = isActive;

  const skip = (page - 1) * limit;
  const [rules, total] = await Promise.all([
    VehiclePricing.find(filter)
      .populate("vehicleId", "vehicleName registrationNumber city")
      .populate("categoryId", "name slug")
      .populate("supplierId", "businessName brandName")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    VehiclePricing.countDocuments(filter),
  ]);

  return {
    rules,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const createAdminPricing = async (actorUser, payload) => {
  const { resolvedCategoryId, resolvedSupplierId } = await validateScopeRefs({
    vehicleId: payload.vehicleId,
    categoryId: payload.categoryId,
  });

  const rule = await VehiclePricing.create({
    ...payload,
    categoryId: resolvedCategoryId,
    supplierId: payload.supplierId || resolvedSupplierId,
    approvalStatus: "APPROVED",
    isActive: true,
    createdBy: actorUser.id,
    approvedBy: actorUser.id,
  });

  await recordPricingHistory({
    pricingId: rule._id,
    previousPricing: null,
    newPricing: rule.toObject(),
    changedBy: actorUser.id,
    approvalInfo: {
      status: "APPROVED",
      approvedBy: actorUser.id,
      approvedAt: new Date(),
    },
    effectiveDate: rule.effectiveFrom || new Date(),
  });

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "VEHICLE_PRICING_CREATED",
    entityType: "VehiclePricing",
    entityId: rule._id.toString(),
    changes: {
      serviceType: rule.serviceType,
      operatingMode: rule.operatingMode,
      pricingTier: rule.pricingTier,
    },
  });

  return rule;
};

export const getAdminPricingById = async (id) => {
  const rule = await VehiclePricing.findOne({ _id: id, deletedAt: null })
    .populate("vehicleId", "vehicleName registrationNumber city")
    .populate("categoryId", "name slug")
    .populate("supplierId", "businessName brandName");
  if (!rule) {
    throw new ApiError(404, "Vehicle pricing rule not found");
  }
  const history = await VehiclePricingHistory.find({ pricingId: rule._id })
    .populate("changedBy", "fullName email")
    .sort({ createdAt: -1 })
    .limit(20);

  return { rule, history };
};

export const updateAdminPricing = async (actorUser, id, updates) => {
  const rule = await VehiclePricing.findOne({ _id: id, deletedAt: null });
  if (!rule) {
    throw new ApiError(404, "Vehicle pricing rule not found");
  }

  const previous = rule.toObject();
  Object.assign(rule, updates, { updatedBy: actorUser.id });
  await rule.save();

  await recordPricingHistory({
    pricingId: rule._id,
    previousPricing: previous,
    newPricing: rule.toObject(),
    changedBy: actorUser.id,
    approvalInfo: {
      status: rule.approvalStatus,
      approvedBy: actorUser.id,
      approvedAt: new Date(),
    },
    effectiveDate: rule.effectiveFrom || new Date(),
  });

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "VEHICLE_PRICING_UPDATED",
    entityType: "VehiclePricing",
    entityId: rule._id.toString(),
    changes: { updatedFields: Object.keys(updates) },
  });

  return rule;
};

export const updateAdminPricingStatus = async (
  actorUser,
  id,
  { isActive, approvalStatus, remarks }
) => {
  const rule = await VehiclePricing.findOne({ _id: id, deletedAt: null });
  if (!rule) {
    throw new ApiError(404, "Vehicle pricing rule not found");
  }

  const previous = rule.toObject();
  if (isActive !== undefined) rule.isActive = isActive;
  if (approvalStatus !== undefined) {
    rule.approvalStatus = approvalStatus;
    if (approvalStatus === "APPROVED") {
      rule.approvedBy = actorUser.id;
    }
  }
  rule.updatedBy = actorUser.id;
  await rule.save();

  await recordPricingHistory({
    pricingId: rule._id,
    previousPricing: previous,
    newPricing: rule.toObject(),
    changedBy: actorUser.id,
    approvalInfo: {
      status: rule.approvalStatus,
      approvedBy: actorUser.id,
      remarks: remarks || "",
      approvedAt: new Date(),
    },
  });

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "VEHICLE_PRICING_STATUS_UPDATED",
    entityType: "VehiclePricing",
    entityId: rule._id.toString(),
    changes: {
      isActive: rule.isActive,
      approvalStatus: rule.approvalStatus,
      remarks,
    },
  });

  return rule;
};

export const deleteAdminPricing = async (actorUser, id) => {
  const rule = await VehiclePricing.findOne({ _id: id, deletedAt: null });
  if (!rule) {
    throw new ApiError(404, "Vehicle pricing rule not found");
  }

  rule.deletedAt = new Date();
  rule.isActive = false;
  rule.updatedBy = actorUser.id;
  await rule.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "VEHICLE_PRICING_DELETED",
    entityType: "VehiclePricing",
    entityId: rule._id.toString(),
    changes: { deletedAt: rule.deletedAt },
  });
};

// ==================== SUPPLIER PRICING ====================

const getSupplierOrThrow = async (userId) => {
  const supplier = await SupplierProfile.findOne({ userId });
  if (!supplier) {
    throw new ApiError(404, "Supplier profile not found");
  }
  return supplier;
};

export const listSupplierPricing = async (userId, query) => {
  const supplier = await getSupplierOrThrow(userId);
  return listAdminPricing({ ...query, supplierId: supplier._id.toString() });
};

export const createSupplierPricing = async (userId, payload) => {
  if (!payload.vehicleId) {
    throw new ApiError(
      400,
      "Suppliers must specify a verified vehicleId when creating pricing"
    );
  }

  const { resolvedCategoryId, resolvedSupplierId } = await validateScopeRefs({
    vehicleId: payload.vehicleId,
    supplierUserId: userId,
  });

  const rule = await VehiclePricing.create({
    ...payload,
    categoryId: resolvedCategoryId,
    supplierId: resolvedSupplierId,
    approvalStatus: "DRAFT",
    isActive: false,
    createdBy: userId,
  });

  await recordPricingHistory({
    pricingId: rule._id,
    previousPricing: null,
    newPricing: rule.toObject(),
    changedBy: userId,
    approvalInfo: { status: "DRAFT" },
  });

  await ActivityLog.create({
    actorUserId: userId,
    action: "SUPPLIER_VEHICLE_PRICING_CREATED",
    entityType: "VehiclePricing",
    entityId: rule._id.toString(),
    changes: { vehicleId: payload.vehicleId, serviceType: rule.serviceType },
  });

  return rule;
};

export const getSupplierPricingById = async (userId, id) => {
  const supplier = await getSupplierOrThrow(userId);
  const rule = await VehiclePricing.findOne({
    _id: id,
    supplierId: supplier._id,
    deletedAt: null,
  })
    .populate("vehicleId", "vehicleName registrationNumber city")
    .populate("categoryId", "name slug");

  if (!rule) {
    throw new ApiError(404, "Pricing rule not found");
  }
  return rule;
};

export const updateSupplierPricing = async (userId, id, updates) => {
  const supplier = await getSupplierOrThrow(userId);
  const rule = await VehiclePricing.findOne({
    _id: id,
    supplierId: supplier._id,
    deletedAt: null,
  });

  if (!rule) {
    throw new ApiError(404, "Pricing rule not found");
  }

  const previous = rule.toObject();
  Object.assign(rule, updates, {
    approvalStatus: "DRAFT",
    isActive: false,
    updatedBy: userId,
  });
  await rule.save();

  await recordPricingHistory({
    pricingId: rule._id,
    previousPricing: previous,
    newPricing: rule.toObject(),
    changedBy: userId,
    approvalInfo: { status: "DRAFT" },
  });

  await ActivityLog.create({
    actorUserId: userId,
    action: "SUPPLIER_VEHICLE_PRICING_UPDATED",
    entityType: "VehiclePricing",
    entityId: rule._id.toString(),
    changes: { updatedFields: Object.keys(updates) },
  });

  return rule;
};

export const submitSupplierPricing = async (userId, id) => {
  const supplier = await getSupplierOrThrow(userId);
  const rule = await VehiclePricing.findOne({
    _id: id,
    supplierId: supplier._id,
    deletedAt: null,
  });

  if (!rule) {
    throw new ApiError(404, "Pricing rule not found");
  }

  if (!["DRAFT", "REJECTED"].includes(rule.approvalStatus)) {
    throw new ApiError(
      400,
      `Cannot submit pricing from status ${rule.approvalStatus}`
    );
  }

  const previous = rule.toObject();
  rule.approvalStatus = "PENDING_APPROVAL";
  rule.updatedBy = userId;
  await rule.save();

  await recordPricingHistory({
    pricingId: rule._id,
    previousPricing: previous,
    newPricing: rule.toObject(),
    changedBy: userId,
    approvalInfo: { status: "PENDING_APPROVAL" },
  });

  await ActivityLog.create({
    actorUserId: userId,
    action: "SUPPLIER_VEHICLE_PRICING_SUBMITTED",
    entityType: "VehiclePricing",
    entityId: rule._id.toString(),
    changes: { to: "PENDING_APPROVAL" },
  });

  return rule;
};
