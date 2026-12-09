import bcrypt from "bcryptjs";
import { env } from "../../config/env.js";
import {
  ActivityLog,
  B2BAccount,
  B2BPayout,
  Booking,
  DriverProfile,
  Hotel,
  LeadEnquiry,
  Notification,
  Payment,
  Permission,
  RefreshToken,
  Refund,
  Role,
  SupplierProfile,
  SupportTicket,
  TourEnquiry,
  TourPackage,
  User,
  Vehicle,
} from "../../models/index.js";
import { ApiError } from "../../utils/ApiError.js";
import { notificationService } from "../../utils/notifications.js";

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const assertActorHasPermissions = (actorUser, requiredCodes) => {
  if (actorUser.roles.includes("SUPER_ADMIN")) return;

  const missing = requiredCodes.filter(
    (code) => !actorUser.permissions.includes(code)
  );
  if (missing.length > 0) {
    throw new ApiError(
      403,
      `Privilege escalation denied: you do not possess permission(s): ${missing.join(", ")}`
    );
  }
};

const ensureNotLastActiveSuperAdmin = async (targetUser) => {
  const isTargetSuperAdmin = (targetUser.roles || []).some(
    (r) => r.name === "SUPER_ADMIN"
  );
  if (!isTargetSuperAdmin || targetUser.accountStatus !== "active") {
    return;
  }

  const superAdminRole = await Role.findOne({ name: "SUPER_ADMIN" });
  if (!superAdminRole) return;

  const otherActiveSuperAdmins = await User.countDocuments({
    _id: { $ne: targetUser._id },
    roles: superAdminRole._id,
    accountStatus: "active",
    deletedAt: null,
  });

  if (otherActiveSuperAdmins === 0) {
    throw new ApiError(
      400,
      "Cannot deactivate, block, delete, or demote the last active SUPER_ADMIN"
    );
  }
};

const resolveRolesOrThrow = async (roleNames, actorUser) => {
  const normalized = [...new Set(roleNames.map((r) => r.toUpperCase()))];

  if (
    normalized.includes("SUPER_ADMIN") &&
    !actorUser.roles.includes("SUPER_ADMIN")
  ) {
    throw new ApiError(403, "Only SUPER_ADMIN can assign the SUPER_ADMIN role");
  }

  const roles = await Role.find({ name: { $in: normalized } });
  if (roles.length !== normalized.length) {
    const foundNames = roles.map((r) => r.name);
    const missing = normalized.filter((n) => !foundNames.includes(n));
    throw new ApiError(400, `Unknown role(s): ${missing.join(", ")}`);
  }

  const inactiveRoles = roles.filter((r) => r.isActive === false);
  if (inactiveRoles.length > 0) {
    throw new ApiError(
      400,
      `Cannot assign inactive role(s): ${inactiveRoles.map((r) => r.name).join(", ")}`
    );
  }

  const allRolePermissions = roles.flatMap((r) => r.permissionCodes || []);
  assertActorHasPermissions(actorUser, allRolePermissions);

  return roles;
};

