import { z } from "zod";
import {
  DEVICE_PLATFORMS,
  NOTIFICATION_CHANNELS,
} from "../../models/index.js";

const objectIdString = z
  .string()
  .trim()
  .regex(/^[a-f\d]{24}$/i, "Invalid ID format");

export const idParamSchema = {
  params: z.object({ id: objectIdString }),
};

export const registerFcmTokenSchema = {
  body: z.object({
    token: z.string().trim().min(10, "Valid FCM token is required").max(1000),
    platform: z.enum(DEVICE_PLATFORMS).default("WEB"),
    deviceLabel: z.string().trim().max(120).optional(),
  }),
};

export const unregisterFcmTokenSchema = {
  body: z.object({
    token: z.string().trim().min(10).max(1000),
  }),
};

export const updatePreferencesSchema = {
  body: z.object({
    pushEnabled: z.boolean().optional(),
    emailEnabled: z.boolean().optional(),
    smsEnabled: z.boolean().optional(),
    whatsappEnabled: z.boolean().optional(),
    essentialUpdates: z.boolean().optional(),
    promotionalUpdates: z.boolean().optional(),
  }),
};

export const adminSendNotificationSchema = {
  body: z.object({
    userId: objectIdString,
    bookingId: objectIdString.optional().nullable(),
    event: z.string().trim().min(2).max(80).default("ADMIN_NOTIFICATION"),
    channel: z.enum(NOTIFICATION_CHANNELS).default("PUSH"),
    templateId: objectIdString.optional(),
    variables: z.record(z.string(), z.any()).optional(),
    subject: z.string().trim().max(250).optional(),
    title: z.string().trim().min(1).max(200).optional(),
    message: z.string().trim().min(1).max(2000).optional(),
    isPromotional: z.boolean().default(false),
  }),
};

export const adminBulkSendSchema = {
  body: z.object({
    userIds: z.array(objectIdString).max(500).optional(),
    targetUserType: z.enum(["CUSTOMER", "ALL"]).default("CUSTOMER"),
    event: z.string().trim().min(2).max(80).default("GENERAL_ANNOUNCEMENT"),
    channel: z.enum(NOTIFICATION_CHANNELS).default("PUSH"),
    title: z.string().trim().min(2).max(200),
    message: z.string().trim().min(2).max(2000),
    isPromotional: z.boolean().default(true),
  }),
};

export const createTemplateSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(120),
    eventKey: z.string().trim().min(2).max(80).toUpperCase(),
    channel: z.enum(NOTIFICATION_CHANNELS).default("PUSH"),
    subject: z.string().trim().max(250).optional(),
    body: z.string().trim().min(2).max(3000),
    variables: z.array(z.string().trim()).optional(),
    isActive: z.boolean().default(true),
  }),
};

export const updateTemplateSchema = {
  params: z.object({ id: objectIdString }),
  body: z.object({
    name: z.string().trim().min(2).max(120).optional(),
    channel: z.enum(NOTIFICATION_CHANNELS).optional(),
    subject: z.string().trim().max(250).optional(),
    body: z.string().trim().min(2).max(3000).optional(),
    variables: z.array(z.string().trim()).optional(),
    isActive: z.boolean().optional(),
  }),
};
