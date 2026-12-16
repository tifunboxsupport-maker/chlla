import { z } from "zod";
import {
  PAYMENT_PURPOSES,
  PAYMENT_RECORD_STATUSES,
  REFUND_STATUSES,
} from "../../models/index.js";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format");

export const idParamSchema = {
  params: z.object({ id: objectIdSchema }),
};

export const bookingIdParamSchema = {
  params: z.object({ bookingId: objectIdSchema }),
};

export const createOrderSchema = {
  body: z
    .object({
      bookingId: objectIdSchema,
      paymentPurpose: z.enum(PAYMENT_PURPOSES).default("FULL_BOOKING"),
      installmentTermNumber: z.coerce.number().int().min(1).max(3).optional(),
      payFullRemaining: z.boolean().optional(),
    })
    .strict(),
};

export const verifyPaymentSchema = {
  body: z.object({
    razorpay_order_id: z.string().trim().min(3),
    razorpay_payment_id: z.string().trim().min(3),
    razorpay_signature: z.string().trim().min(10),
  }),
};

export const reportFailureSchema = {
  body: z.object({
    razorpay_order_id: z.string().trim().min(3),
    razorpay_payment_id: z.string().trim().optional(),
    failureReason: z.string().trim().max(300).default("Payment cancelled or failed"),
  }),
};

export const refundRequestSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    amount: z.coerce.number().positive("Refund amount must be positive").optional(),
    reason: z.string().trim().min(3, "Refund reason is required").max(500),
  }),
};

export const adminRefundActionSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    remarks: z.string().trim().max(500).default(""),
  }),
};

export const listPaymentsQuerySchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    transactionRef: z.string().trim().max(60).optional(),
    bookingId: objectIdSchema.optional(),
    customerId: objectIdSchema.optional(),
    paymentStatus: z.enum(PAYMENT_RECORD_STATUSES).optional(),
    fromDate: z.coerce.date().optional(),
    toDate: z.coerce.date().optional(),
  }),
};

export const listRefundsQuerySchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    refundStatus: z.enum(REFUND_STATUSES).optional(),
    bookingId: objectIdSchema.optional(),
    customerId: objectIdSchema.optional(),
  }),
};