export const listUsers = async ({
  page = 1,
  limit = 20,
  search,
  userType,
  accountStatus,
  sortBy = "createdAt",
  sortOrder = "desc",
}) => {
  const filter = { deletedAt: null };

  if (userType) filter.userType = userType;
  if (accountStatus) filter.accountStatus = accountStatus;

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { fullName: safeRegex },
      { email: safeRegex },
      { phone: safeRegex },
    ];
  }

  const sort = { [sortBy]: sortOrder === "asc" ? 1 : -1 };
  const skip = (page - 1) * limit;

  const [users, total] = await Promise.all([
    User.find(filter)
      .populate("roles", "name description isActive")
      .sort(sort)
      .skip(skip)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  return {
    users,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getUserById = async (userId) => {
  const user = await User.findOne({ _id: userId, deletedAt: null }).populate(
    "roles",
    "name description permissionCodes isActive"
  );

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const recentActivity = await ActivityLog.find({
    $or: [{ actorUserId: user._id }, { entityType: "User", entityId: userId }],
  })
    .sort({ createdAt: -1 })
    .limit(20);

  return { user, recentActivity };
};

export const createUserByAdmin = async (actorUser, payload) => {
  const existing = await User.findOne({
    $or: [{ email: payload.email }, { phone: payload.phone }],
  });

  if (existing) {
    throw new ApiError(409, "An account with this email or phone already exists");
  }

  const roles = await resolveRolesOrThrow(payload.roleNames, actorUser);
  const passwordHash = await bcrypt.hash(
    payload.password,
    env.BCRYPT_SALT_ROUNDS
  );

  const user = await User.create({
    fullName: payload.fullName,
    email: payload.email,
    phone: payload.phone,
    passwordHash,
    userType: payload.userType,
    accountStatus: payload.accountStatus,
    roles: roles.map((r) => r._id),
  });

  await user.populate("roles", "name description isActive");

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_USER_CREATED",
    entityType: "User",
    entityId: user._id.toString(),
    changes: {
      userType: user.userType,
      accountStatus: user.accountStatus,
      roles: roles.map((r) => r.name),
    },
  });

  const userObj = user.toObject();
  delete userObj.passwordHash;
  return userObj;
};

export const updateUserByAdmin = async (actorUser, targetUserId, updates) => {
  const user = await User.findOne({
    _id: targetUserId,
    deletedAt: null,
  }).populate("roles", "name");

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const targetIsSuperAdmin = user.roles.some((r) => r.name === "SUPER_ADMIN");
  if (targetIsSuperAdmin && !actorUser.roles.includes("SUPER_ADMIN")) {
    throw new ApiError(403, "Only SUPER_ADMIN can modify a SUPER_ADMIN account");
  }

  if (updates.email || updates.phone) {
    const conflict = await User.findOne({
      _id: { $ne: user._id },
      $or: [
        ...(updates.email ? [{ email: updates.email }] : []),
        ...(updates.phone ? [{ phone: updates.phone }] : []),
      ],
    });
    if (conflict) {
      throw new ApiError(409, "Email or phone is already in use");
    }
  }

  const before = {};
  const after = {};
  for (const field of ["fullName", "email", "phone", "userType"]) {
    if (updates[field] !== undefined && updates[field] !== user[field]) {
      if (
        field === "userType" &&
        updates[field] === "ADMIN" &&
        !actorUser.roles.includes("SUPER_ADMIN")
      ) {
        throw new ApiError(403, "Only SUPER_ADMIN can assign ADMIN userType");
      }
      before[field] = user[field];
      after[field] = updates[field];
      user[field] = updates[field];
    }
  }

  await user.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_USER_UPDATED",
    entityType: "User",
    entityId: user._id.toString(),
    changes: { before, after },
  });

  return user;
};

export const updateUserStatus = async (actorUser, targetUserId, accountStatus) => {
  if (actorUser.id === targetUserId && accountStatus !== "active") {
    throw new ApiError(400, "You cannot deactivate or block your own account");
  }

  const user = await User.findOne({
    _id: targetUserId,
    deletedAt: null,
  }).populate("roles", "name");

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const targetIsSuperAdmin = user.roles.some((r) => r.name === "SUPER_ADMIN");
  if (targetIsSuperAdmin && !actorUser.roles.includes("SUPER_ADMIN")) {
    throw new ApiError(403, "Only SUPER_ADMIN can modify a SUPER_ADMIN account");
  }

  if (accountStatus !== "active") {
    await ensureNotLastActiveSuperAdmin(user);
  }

  const previousStatus = user.accountStatus;
  user.accountStatus = accountStatus;
  await user.save();

  if (accountStatus !== "active") {
    await RefreshToken.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
  }

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "USER_STATUS_UPDATED",
    entityType: "User",
    entityId: user._id.toString(),
    changes: { from: previousStatus, to: accountStatus },
  });

  return user;
};

