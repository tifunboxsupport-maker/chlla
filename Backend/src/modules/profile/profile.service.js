import {
  ActivityLog,
  B2BAccount,
  CustomerProfile,
  DriverProfile,
  SupplierProfile,
  User,
} from "../../models/index.js";
import { ApiError } from "../../utils/ApiError.js";
import { withOptionalTransaction } from "../../utils/transaction.js";

const USER_PUBLIC_FIELDS = "fullName email phone userType accountStatus";

export const getCustomerProfile = async (userId) => {
  let profile = await CustomerProfile.findOne({ userId }).populate(
    "userId",
    USER_PUBLIC_FIELDS
  );

  if (!profile) {
    profile = await CustomerProfile.create({ userId });
    await profile.populate("userId", USER_PUBLIC_FIELDS);
  }

  return profile;
};

export const updateCustomerProfile = async (userId, payload) => {
  const { fullName, ...profileFields } = payload;

  return withOptionalTransaction(async (session) => {
    const opts = session ? { session } : {};

    if (fullName) {
      await User.updateOne({ _id: userId }, { $set: { fullName } }, opts);
    }

    const profile = await CustomerProfile.findOneAndUpdate(
      { userId },
      { $set: profileFields },
      { new: true, upsert: true, runValidators: true, ...opts }
    ).populate("userId", USER_PUBLIC_FIELDS);

    await ActivityLog.create(
      [
        {
          actorUserId: userId,
          action: "CUSTOMER_PROFILE_UPDATED",
          entityType: "CustomerProfile",
          entityId: profile._id.toString(),
          changes: { updatedFields: Object.keys(payload) },
        },
      ],
      opts
    );

    return profile;
  });
};

export const getSupplierProfile = async (userId) => {
  const profile = await SupplierProfile.findOne({ userId })
    .select("+bankDetails")
    .populate("userId", USER_PUBLIC_FIELDS);

  if (!profile) {
    throw new ApiError(
      404,
      "Supplier profile not found. Please create your supplier profile first."
    );
  }

  return profile;
};

export const upsertSupplierProfile = async (userId, payload) => {
  const existing = await SupplierProfile.findOne({ userId });

  if (!existing) {
    if (!payload.businessName || !payload.supplierType || !payload.contactPerson) {
      throw new ApiError(
        400,
        "businessName, supplierType, and contactPerson are required to create a supplier profile"
      );
    }

    const profile = await SupplierProfile.create({
      userId,
      ...payload,
      verificationStatus: "DRAFT",
    });

    await profile.populate("userId", USER_PUBLIC_FIELDS);

    await ActivityLog.create({
      actorUserId: userId,
      action: "SUPPLIER_PROFILE_CREATED",
      entityType: "SupplierProfile",
      entityId: profile._id.toString(),
      changes: { supplierType: profile.supplierType },
    });

    return profile;
  }

  const updated = await SupplierProfile.findOneAndUpdate(
    { userId },
    { $set: payload },
    { new: true, runValidators: true }
  )
    .select("+bankDetails")
    .populate("userId", USER_PUBLIC_FIELDS);

  await ActivityLog.create({
    actorUserId: userId,
    action: "SUPPLIER_PROFILE_UPDATED",
    entityType: "SupplierProfile",
    entityId: updated._id.toString(),
    changes: { updatedFields: Object.keys(payload) },
  });

  return updated;
};

export const submitSupplierForVerification = async (userId) => {
  const profile = await SupplierProfile.findOne({ userId });
  if (!profile) {
    throw new ApiError(404, "Supplier profile not found");
  }

  if (!["DRAFT", "REJECTED"].includes(profile.verificationStatus)) {
    throw new ApiError(
      400,
      `Cannot submit supplier profile from status ${profile.verificationStatus}`
    );
  }

  const fromStatus = profile.verificationStatus;
  profile.verificationStatus = "SUBMITTED";
  profile.verificationHistory.push({
    fromStatus,
    toStatus: "SUBMITTED",
    remarks: "Submitted by supplier for verification",
    changedBy: userId,
  });
  await profile.save();

  await ActivityLog.create({
    actorUserId: userId,
    action: "SUPPLIER_SUBMITTED_FOR_VERIFICATION",
    entityType: "SupplierProfile",
    entityId: profile._id.toString(),
    changes: { from: fromStatus, to: "SUBMITTED" },
  });

  return profile;
};

export const getSupplierDrivers = async (userId) => {
  const supplier = await SupplierProfile.findOne({ userId });
  if (!supplier) {
    throw new ApiError(404, "Supplier profile not found");
  }

  return DriverProfile.find({ supplierId: supplier._id })
    .select("-adminRemarks -verificationHistory")
    .populate("userId", USER_PUBLIC_FIELDS)
    .sort({ createdAt: -1 });
};

export const getDriverProfile = async (userId) => {
  const profile = await DriverProfile.findOne({ userId })
    .populate("userId", USER_PUBLIC_FIELDS)
    .populate("supplierId", "businessName brandName supplierType");

  if (!profile) {
    throw new ApiError(
      404,
      "Driver profile not found. Please create your driver profile first."
    );
  }

  return profile;
};

