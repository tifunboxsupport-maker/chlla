import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import {
  ActivityLog,
  PasswordResetToken,
  RefreshToken,
  Role,
  User,
} from "../../models/index.js";
import { ApiError } from "../../utils/ApiError.js";
import {
  generateRandomToken,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../../utils/token.js";

const sanitizeUser = (userDoc) => {
  const roleNames = (userDoc.roles || []).map((r) =>
    typeof r === "string" ? r : r.name
  );

  return {
    id: userDoc._id.toString(),
    fullName: userDoc.fullName,
    email: userDoc.email,
    phone: userDoc.phone,
    userType: userDoc.userType,
    accountStatus: userDoc.accountStatus,
    roles: roleNames,
    lastLoginAt: userDoc.lastLoginAt,
    createdAt: userDoc.createdAt,
  };
};

const issueTokenPair = async (user, metadata = {}, existingFamilyId = null) => {
  const roleNames = (user.roles || []).map((r) =>
    typeof r === "string" ? r : r.name
  );
  const jti = crypto.randomUUID();
  const familyId = existingFamilyId || crypto.randomUUID();

  const accessToken = signAccessToken({
    userId: user._id,
    userType: user.userType,
    roles: roleNames,
  });

  const refreshToken = signRefreshToken({
    userId: user._id,
    jti,
    familyId,
  });

  const decoded = jwt.decode(refreshToken);
  const expiresAt = new Date(decoded.exp * 1000);

  await RefreshToken.create({
    userId: user._id,
    tokenHash: hashToken(refreshToken),
    jti,
    familyId,
    expiresAt,
    userAgent: metadata.userAgent || "",
    ipAddress: metadata.ipAddress || "",
  });

  return { accessToken, refreshToken, jti };
};

export const registerCustomer = async (
  { fullName, email, phone, password },
  metadata = {}
) => {
  const existing = await User.findOne({
    $or: [{ email }, { phone }],
  });

  if (existing) {
    throw new ApiError(409, "An account with this email or phone already exists");
  }

  const passwordHash = await bcrypt.hash(password, env.BCRYPT_SALT_ROUNDS);
  const customerRole = await Role.findOne({ name: "CUSTOMER" });

  const user = await User.create({
    fullName,
    email,
    phone,
    passwordHash,
    userType: "CUSTOMER",
    accountStatus: "active",
    roles: customerRole ? [customerRole._id] : [],
  });

  await user.populate("roles");

  await ActivityLog.create({
    actorUserId: user._id,
    action: "USER_REGISTERED",
    entityType: "User",
    entityId: user._id.toString(),
    changes: { userType: "CUSTOMER" },
  });

  const tokens = await issueTokenPair(user, metadata);

  return {
    user: sanitizeUser(user),
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };
};

export const loginUser = async (
  { identifier, email, phone, password },
  metadata = {}
) => {
  const loginKey = (identifier || email || phone).trim();
  const normalizedEmail = loginKey.toLowerCase();

  const user = await User.findOne({
    $or: [{ email: normalizedEmail }, { phone: loginKey }],
  })
    .select("+passwordHash")
    .populate("roles");

  if (!user || user.deletedAt) {
    throw new ApiError(401, "Invalid credentials");
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new ApiError(401, "Invalid credentials");
  }

  if (user.accountStatus !== "active") {
    throw new ApiError(
      403,
      `Account is ${user.accountStatus}. Please contact support.`
    );
  }

  user.lastLoginAt = new Date();
  await user.save();

  await ActivityLog.create({
    actorUserId: user._id,
    action: "USER_LOGGED_IN",
    entityType: "User",
    entityId: user._id.toString(),
    changes: {},
  });

  const tokens = await issueTokenPair(user, metadata);

  return {
    user: sanitizeUser(user),
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };
};

export const refreshAccessToken = async (rawRefreshToken, metadata = {}) => {
  let payload;
  try {
    payload = verifyRefreshToken(rawRefreshToken);
  } catch {
    throw new ApiError(401, "Invalid or expired refresh token");
  }

  const tokenHash = hashToken(rawRefreshToken);
  const storedToken = await RefreshToken.findOne({ tokenHash });

  if (!storedToken) {
    throw new ApiError(401, "Refresh token not recognized");
  }

  if (storedToken.revokedAt) {
    await RefreshToken.updateMany(
      { familyId: storedToken.familyId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    throw new ApiError(401, "Refresh token reuse detected. Session revoked.");
  }

  if (storedToken.expiresAt < new Date()) {
    throw new ApiError(401, "Refresh token expired");
  }

  const user = await User.findById(payload.sub).populate("roles");
  if (!user || user.deletedAt || user.accountStatus !== "active") {
    await RefreshToken.updateMany(
      { userId: storedToken.userId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    throw new ApiError(403, "Account is inactive or unavailable");
  }

  const newTokens = await issueTokenPair(user, metadata, storedToken.familyId);

  storedToken.revokedAt = new Date();
  storedToken.replacedByJti = newTokens.jti;
  await storedToken.save();

  return {
    user: sanitizeUser(user),
    accessToken: newTokens.accessToken,
    refreshToken: newTokens.refreshToken,
  };
};

export const logoutUser = async (rawRefreshToken) => {
  if (!rawRefreshToken) {
    return;
  }

  const tokenHash = hashToken(rawRefreshToken);
  await RefreshToken.updateOne(
    { tokenHash, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
};

export const changePassword = async (
  userId,
  { currentPassword, newPassword }
) => {
  const user = await User.findById(userId).select("+passwordHash");
  if (!user || user.deletedAt) {
    throw new ApiError(404, "User not found");
  }

  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(400, "Current password is incorrect");
  }

  if (currentPassword === newPassword) {
    throw new ApiError(
      400,
      "New password must be different from the current password"
    );
  }

  user.passwordHash = await bcrypt.hash(newPassword, env.BCRYPT_SALT_ROUNDS);
  user.passwordChangedAt = new Date();
  await user.save();

  await RefreshToken.updateMany(
    { userId: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );

  await ActivityLog.create({
    actorUserId: user._id,
    action: "PASSWORD_CHANGED",
    entityType: "User",
    entityId: user._id.toString(),
    changes: {},
  });
};

export const forgotPassword = async ({ email }) => {
  const user = await User.findOne({ email, deletedAt: null });

  if (!user || user.accountStatus !== "active") {
    return { sent: true };
  }

  const rawToken = generateRandomToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(
    Date.now() + env.PASSWORD_RESET_EXPIRES_MINUTES * 60 * 1000
  );

  await PasswordResetToken.updateMany(
    { userId: user._id, usedAt: null },
    { $set: { usedAt: new Date() } }
  );

  await PasswordResetToken.create({
    userId: user._id,
    tokenHash,
    expiresAt,
  });

  await ActivityLog.create({
    actorUserId: user._id,
    action: "PASSWORD_RESET_REQUESTED",
    entityType: "User",
    entityId: user._id.toString(),
    changes: {},
  });

  return {
    sent: true,
    ...(env.NODE_ENV !== "production" && { resetToken: rawToken }),
  };
};

export const resetPassword = async ({ token, newPassword }) => {
  const tokenHash = hashToken(token);
  const resetDoc = await PasswordResetToken.findOne({
    tokenHash,
    usedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!resetDoc) {
    throw new ApiError(400, "Invalid or expired password reset token");
  }

  const user = await User.findById(resetDoc.userId).select("+passwordHash");
  if (!user || user.deletedAt || user.accountStatus !== "active") {
    throw new ApiError(403, "Account is inactive or unavailable");
  }

  user.passwordHash = await bcrypt.hash(newPassword, env.BCRYPT_SALT_ROUNDS);
  user.passwordChangedAt = new Date();
  await user.save();

  resetDoc.usedAt = new Date();
  await resetDoc.save();

  await RefreshToken.updateMany(
    { userId: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );

  await ActivityLog.create({
    actorUserId: user._id,
    action: "PASSWORD_RESET_COMPLETED",
    entityType: "User",
    entityId: user._id.toString(),
    changes: {},
  });
};