export const blockOrUnblockUser = async (
  actorUser,
  targetUserId,
  { blocked, reason }
) => {
  if (actorUser.id === targetUserId && blocked) {
    throw new ApiError(400, "You cannot block your own account");
  }

  const user = await User.findOne({
    _id: targetUserId,
    deletedAt: null,
  }).populate("roles", "name");

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const targetIsSuperAdmin = user.roles.some((r) => r.name === "SUPER_ADMIN");
  if (targetIsSuperAdmin && !actorUser.roles.includes("SUPER_ADMIN")) {
    throw new ApiError(403, "Only SUPER_ADMIN can modify a SUPER_ADMIN account");
  }

  if (blocked) {
    await ensureNotLastActiveSuperAdmin(user);
  }

  const previousStatus = user.accountStatus;
  const nextStatus = blocked ? "blocked" : "active";
  user.accountStatus = nextStatus;
  await user.save();

  if (blocked) {
    await RefreshToken.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
  }

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: blocked ? "USER_BLOCKED" : "USER_UNBLOCKED",
    entityType: "User",
    entityId: user._id.toString(),
    changes: { from: previousStatus, to: nextStatus, ...(reason && { reason }) },
  });

  return user;
};

export const softDeleteUser = async (actorUser, targetUserId) => {
  if (actorUser.id === targetUserId) {
    throw new ApiError(400, "You cannot delete your own account");
  }

  const user = await User.findOne({
    _id: targetUserId,
    deletedAt: null,
  }).populate("roles", "name");

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const targetIsSuperAdmin = user.roles.some((r) => r.name === "SUPER_ADMIN");
  if (targetIsSuperAdmin && !actorUser.roles.includes("SUPER_ADMIN")) {
    throw new ApiError(403, "Only SUPER_ADMIN can delete a SUPER_ADMIN account");
  }

  await ensureNotLastActiveSuperAdmin(user);

  user.deletedAt = new Date();
  user.accountStatus = "deactivated";
  await user.save();

  await RefreshToken.updateMany(
    { userId: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "USER_SOFT_DELETED",
    entityType: "User",
    entityId: user._id.toString(),
    changes: { deletedAt: user.deletedAt },
  });
};

export const updateUserRoles = async (actorUser, targetUserId, roleNames) => {
  const user = await User.findOne({
    _id: targetUserId,
    deletedAt: null,
  }).populate("roles", "name");

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const targetIsSuperAdmin = user.roles.some((r) => r.name === "SUPER_ADMIN");
  if (targetIsSuperAdmin && !actorUser.roles.includes("SUPER_ADMIN")) {
    throw new ApiError(403, "Only SUPER_ADMIN can modify SUPER_ADMIN roles");
  }

  const roles = await resolveRolesOrThrow(roleNames, actorUser);
  const newRoleNames = roles.map((r) => r.name);

  if (targetIsSuperAdmin && !newRoleNames.includes("SUPER_ADMIN")) {
    await ensureNotLastActiveSuperAdmin(user);
  }

  const previousRoles = user.roles.map((r) => r.name);

  user.roles = roles.map((r) => r._id);
  await user.save();
  await user.populate("roles", "name description isActive");

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "USER_ROLES_UPDATED",
    entityType: "User",
    entityId: user._id.toString(),
    changes: {
      from: previousRoles,
      to: newRoleNames,
    },
  });

  return user;
};

export const listRoles = async () => {
  return Role.find().sort({ isSystem: -1, name: 1 });
};

export const getRoleById = async (roleId) => {
  const role = await Role.findById(roleId);
  if (!role) {
    throw new ApiError(404, "Role not found");
  }
  return role;
};

