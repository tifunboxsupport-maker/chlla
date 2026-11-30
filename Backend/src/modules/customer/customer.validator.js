import { z } from "zod";
import {
  REVIEW_TARGET_TYPES,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  WISHLIST_ITEM_TYPES,
} from "../../models/index.js";

const objectIdString = z
  .string()
  .trim()
  .regex(/^[a-f\d]{24}$/i, "Invalid ID format");

export const idParamSchema = {
  params: z.object({
    id: objectIdString,
  }),
};

export const createSupportTicketSchema = {
  body: z.object({
    bookingId: objectIdString.optional().nullable(),
    category: z.enum(TICKET_CATEGORIES).default("GENERAL"),
    priority: z.enum(TICKET_PRIORITIES).default("MEDIUM"),
    subject: z.string().trim().min(3).max(200),
    description: z.string().trim().min(5).max(4000),
    attachments: z
      .array(
        z.object({
          fileName: z.string().trim().min(1).max(200),
          fileUrl: z.string().trim().url().max(1000),
          mimeType: z.string().trim().max(100).optional(),
        })
      )
      .max(5)
      .optional(),
  }),
};

export const replySupportTicketSchema = {
  params: z.object({
    id: objectIdString,
  }),
  body: z.object({
    message: z.string().trim().min(1).max(4000),
    attachments: z
      .array(
        z.object({
          fileName: z.string().trim().min(1).max(200),
          fileUrl: z.string().trim().url().max(1000),
          mimeType: z.string().trim().max(100).optional(),
        })
      )
      .max(5)
      .optional(),
  }),
};

export const createReviewSchema = {
  body: z.object({
    bookingId: objectIdString,
    targetType: z.enum(REVIEW_TARGET_TYPES),
    targetId: objectIdString,
    targetTitle: z.string().trim().max(200).optional(),
    rating: z.coerce.number().int().min(1).max(5),
    title: z.string().trim().max(150).optional(),
    comment: z.string().trim().min(5).max(2000),
  }),
};

export const updateReviewSchema = {
  params: z.object({
    id: objectIdString,
  }),
  body: z.object({
    rating: z.coerce.number().int().min(1).max(5).optional(),
    title: z.string().trim().max(150).optional(),
    comment: z.string().trim().min(5).max(2000).optional(),
  }),
};

export const addWishlistItemSchema = {
  body: z.object({
    itemType: z.enum(WISHLIST_ITEM_TYPES),
    itemId: objectIdString,
    title: z.string().trim().max(200).optional(),
    subtitle: z.string().trim().max(200).optional(),
    imageUrl: z.string().trim().max(1000).optional(),
  }),
};

export const deleteRequestSchema = {
  body: z.object({
    password: z.string().min(1, "Password is required to confirm deletion request"),
    reason: z.string().trim().max(500).optional(),
  }),
};
