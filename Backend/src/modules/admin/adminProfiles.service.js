import {
  ActivityLog,
  B2BAccount,
  CustomerProfile,
  DriverProfile,
  SupplierProfile,
  User,
} from "../../models/index.js";
import { ApiError } from "../../utils/ApiError.js";

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const USER_FIELDS = "fullName email phone userType accountStatus lastLoginAt createdAt";

export const listCustomers = async ({ page = 1, limit = 20, search, city }) => {
  const filter = {};
  if (city) filter.city = new RegExp(escapeRegex(city), "i");

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), "i");
    const matchingUsers = await User.find({
      userType: "CUSTOMER",
      deletedAt: null,
      $or: [{ fullName: safeRegex }, { email: safeRegex }, { phone: safeRegex }],
    }).select("_id");
    filter.userId = { $in: matchingUsers.map((u) => u._id) };
  }

  const skip = (page - 1) * limit;
  const [customers, total] = await Promise.all([
    CustomerProfile.find(filter)
      .populate("userId", USER_FIELDS)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    CustomerProfile.countDocuments(filter),
  ]);

  return {
    customers,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const getCustomerById = async (id) => {
  const customer = await CustomerProfile.findById(id).populate("userId", USER_FIELDS);
  if (!customer) throw new ApiError(404, "Customer profile not found");
  return customer;
};

export const updateCustomerByAdmin = async (actorUser, id, updates) => {
  const customer = await CustomerProfile.findByIdAndUpdate(
    id,
    { $set: updates },
    { new: true, runValidators: true }
  ).populate("userId", USER_FIELDS);

  if (!customer) throw new ApiError(404, "Customer profile not found");

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_CUSTOMER_UPDATED",
    entityType: "CustomerProfile",
    entityId: customer._id.toString(),
    changes: { updatedFields: Object.keys(updates) },
  });

  return customer;
};

export const listSuppliers = async ({
  page = 1,
  limit = 20,
  search,
  supplierType,
  verificationStatus,
  accountStatus,
}) => {
  const filter = {};
  if (supplierType) filter.supplierType = supplierType;
  if (verificationStatus) filter.verificationStatus = verificationStatus;
  if (accountStatus) filter.accountStatus = accountStatus;

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { businessName: safeRegex },
      { brandName: safeRegex },
      { contactPerson: safeRegex },
      { gstNumber: safeRegex },
    ];
  }

  const skip = (page - 1) * limit;
  const [suppliers, total] = await Promise.all([
    SupplierProfile.find(filter)
      .populate("userId", USER_FIELDS)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    SupplierProfile.countDocuments(filter),
  ]);

  return {
    suppliers,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const getSupplierById = async (id) => {
  const supplier = await SupplierProfile.findById(id)
    .select("+bankDetails")
    .populate("userId", USER_FIELDS);
  if (!supplier) throw new ApiError(404, "Supplier profile not found");
  return supplier;
};

export const updateSupplierByAdmin = async (actorUser, id, updates) => {
  const supplier = await SupplierProfile.findByIdAndUpdate(
    id,
    { $set: updates },
    { new: true, runValidators: true }
  ).populate("userId", USER_FIELDS);

  if (!supplier) throw new ApiError(404, "Supplier profile not found");

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_SUPPLIER_UPDATED",
    entityType: "SupplierProfile",
    entityId: supplier._id.toString(),
    changes: { updatedFields: Object.keys(updates) },
  });

  return supplier;
};

export const verifySupplier = async (
  actorUser,
  id,
  { verificationStatus, remarks }
) => {
  const supplier = await SupplierProfile.findById(id);
  if (!supplier) throw new ApiError(404, "Supplier profile not found");

  const fromStatus = supplier.verificationStatus;
  supplier.verificationStatus = verificationStatus;
  if (remarks) supplier.adminNotes = remarks;
  if (verificationStatus === "SUSPENDED") supplier.accountStatus = "suspended";
  if (verificationStatus === "APPROVED") supplier.accountStatus = "active";

  supplier.verificationHistory.push({
    fromStatus,
    toStatus: verificationStatus,
    remarks,
    changedBy: actorUser.id,
  });

  await supplier.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "SUPPLIER_VERIFICATION_UPDATED",
    entityType: "SupplierProfile",
    entityId: supplier._id.toString(),
    changes: { from: fromStatus, to: verificationStatus, remarks },
  });

  return supplier;
};