export const createRole = async (
  actorUser,
  { name, description, permissionCodes }
) => {
  const existing = await Role.findOne({ name });
  if (existing) {
    throw new ApiError(409, `Role ${name} already exists`);
  }

  const uniqueCodes = [...new Set(permissionCodes)];
  assertActorHasPermissions(actorUser, uniqueCodes);

  if (uniqueCodes.length > 0) {
    const validPerms = await Permission.find({
      code: { $in: uniqueCodes },
    });
    if (validPerms.length !== uniqueCodes.length) {
      const validCodes = validPerms.map((p) => p.code);
      const invalid = uniqueCodes.filter((c) => !validCodes.includes(c));
      throw new ApiError(400, `Unknown permission code(s): ${invalid.join(", ")}`);
    }
  }

  const role = await Role.create({
    name,
    description,
    permissionCodes: uniqueCodes,
    isSystem: false,
    isActive: true,
  });

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ROLE_CREATED",
    entityType: "Role",
    entityId: role._id.toString(),
    changes: { name, permissionCodes: uniqueCodes },
  });

  return role;
};

export const updateRole = async (actorUser, roleId, updates) => {
  const role = await Role.findById(roleId);
  if (!role) {
    throw new ApiError(404, "Role not found");
  }

  if (role.isSystem) {
    if (updates.name && updates.name !== role.name) {
      throw new ApiError(403, "System role names cannot be modified");
    }
    if (updates.isActive === false) {
      throw new ApiError(403, "System roles cannot be deactivated");
    }
  }

  if (updates.name && updates.name !== role.name) {
    const conflict = await Role.findOne({
      name: updates.name,
      _id: { $ne: role._id },
    });
    if (conflict) {
      throw new ApiError(409, `Role ${updates.name} already exists`);
    }
  }

  const before = {};
  const after = {};
  for (const field of ["name", "description", "isActive"]) {
    if (updates[field] !== undefined && updates[field] !== role[field]) {
      before[field] = role[field];
      after[field] = updates[field];
      role[field] = updates[field];
    }
  }

  await role.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ROLE_UPDATED",
    entityType: "Role",
    entityId: role._id.toString(),
    changes: { before, after },
  });

  return role;
};

export const deleteRole = async (actorUser, roleId) => {
  const role = await Role.findById(roleId);
  if (!role) {
    throw new ApiError(404, "Role not found");
  }

  if (role.isSystem) {
    throw new ApiError(403, "Protected system roles cannot be deleted");
  }

  const assignedCount = await User.countDocuments({
    roles: role._id,
    deletedAt: null,
  });
  if (assignedCount > 0) {
    throw new ApiError(
      409,
      "Cannot delete role while users are still assigned to it"
    );
  }

  await role.deleteOne();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ROLE_DELETED",
    entityType: "Role",
    entityId: roleId,
    changes: { name: role.name },
  });
};

