import { z } from "zod";

const strongPassword = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password cannot exceed 128 characters")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter")
  .regex(/[0-9]/, "Password must contain at least one number");

export const registerSchema = {
  body: z.object({
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().email("Invalid email address").toLowerCase(),
    phone: z
      .string()
      .trim()
      .min(7, "Phone number is too short")
      .max(20, "Phone number is too long"),
    password: strongPassword,
  }),
};

export const loginSchema = {
  body: z
    .object({
      identifier: z.string().trim().min(3).optional(),
      email: z.string().trim().email().toLowerCase().optional(),
      phone: z.string().trim().min(7).max(20).optional(),
      password: z.string().min(1, "Password is required"),
    })
    .refine((data) => Boolean(data.identifier || data.email || data.phone), {
      message: "Email, phone, or identifier is required",
      path: ["identifier"],
    }),
};

export const refreshSchema = {
  body: z.object({
    refreshToken: z.string().min(1, "Refresh token is required"),
  }),
};

export const logoutSchema = {
  body: z.object({
    refreshToken: z.string().min(1).optional(),
  }),
};

export const changePasswordSchema = {
  body: z.object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: strongPassword,
  }),
};

export const forgotPasswordSchema = {
  body: z.object({
    email: z.string().trim().email("Invalid email address").toLowerCase(),
  }),
};

export const resetPasswordSchema = {
  body: z.object({
    token: z.string().min(1, "Reset token is required"),
    newPassword: strongPassword,
  }),
};
