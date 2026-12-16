import { z } from "zod";
import {
  BOOKING_CATEGORIES,
  BOOKING_STATUSES,
  BOOKING_TYPES,
  PAYMENT_STATUSES,
  PRICING_OPERATING_MODES,
  VEHICLE_SERVICE_TYPES,
} from "../../models/index.js";
import { locationSchema } from "../../utils/location.js";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format");

export const idParamSchema = {
  params: z.object({ id: objectIdSchema }),
};

export const createBookingSchema = {
  body: z
    .object({
      vehicleId: objectIdSchema,
      bookingType: z.enum(BOOKING_TYPES).optional(),
      serviceType: z.enum(VEHICLE_SERVICE_TYPES),
      operatingMode: z.enum(PRICING_OPERATING_MODES),
      pickupLocation: locationSchema,
      dropLocation: locationSchema.optional(),
      startAt: z.coerce.date(),
      endAt: z.coerce.date(),
      passengerCount: z.coerce.number().int().min(1).max(100),
      luggageCount: z.coerce.number().int().min(0).max(100).default(0),
      luggageNotes: z.string().trim().max(300).default(""),
      contactDetails: z.object({
        fullName: z.string().trim().min(2).max(120),
        email: z.string().trim().email().toLowerCase(),
        phone: z.string().trim().min(7).max(20),
      }),
      specialRequests: z.string().trim().max(1000).default(""),
      estimatedDistanceKm: z.coerce.number().min(0).default(0),
      packageName: z.string().trim().max(100).optional(),
      additionalDrivers: z.coerce.number().int().min(0).max(5).default(0),
      selectedExtras: z.array(z.string().trim().toUpperCase()).default([]),
      companyBookingReference: z.string().trim().max(100).optional(),
      couponCode: z.string().trim().max(50).optional(),
      idempotencyKey: z.string().trim().min(4).max(120).optional(),
    })
    .strict()
    .refine((d) => d.endAt > d.startAt, {
      message: "endAt must be strictly after startAt",
      path: ["endAt"],
    }),
};

export const cancelBookingSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    reason: z.string().trim().min(3, "Cancellation reason is required").max(500),
  }),
};

export const supplierUpdateStatusSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    status: z.enum([
      "CONFIRMED",
      "PENDING_PAYMENT",
      "REJECTED",
      "IN_PROGRESS",
      "COMPLETED",
    ]),
    reason: z.string().trim().max(500).default(""),
  }),
};

export const adminUpdateStatusSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    status: z.enum(BOOKING_STATUSES),
    reason: z.string().trim().max(500).default(""),
  }),
};

export const assignVehicleSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    vehicleId: objectIdSchema,
    reason: z.string().trim().max(300).default(""),
  }),
};

export const assignDriverSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    driverId: objectIdSchema,
    reason: z.string().trim().max(300).default(""),
  }),
};

export const internalNoteSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    note: z.string().trim().min(1).max(1000),
  }),
};

export const listBookingsQuerySchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().max(100).optional(),
    bookingReference: z.string().trim().max(50).optional(),
    customerId: objectIdSchema.optional(),
    supplierId: objectIdSchema.optional(),
    vehicleId: objectIdSchema.optional(),
    bookingCategory: z.enum(BOOKING_CATEGORIES).optional(),
    bookingType: z.enum(BOOKING_TYPES).optional(),
    bookingStatus: z.enum(BOOKING_STATUSES).optional(),
    paymentStatus: z.enum(PAYMENT_STATUSES).optional(),
    fromDate: z.coerce.date().optional(),
    toDate: z.coerce.date().optional(),
    sortBy: z.enum(["createdAt", "startAt", "totalEstimatedPayable"]).default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
  }),
};

export const extendHoldSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    extraMinutes: z.coerce.number().int().min(5).max(120).default(15),
    reason: z.string().trim().max(300).default("Extended by admin"),
  }),
};

export const estimateTourBookingSchema = {
  body: z.object({
    tourPackageId: objectIdSchema,
    tourDepartureId: objectIdSchema.optional(),
    travelDate: z.coerce.date().optional(),
    adults: z.coerce.number().int().min(1).max(50).default(2),
    children: z.coerce.number().int().min(0).max(50).default(0),
    infants: z.coerce.number().int().min(0).max(20).default(0),
    roomSharingOption: z.enum(["SINGLE", "TWIN", "TRIPLE", "QUAD"]).optional(),
    selectedHotelUpgradeIndex: z.coerce.number().int().min(0).optional(),
    selectedTransportUpgradeIndex: z.coerce.number().int().min(0).optional(),
    selectedActivityCodes: z.array(z.string().trim().toUpperCase()).default([]),
    selectedAccommodationCategoryId: objectIdSchema.optional().nullable(),
    selectedRoomCategoryId: objectIdSchema.optional().nullable(),
    selectedAddons: z
      .array(
        z.object({
          addonId: objectIdSchema,
          quantity: z.coerce.number().int().min(1).max(100).default(1),
        })
      )
      .default([]),
    paymentPlanMode: z.enum(["FULL", "INSTALLMENTS_3"]).default("FULL"),
  }),
};

export const createTourBookingSchema = {
  body: z.object({
    tourPackageId: objectIdSchema,
    tourDepartureId: objectIdSchema,
    adults: z.coerce.number().int().min(1).max(50),
    children: z.coerce.number().int().min(0).max(50).default(0),
    infants: z.coerce.number().int().min(0).max(20).default(0),
    roomSharingOption: z.enum(["SINGLE", "TWIN", "TRIPLE", "QUAD"]).default("TWIN"),
    selectedHotelUpgradeIndex: z.coerce.number().int().min(0).optional(),
    selectedTransportUpgradeIndex: z.coerce.number().int().min(0).optional(),
    selectedActivityCodes: z.array(z.string().trim().toUpperCase()).default([]),
    selectedAccommodationCategoryId: objectIdSchema.optional().nullable(),
    selectedRoomCategoryId: objectIdSchema.optional().nullable(),
    selectedAddons: z
      .array(
        z.object({
          addonId: objectIdSchema,
          quantity: z.coerce.number().int().min(1).max(100).default(1),
        })
      )
      .default([]),
    paymentPlanMode: z.enum(["FULL", "INSTALLMENTS_3"]).default("FULL"),
    contactDetails: z.object({
      fullName: z.string().trim().min(2).max(120),
      email: z.string().trim().email().toLowerCase(),
      phone: z.string().trim().min(7).max(20),
    }),
    travellerDetails: z
      .array(
        z.object({
          fullName: z.string().trim().min(2).max(120),
          age: z.coerce.number().int().min(0).max(120).optional(),
          type: z.enum(["ADULT", "CHILD", "INFANT"]).default("ADULT"),
        })
      )
      .default([]),
    specialRequests: z.string().trim().max(1000).default(""),
    couponCode: z.string().trim().max(50).optional(),
    idempotencyKey: z.string().trim().min(4).max(120).optional(),
  }),
};