export const getRoleUsers = async (roleId, { page = 1, limit = 20 }) => {
  const role = await Role.findById(roleId);
  if (!role) {
    throw new ApiError(404, "Role not found");
  }

  const skip = (page - 1) * limit;
  const filter = { roles: role._id, deletedAt: null };

  const [users, total] = await Promise.all([
    User.find(filter)
      .select("fullName email phone userType accountStatus lastLoginAt createdAt")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  return {
    role: { id: role._id, name: role.name },
    users,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const updateRolePermissions = async (
  actorUser,
  roleId,
  { add = [], remove = [], permissionCodes }
) => {
  const role = await Role.findById(roleId);
  if (!role) {
    throw new ApiError(404, "Role not found");
  }

  if (role.name === "SUPER_ADMIN") {
    throw new ApiError(403, "SUPER_ADMIN permissions cannot be modified");
  }

  let nextCodes;
  if (permissionCodes !== undefined) {
    nextCodes = [...new Set(permissionCodes)];
    const newlyAdded = nextCodes.filter(
      (c) => !role.permissionCodes.includes(c)
    );
    assertActorHasPermissions(actorUser, newlyAdded);
  } else {
    const uniqueAdd = [...new Set(add)];
    assertActorHasPermissions(actorUser, uniqueAdd);
    const currentSet = new Set(role.permissionCodes);
    for (const code of uniqueAdd) currentSet.add(code);
    for (const code of remove) currentSet.delete(code);
    nextCodes = Array.from(currentSet);
  }

  if (nextCodes.length > 0) {
    const validPerms = await Permission.find({ code: { $in: nextCodes } });
    if (validPerms.length !== nextCodes.length) {
      const validCodes = validPerms.map((p) => p.code);
      const invalid = nextCodes.filter((c) => !validCodes.includes(c));
      throw new ApiError(400, `Unknown permission code(s): ${invalid.join(", ")}`);
    }
  }

  const previousCodes = [...role.permissionCodes];
  role.permissionCodes = nextCodes;
  await role.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ROLE_PERMISSIONS_UPDATED",
    entityType: "Role",
    entityId: role._id.toString(),
    changes: {
      roleName: role.name,
      from: previousCodes,
      to: nextCodes,
    },
  });

  return role;
};

export const listPermissions = async () => {
  const permissions = await Permission.find().sort({ module: 1, action: 1 });
  const groupedByModule = {};
  for (const perm of permissions) {
    if (!groupedByModule[perm.module]) {
      groupedByModule[perm.module] = [];
    }
    groupedByModule[perm.module].push(perm);
  }
  return { permissions, groupedByModule };
};

export const getRolesForPermission = async (code) => {
  const normalizedCode = code.trim().toLowerCase();
  const permission = await Permission.findOne({ code: normalizedCode });
  if (!permission) {
    throw new ApiError(404, `Permission ${normalizedCode} not found`);
  }

  const roles = await Role.find({ permissionCodes: normalizedCode }).select(
    "name description isSystem isActive"
  );

  return { permission, roles };
};

export const createPermission = async (
  actorUser,
  { module, action, code, description }
) => {
  const resolvedCode = code || `${module}.${action}`;
  const existing = await Permission.findOne({
    $or: [{ code: resolvedCode }, { module, action }],
  });

  if (existing) {
    throw new ApiError(409, `Permission ${resolvedCode} already exists`);
  }

  const permission = await Permission.create({
    module,
    action,
    code: resolvedCode,
    description,
  });

  await Role.updateOne(
    { name: "SUPER_ADMIN" },
    { $addToSet: { permissionCodes: resolvedCode } }
  );

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "PERMISSION_CREATED",
    entityType: "Permission",
    entityId: permission._id.toString(),
    changes: { code: resolvedCode, module, action },
  });

  return permission;
};

