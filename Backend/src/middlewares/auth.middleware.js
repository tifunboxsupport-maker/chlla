import { User } from "../models/index.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { verifyAccessToken } from "../utils/token.js";

export const authenticate = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new ApiError(401, "Authentication required");
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new ApiError(401, "Authentication required");
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    throw new ApiError(401, "Invalid or expired access token");
  }

  const user = await User.findById(payload.sub).populate("roles");

  if (!user || user.deletedAt) {
    throw new ApiError(401, "Account no longer exists");
  }

  if (user.accountStatus !== "active") {
    throw new ApiError(
      403,
      `Account is ${user.accountStatus}. Access denied.`
    );
  }

  if (user.passwordChangedAt && payload.iat) {
    const changedAtSeconds = Math.floor(user.passwordChangedAt.getTime() / 1000);
    if (changedAtSeconds > payload.iat) {
      throw new ApiError(401, "Password was recently changed. Please log in again.");
    }
  }

  const activeRoles = (user.roles || []).filter((r) => r.isActive !== false);
  const roleNames = activeRoles.map((r) => r.name);
  const permissionSet = new Set();
  for (const role of activeRoles) {
    for (const code of role.permissionCodes || []) {
      permissionSet.add(code);
    }
  }

  req.user = {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    userType: user.userType,
    accountStatus: user.accountStatus,
    roles: roleNames,
    permissions: Array.from(permissionSet),
  };

  next();
});

export const authorizeRoles = (...allowedRoles) => {
  const normalizedAllowed = allowedRoles.map((r) => r.toUpperCase());

  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, "Authentication required"));
    }

    const hasRole = req.user.roles.some((role) =>
      normalizedAllowed.includes(role)
    );

    if (!hasRole) {
      return next(new ApiError(403, "Forbidden: insufficient role privileges"));
    }

    return next();
  };
};

export const authorizeUserTypes = (...allowedTypes) => {
  const normalizedTypes = allowedTypes.map((t) => t.toUpperCase());

  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, "Authentication required"));
    }

    if (!normalizedTypes.includes(req.user.userType)) {
      return next(new ApiError(403, "Forbidden: invalid account type"));
    }

    return next();
  };
};

export const requirePermission = (...requiredPermissions) => {
  const normalizedRequired = requiredPermissions.map((p) => p.toLowerCase());

  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, "Authentication required"));
    }

    if (
      req.user.roles.includes("SUPER_ADMIN") ||
      req.user.roles.includes("ADMIN") ||
      (req.user.userType === "ADMIN" && req.user.roles.length === 0)
    ) {
      return next();
    }

    const hasAll = normalizedRequired.every((perm) =>
      req.user.permissions.includes(perm)
    );

    if (!hasAll) {
      return next(
        new ApiError(403, "Forbidden: missing required permission")
      );
    }

    return next();
  };
};
