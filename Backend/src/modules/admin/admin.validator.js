import { z } from "zod";
import { ACCOUNT_STATUSES, USER_TYPES } from "../../models/index.js";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format");

const strongPassword = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password cannot exceed 128 characters")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter")
  .regex(/[0-9]/, "Password must contain at least one number");

export const idParamSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
};

export const listUsersQuerySchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().max(100).optional(),
    userType: z.enum(USER_TYPES).optional(),
    accountStatus: z.enum(ACCOUNT_STATUSES).optional(),
    sortBy: z
      .enum(["createdAt", "fullName", "email", "lastLoginAt", "accountStatus"])
      .default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
  }),
};

export const createUserByAdminSchema = {
  body: z.object({
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().email().toLowerCase(),
    phone: z.string().trim().min(7).max(20),
    password: strongPassword,
    userType: z.enum(USER_TYPES),
    accountStatus: z.enum(ACCOUNT_STATUSES).default("active"),
    roleNames: z.array(z.string().trim().toUpperCase()).min(1),
  }),
};

export const updateUserByAdminSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z
    .object({
      fullName: z.string().trim().min(2).max(120).optional(),
      email: z.string().trim().email().toLowerCase().optional(),
      phone: z.string().trim().min(7).max(20).optional(),
      userType: z.enum(USER_TYPES).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided for update",
    }),
};

export const updateUserStatusSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    accountStatus: z.enum(ACCOUNT_STATUSES),
  }),
};

export const blockUserSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    blocked: z.boolean(),
    reason: z.string().trim().max(300).optional(),
  }),
};

export const updateUserRolesSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    roleNames: z.array(z.string().trim().toUpperCase()).min(1),
  }),
};

export const createRoleSchema = {
  body: z.object({
    name: z
      .string()
      .trim()
      .min(2)
      .max(50)
      .regex(/^[A-Za-z0-9_]+$/, "Role name must be alphanumeric/underscore")
      .transform((v) => v.toUpperCase()),
    description: z.string().trim().max(300).default(""),
    permissionCodes: z.array(z.string().trim().toLowerCase()).default([]),
  }),
};

export const updateRoleSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z
    .object({
      name: z
        .string()
        .trim()
        .min(2)
        .max(50)
        .regex(/^[A-Za-z0-9_]+$/, "Role name must be alphanumeric/underscore")
        .transform((v) => v.toUpperCase())
        .optional(),
      description: z.string().trim().max(300).optional(),
      isActive: z.boolean().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided for update",
    }),
};

export const updateRolePermissionsSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z
    .object({
      add: z.array(z.string().trim().toLowerCase()).optional(),
      remove: z.array(z.string().trim().toLowerCase()).optional(),
      permissionCodes: z.array(z.string().trim().toLowerCase()).optional(),
    })
    .refine(
      (data) =>
        data.permissionCodes !== undefined ||
        (data.add && data.add.length > 0) ||
        (data.remove && data.remove.length > 0),
      {
        message: "Provide permissionCodes, add, or remove permissions",
      }
    ),
};

export const createPermissionSchema = {
  body: z.object({
    module: z
      .string()
      .trim()
      .min(2)
      .max(50)
      .regex(/^[a-z0-9_]+$/, "Module must be lowercase alphanumeric/underscore")
      .toLowerCase(),
    action: z
      .string()
      .trim()
      .min(2)
      .max(50)
      .regex(/^[a-z0-9_]+$/, "Action must be lowercase alphanumeric/underscore")
      .toLowerCase(),
    code: z
      .string()
      .trim()
      .min(3)
      .max(100)
      .regex(/^[a-z0-9_]+\.[a-z0-9_]+$/, "Code must follow module.action format")
      .toLowerCase()
      .optional(),
    description: z.string().trim().max(300).default(""),
  }),
};

export const listActivityLogsQuerySchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    actorUserId: objectIdSchema.optional(),
    action: z.string().trim().max(100).optional(),
    entityType: z.string().trim().max(100).optional(),
    entityId: z.string().trim().max(100).optional(),
  }),
};