export const getDashboardOverview = async () => {
  const baseFilter = { deletedAt: null };
  const startOfToday = new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);

  const [
    totalUsers,
    userTypeCounts,
    statusCounts,
    recentRegistrations,
    totalBookings,
    todaysBookings,
    bookingStatusCounts,
    recentBookings,
    activeVehicles,
    activeHotels,
    publishedTours,
    pendingSuppliers,
    pendingDrivers,
    pendingB2B,
    pendingPayouts,
    pendingRefunds,
    paymentTotals,
    openEnquiries,
    todaysPickups,
    dueFollowUps,
    newLeadsCount,
    inProcessLeadsCount,
    wonLeadsCount,
  ] = await Promise.all([
    User.countDocuments(baseFilter),
    User.aggregate([
      { $match: baseFilter },
      { $group: { _id: "$userType", count: { $sum: 1 } } },
    ]),
    User.aggregate([
      { $match: baseFilter },
      { $group: { _id: "$accountStatus", count: { $sum: 1 } } },
    ]),
    User.find(baseFilter)
      .select("fullName email phone userType accountStatus createdAt")
      .sort({ createdAt: -1 })
      .limit(8),
    Booking.countDocuments(),
    Booking.countDocuments({ createdAt: { $gte: startOfToday } }),
    Booking.aggregate([
      { $group: { _id: "$bookingStatus", count: { $sum: 1 } } },
    ]),
    Booking.find()
      .select("bookingReference bookingType bookingStatus totalEstimatedPayable currency createdAt")
      .sort({ createdAt: -1 })
      .limit(8),
    Vehicle.countDocuments({
      verificationStatus: "VERIFIED",
      operationalStatus: "ACTIVE",
      deletedAt: null,
    }),
    Hotel.countDocuments({ status: "APPROVED", isActive: true, deletedAt: null }),
    TourPackage.countDocuments({
      approvalStatus: "APPROVED",
      publicationStatus: "PUBLISHED",
      deletedAt: null,
    }),
    SupplierProfile.countDocuments({
      verificationStatus: { $in: ["SUBMITTED", "UNDER_REVIEW"] },
    }),
    DriverProfile.countDocuments({ verificationStatus: "PENDING_VERIFICATION" }),
    B2BAccount.countDocuments({
      verificationStatus: { $in: ["PENDING", "UNDER_REVIEW"] },
    }),
    B2BPayout.countDocuments({
      status: { $in: ["PENDING", "APPROVED"] },
    }),
    Refund.countDocuments({
      refundStatus: { $in: ["REQUESTED", "PENDING_APPROVAL", "APPROVED"] },
    }),
    Payment.aggregate([
      {
        $match: {
          paymentStatus: {
            $in: ["CAPTURED", "PARTIALLY_REFUNDED", "REFUNDED"],
          },
        },
      },
      {
        $group: {
          _id: null,
          totalCollected: { $sum: "$amount" },
          totalRefunded: { $sum: "$refundedAmount" },
          count: { $sum: 1 },
        },
      },
    ]),
    TourEnquiry.countDocuments({ status: { $in: ["NEW", "CONTACTED"] } }),
    Booking.find({
      startAt: {
        $gte: startOfToday,
        $lte: new Date(startOfToday.getTime() + 48 * 60 * 60 * 1000),
      },
      bookingStatus: { $in: ["CONFIRMED", "ASSIGNED", "DRIVER_ASSIGNED"] },
    })
      .select(
        "bookingReference bookingCategory bookingType bookingStatus startAt pickupLocation dropLocation contactDetails vehicleId driverId"
      )
      .sort({ startAt: 1 })
      .limit(8)
      .lean(),
    LeadEnquiry.find({
      isArchived: { $ne: true },
      followUpDate: {
        $ne: null,
        $lte: new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000),
      },
      stage: { $nin: ["WON", "LOST", "JUNK", "NOT_INTERESTED", "DUPLICATE"] },
    })
      .populate("ownerId", "fullName")
      .select("fullName phone leadCategory serviceType stage followUpDate followUpNote ownerId")
      .sort({ followUpDate: 1 })
      .limit(8)
      .lean(),
    LeadEnquiry.countDocuments({ isArchived: { $ne: true }, stage: "NEW" }),
    LeadEnquiry.countDocuments({
      isArchived: { $ne: true },
      stage: { $in: ["CALL_BACK", "UNANSWERED", "NOT_REACHABLE", "PROPOSAL_SENT", "VERBAL_WON"] },
    }),
    LeadEnquiry.countDocuments({ isArchived: { $ne: true }, stage: "WON" }),
  ]);

  const byUserType = {
    CUSTOMER: 0,
    ADMIN: 0,
    SUPPLIER: 0,
    DRIVER: 0,
    B2B: 0,
  };
  for (const item of userTypeCounts) {
    byUserType[item._id] = item.count;
  }

  const byAccountStatus = {
    active: 0,
    pending: 0,
    suspended: 0,
    blocked: 0,
    deactivated: 0,
  };
  for (const item of statusCounts) {
    byAccountStatus[item._id] = item.count;
  }

  const bookingsByStatus = {};
  for (const item of bookingStatusCounts) {
    bookingsByStatus[item._id] = item.count;
  }

  const activeUsers = byAccountStatus.active;
  const inactiveUsers = totalUsers - activeUsers;
  const paymentSummary = paymentTotals[0] || {
    totalCollected: 0,
    totalRefunded: 0,
    count: 0,
  };

  return {
    totalUsers,
    activeUsers,
    inactiveUsers,
    byUserType,
    byAccountStatus,
    recentRegistrations,
    bookings: {
      total: totalBookings,
      today: todaysBookings,
      pending:
        (bookingsByStatus.PENDING_CONFIRMATION || 0) +
        (bookingsByStatus.PENDING_PAYMENT || 0),
      confirmed: bookingsByStatus.CONFIRMED || 0,
      completed: bookingsByStatus.COMPLETED || 0,
      cancelled: bookingsByStatus.CANCELLED || 0,
      byStatus: bookingsByStatus,
      recent: recentBookings,
    },
    inventory: {
      activeVehicles,
      activeHotels,
      publishedTours,
    },
    approvals: {
      pendingSuppliers,
      pendingDrivers,
      pendingB2B,
      pendingPayouts,
      pendingRefunds,
      openEnquiries,
    },
    crm: {
      newLeads: newLeadsCount,
      inProcess: inProcessLeadsCount,
      wonLeads: wonLeadsCount,
      todaysPickups,
      dueFollowUps,
    },
    payments: {
      capturedCount: paymentSummary.count,
      totalCollected: paymentSummary.totalCollected,
      totalRefunded: paymentSummary.totalRefunded,
      netRevenue: Math.max(
        0,
        paymentSummary.totalCollected - paymentSummary.totalRefunded
      ),
    },
  };
};