export const upsertDriverProfile = async (userId, payload) => {
  const { fullName, ...driverFields } = payload;
  const existing = await DriverProfile.findOne({ userId });

  if (
    driverFields.availabilityStatus === "AVAILABLE" &&
    (!existing || existing.verificationStatus !== "VERIFIED")
  ) {
    throw new ApiError(
      403,
      "Driver must be VERIFIED before setting availability to AVAILABLE"
    );
  }

  return withOptionalTransaction(async (session) => {
    const opts = session ? { session } : {};

    if (fullName) {
      await User.updateOne({ _id: userId }, { $set: { fullName } }, opts);
    }

    if (!existing) {
      if (!driverFields.licenceNumber || !driverFields.licenceExpiryDate) {
        throw new ApiError(
          400,
          "licenceNumber and licenceExpiryDate are required to create a driver profile"
        );
      }

      const [created] = await DriverProfile.create(
        [
          {
            userId,
            ...driverFields,
            verificationStatus: "PENDING_VERIFICATION",
            availabilityStatus: "INACTIVE",
          },
        ],
        opts
      );

      await created.populate("userId", USER_PUBLIC_FIELDS);

      await ActivityLog.create(
        [
          {
            actorUserId: userId,
            action: "DRIVER_PROFILE_CREATED",
            entityType: "DriverProfile",
            entityId: created._id.toString(),
            changes: { licenceNumber: created.licenceNumber },
          },
        ],
        opts
      );

      return created;
    }

    const updated = await DriverProfile.findOneAndUpdate(
      { userId },
      { $set: driverFields },
      { new: true, runValidators: true, ...opts }
    )
      .populate("userId", USER_PUBLIC_FIELDS)
      .populate("supplierId", "businessName brandName supplierType");

    await ActivityLog.create(
      [
        {
          actorUserId: userId,
          action: "DRIVER_PROFILE_UPDATED",
          entityType: "DriverProfile",
          entityId: updated._id.toString(),
          changes: { updatedFields: Object.keys(payload) },
        },
      ],
      opts
    );

    return updated;
  });
};

export const submitDriverForVerification = async (userId) => {
  const profile = await DriverProfile.findOne({ userId });
  if (!profile) {
    throw new ApiError(404, "Driver profile not found");
  }

  const fromStatus = profile.verificationStatus;
  profile.verificationStatus = "PENDING_VERIFICATION";
  profile.verificationHistory.push({
    fromStatus,
    toStatus: "PENDING_VERIFICATION",
    remarks: "Documents submitted by driver for verification",
    changedBy: userId,
  });
  await profile.save();

  await ActivityLog.create({
    actorUserId: userId,
    action: "DRIVER_SUBMITTED_FOR_VERIFICATION",
    entityType: "DriverProfile",
    entityId: profile._id.toString(),
    changes: { from: fromStatus, to: "PENDING_VERIFICATION" },
  });

  return profile;
};

export const getB2BProfile = async (userId) => {
  const account = await B2BAccount.findOne({ userId })
    .populate("userId", USER_PUBLIC_FIELDS)
    .populate("accountManagerId", "fullName email");

  if (!account) {
    throw new ApiError(
      404,
      "B2B account profile not found. Please create your B2B profile first."
    );
  }

  return account;
};

export const upsertB2BProfile = async (userId, payload) => {
  const existing = await B2BAccount.findOne({ userId });

  if (!existing) {
    if (!payload.businessName || !payload.businessType || !payload.contactPerson) {
      throw new ApiError(
        400,
        "businessName, businessType, and contactPerson are required to create a B2B account"
      );
    }

    const created = await B2BAccount.create({
      userId,
      ...payload,
      verificationStatus: "PENDING",
      negotiatedPricingEligible: false,
      creditFacilityEligible: false,
      creditLimit: 0,
      availableCredit: 0,
    });

    await created.populate("userId", USER_PUBLIC_FIELDS);

    await ActivityLog.create({
      actorUserId: userId,
      action: "B2B_PROFILE_CREATED",
      entityType: "B2BAccount",
      entityId: created._id.toString(),
      changes: { businessType: created.businessType },
    });

    return created;
  }

  const updated = await B2BAccount.findOneAndUpdate(
    { userId },
    { $set: payload },
    { new: true, runValidators: true }
  )
    .populate("userId", USER_PUBLIC_FIELDS)
    .populate("accountManagerId", "fullName email");

  await ActivityLog.create({
    actorUserId: userId,
    action: "B2B_PROFILE_UPDATED",
    entityType: "B2BAccount",
    entityId: updated._id.toString(),
    changes: { updatedFields: Object.keys(payload) },
  });

  return updated;
};

export const submitB2BForVerification = async (userId) => {
  const account = await B2BAccount.findOne({ userId });
  if (!account) {
    throw new ApiError(404, "B2B account profile not found");
  }

  if (!["PENDING", "REJECTED"].includes(account.verificationStatus)) {
    throw new ApiError(
      400,
      `Cannot submit B2B account from status ${account.verificationStatus}`
    );
  }

  const fromStatus = account.verificationStatus;
  account.verificationStatus = "UNDER_REVIEW";
  account.verificationHistory.push({
    fromStatus,
    toStatus: "UNDER_REVIEW",
    remarks: "Submitted by B2B user for verification",
    changedBy: userId,
  });
  await account.save();

  await ActivityLog.create({
    actorUserId: userId,
    action: "B2B_SUBMITTED_FOR_VERIFICATION",
    entityType: "B2BAccount",
    entityId: account._id.toString(),
    changes: { from: fromStatus, to: "UNDER_REVIEW" },
  });

  return account;
};