export const listDrivers = async ({
  page = 1,
  limit = 20,
  search,
  verificationStatus,
  availabilityStatus,
  supplierId,
}) => {
  const filter = {};
  if (verificationStatus) filter.verificationStatus = verificationStatus;
  if (availabilityStatus) filter.availabilityStatus = availabilityStatus;
  if (supplierId) filter.supplierId = supplierId;

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), "i");
    const matchingUsers = await User.find({
      userType: "DRIVER",
      deletedAt: null,
      $or: [{ fullName: safeRegex }, { email: safeRegex }, { phone: safeRegex }],
    }).select("_id");
    filter.$or = [
      { licenceNumber: safeRegex },
      { userId: { $in: matchingUsers.map((u) => u._id) } },
    ];
  }

  const skip = (page - 1) * limit;
  const [drivers, total] = await Promise.all([
    DriverProfile.find(filter)
      .populate("userId", USER_FIELDS)
      .populate("supplierId", "businessName brandName")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    DriverProfile.countDocuments(filter),
  ]);

  return {
    drivers,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const getDriverById = async (id) => {
  const driver = await DriverProfile.findById(id)
    .populate("userId", USER_FIELDS)
    .populate("supplierId", "businessName brandName supplierType");
  if (!driver) throw new ApiError(404, "Driver profile not found");
  return driver;
};

export const updateDriverByAdmin = async (actorUser, id, updates) => {
  const driver = await DriverProfile.findByIdAndUpdate(
    id,
    { $set: updates },
    { new: true, runValidators: true }
  ).populate("userId", USER_FIELDS);

  if (!driver) throw new ApiError(404, "Driver profile not found");

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_DRIVER_UPDATED",
    entityType: "DriverProfile",
    entityId: driver._id.toString(),
    changes: { updatedFields: Object.keys(updates) },
  });

  return driver;
};

export const verifyDriver = async (
  actorUser,
  id,
  { verificationStatus, remarks }
) => {
  const driver = await DriverProfile.findById(id);
  if (!driver) throw new ApiError(404, "Driver profile not found");

  const fromStatus = driver.verificationStatus;
  driver.verificationStatus = verificationStatus;
  if (remarks) driver.adminRemarks = remarks;
  if (verificationStatus !== "VERIFIED") {
    driver.availabilityStatus = "INACTIVE";
  }

  driver.verificationHistory.push({
    fromStatus,
    toStatus: verificationStatus,
    remarks,
    changedBy: actorUser.id,
  });

  await driver.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "DRIVER_VERIFICATION_UPDATED",
    entityType: "DriverProfile",
    entityId: driver._id.toString(),
    changes: { from: fromStatus, to: verificationStatus, remarks },
  });

  return driver;
};

export const listB2BAccounts = async ({
  page = 1,
  limit = 20,
  search,
  businessType,
  verificationStatus,
  accountStatus,
}) => {
  const filter = {};
  if (businessType) filter.businessType = businessType;
  if (verificationStatus) filter.verificationStatus = verificationStatus;
  if (accountStatus) filter.accountStatus = accountStatus;

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { businessName: safeRegex },
      { contactPerson: safeRegex },
      { gstNumber: safeRegex },
    ];
  }

  const skip = (page - 1) * limit;
  const [accounts, total] = await Promise.all([
    B2BAccount.find(filter)
      .populate("userId", USER_FIELDS)
      .populate("accountManagerId", "fullName email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    B2BAccount.countDocuments(filter),
  ]);

  return {
    accounts,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const getB2BAccountById = async (id) => {
  const account = await B2BAccount.findById(id)
    .populate("userId", USER_FIELDS)
    .populate("accountManagerId", "fullName email");
  if (!account) throw new ApiError(404, "B2B account not found");
  return account;
};

export const updateB2BAccountByAdmin = async (actorUser, id, updates) => {
  const account = await B2BAccount.findById(id);
  if (!account) throw new ApiError(404, "B2B account not found");

  if (updates.creditLimit !== undefined) {
    if (
      updates.creditLimit > 0 &&
      updates.creditFacilityEligible === false
    ) {
      throw new ApiError(
        400,
        "Cannot set positive creditLimit when creditFacilityEligible is false"
      );
    }
    const diff = updates.creditLimit - account.creditLimit;
    account.availableCredit = Math.max(0, account.availableCredit + diff);
  }

  Object.assign(account, updates);
  await account.save();
  await account.populate("userId", USER_FIELDS);

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_B2B_UPDATED",
    entityType: "B2BAccount",
    entityId: account._id.toString(),
    changes: { updatedFields: Object.keys(updates) },
  });

  return account;
};

export const verifyB2BAccount = async (
  actorUser,
  id,
  { verificationStatus, remarks }
) => {
  const account = await B2BAccount.findById(id);
  if (!account) throw new ApiError(404, "B2B account not found");

  const fromStatus = account.verificationStatus;
  account.verificationStatus = verificationStatus;
  if (remarks) account.adminNotes = remarks;
  if (verificationStatus === "SUSPENDED") account.accountStatus = "suspended";
  if (verificationStatus === "APPROVED") account.accountStatus = "active";

  account.verificationHistory.push({
    fromStatus,
    toStatus: verificationStatus,
    remarks,
    changedBy: actorUser.id,
  });

  await account.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "B2B_VERIFICATION_UPDATED",
    entityType: "B2BAccount",
    entityId: account._id.toString(),
    changes: { from: fromStatus, to: verificationStatus, remarks },
  });

  return account;
};