export const getRecentActivity = async (limit = 20) => {
  return ActivityLog.find()
    .populate("actorUserId", "fullName email userType")
    .sort({ createdAt: -1 })
    .limit(limit);
};

export const listActivityLogs = async ({
  page = 1,
  limit = 20,
  actorUserId,
  action,
  entityType,
  entityId,
}) => {
  const filter = {};
  if (actorUserId) filter.actorUserId = actorUserId;
  if (action) filter.action = action;
  if (entityType) filter.entityType = entityType;
  if (entityId) filter.entityId = entityId;

  const skip = (page - 1) * limit;

  const [logs, total] = await Promise.all([
    ActivityLog.find(filter)
      .populate("actorUserId", "fullName email userType")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    ActivityLog.countDocuments(filter),
  ]);

  return {
    logs,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// ==================== SUPPORT TICKETS ====================

export const listAdminSupportTickets = async ({
  page = 1,
  limit = 20,
  status,
  category,
  search,
}) => {
  const filter = {};
  if (status) filter.status = status;
  if (category) filter.category = category;
  if (search) {
    const safeRegex = new RegExp(escapeRegex(search.trim()), "i");
    filter.$or = [{ ticketNumber: safeRegex }, { subject: safeRegex }];
  }

  const parsedPage = Math.max(1, Number(page) || 1);
  const parsedLimit = Math.min(50, Math.max(1, Number(limit) || 20));
  const skip = (parsedPage - 1) * parsedLimit;

  const [tickets, total] = await Promise.all([
    SupportTicket.find(filter)
      .populate("userId", "fullName email phone")
      .populate("bookingId", "bookingReference bookingStatus")
      .populate("assignedTo", "fullName email")
      .sort({ lastReplyAt: -1 })
      .skip(skip)
      .limit(parsedLimit)
      .lean(),
    SupportTicket.countDocuments(filter),
  ]);

  return {
    tickets,
    pagination: {
      total,
      page: parsedPage,
      limit: parsedLimit,
      totalPages: Math.ceil(total / parsedLimit),
    },
  };
};

export const getAdminSupportTicketById = async (ticketId) => {
  const ticket = await SupportTicket.findById(ticketId)
    .select("+internalNotes")
    .populate("userId", "fullName email phone")
    .populate("bookingId", "bookingReference bookingStatus bookingType")
    .populate("assignedTo", "fullName email")
    .populate("messages.senderId", "fullName email userType");
  if (!ticket) {
    throw new ApiError(404, "Support ticket not found");
  }
  return ticket;
};

export const updateAdminSupportTicket = async (actorUser, ticketId, updates) => {
  const ticket = await SupportTicket.findById(ticketId);
  if (!ticket) {
    throw new ApiError(404, "Support ticket not found");
  }

  if (updates.status) {
    ticket.status = updates.status;
    if (updates.status === "RESOLVED") ticket.resolvedAt = new Date();
    if (updates.status === "CLOSED") ticket.closedAt = new Date();
  }
  if (updates.priority) ticket.priority = updates.priority;
  if (updates.assignedTo !== undefined) ticket.assignedTo = updates.assignedTo || null;

  await ticket.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_SUPPORT_TICKET_UPDATED",
    entityType: "SupportTicket",
    entityId: ticket._id.toString(),
    changes: updates,
  });

  if (updates.status) {
    await notificationService.emitBookingEvent({
      userId: ticket.userId,
      bookingId: ticket.bookingId || null,
      event: "SUPPORT_TICKET_UPDATED",
      title: `Ticket ${ticket.ticketNumber} updated`,
      message: `Your support ticket status is now ${ticket.status}.`,
      metadata: { ticketId: ticket._id.toString(), ticketNumber: ticket.ticketNumber },
    });
  } else if (updates.assignedTo) {
    await notificationService.emitBookingEvent({
      userId: ticket.userId,
      bookingId: ticket.bookingId || null,
      event: "SUPPORT_TICKET_ASSIGNED",
      title: `Ticket ${ticket.ticketNumber} assigned`,
      message: `A support specialist has been assigned to your ticket.`,
      metadata: { ticketId: ticket._id.toString(), ticketNumber: ticket.ticketNumber },
    });
  }

  return ticket;
};

export const replyAdminSupportTicket = async (actorUser, ticketId, { message, status }) => {
  const ticket = await SupportTicket.findById(ticketId);
  if (!ticket) {
    throw new ApiError(404, "Support ticket not found");
  }

  ticket.messages.push({
    senderId: actorUser.id,
    senderType: "ADMIN",
    message,
  });
  ticket.lastReplyAt = new Date();
  if (status) {
    ticket.status = status;
    if (status === "RESOLVED") ticket.resolvedAt = new Date();
    if (status === "CLOSED") ticket.closedAt = new Date();
  } else if (ticket.status === "OPEN") {
    ticket.status = "WAITING_FOR_CUSTOMER";
  }

  await ticket.save();

  await notificationService.emitBookingEvent({
    userId: ticket.userId,
    bookingId: ticket.bookingId || null,
    event: "SUPPORT_TICKET_REPLY",
    title: `New reply on ticket ${ticket.ticketNumber}`,
    message: message.slice(0, 160),
    metadata: { ticketId: ticket._id.toString(), ticketNumber: ticket.ticketNumber },
  });

  return ticket;
};

export const addAdminSupportTicketNote = async (actorUser, ticketId, note) => {
  const ticket = await SupportTicket.findById(ticketId).select("+internalNotes");
  if (!ticket) {
    throw new ApiError(404, "Support ticket not found");
  }
  ticket.internalNotes.push({
    note,
    addedBy: actorUser.id,
    addedAt: new Date(),
  });
  await ticket.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_SUPPORT_TICKET_NOTE_ADDED",
    entityType: "SupportTicket",
    entityId: ticket._id.toString(),
    changes: {},
  });

  return ticket.internalNotes;
};
