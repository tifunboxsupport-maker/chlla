import { z } from "zod";
import {
  PRICING_OPERATING_MODES,
  VEHICLE_FUEL_TYPES,
  VEHICLE_SERVICE_TYPES,
  VEHICLE_TRANSMISSION_TYPES,
} from "../../models/index.js";
import { locationSchema } from "../../utils/location.js";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format");

export const idParamSchema = {
  params: z.object({ id: objectIdSchema }),
};

export const vehicleIdParamSchema = {
  params: z.object({ vehicleId: objectIdSchema }),
};

const dateRangeRefinement = (data) => {
  if (data.startAt && data.endAt) {
    return new Date(data.endAt) > new Date(data.startAt);
  }
  return true;
};

export const searchVehiclesQuerySchema = {
  query: z
    .object({
      pickupCity: z.string().trim().min(2).max(100).optional(),
      dropCity: z.string().trim().max(100).optional(),
      pickupLocation: z.string().trim().max(200).optional(),
      dropLocation: z.string().trim().max(200).optional(),
      pickupDate: z.string().trim().optional(),
      pickupTime: z.string().trim().optional(),
      returnDate: z.string().trim().optional(),
      returnTime: z.string().trim().optional(),
      startAt: z.coerce.date().optional(),
      endAt: z.coerce.date().optional(),
      categoryId: objectIdSchema.optional(),
      categorySlug: z.string().trim().max(100).optional(),
      passengerCount: z.coerce.number().int().min(1).max(100).optional(),
      luggageCapacity: z.coerce.number().int().min(0).max(100).optional(),
      operatingMode: z.enum(PRICING_OPERATING_MODES).optional(),
      serviceType: z.enum(VEHICLE_SERVICE_TYPES).optional(),
      minPrice: z.coerce.number().min(0).optional(),
      maxPrice: z.coerce.number().min(0).optional(),
      fuelType: z.enum(VEHICLE_FUEL_TYPES).optional(),
      transmissionType: z.enum(VEHICLE_TRANSMISSION_TYPES).optional(),
      features: z.string().trim().max(300).optional(),
      estimatedDistanceKm: z.coerce.number().min(0).optional(),
      sortBy: z
        .enum(["price_asc", "price_desc", "capacity_desc", "capacity_asc"])
        .default("capacity_asc"),
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(50).default(20),
    })
    .refine(dateRangeRefinement, {
      message: "endAt must be strictly after startAt",
      path: ["endAt"],
    }),
};

export const getVehicleAvailabilityQuerySchema = {
  params: z.object({ id: objectIdSchema }),
  query: z
    .object({
      startAt: z.coerce.date().optional(),
      endAt: z.coerce.date().optional(),
    })
    .refine(dateRangeRefinement, {
      message: "endAt must be strictly after startAt",
      path: ["endAt"],
    }),
};

export const checkAvailabilitySchema = {
  body: z
    .object({
      vehicleId: objectIdSchema,
      startAt: z.coerce.date(),
      endAt: z.coerce.date(),
      serviceType: z.enum(VEHICLE_SERVICE_TYPES).optional(),
      operatingMode: z.enum(PRICING_OPERATING_MODES).optional(),
      pickupLocation: locationSchema.optional(),
      dropLocation: locationSchema.optional(),
      city: z.string().trim().max(100).optional(),
      estimatedDistanceKm: z.coerce.number().min(0).optional(),
    })
    .refine((d) => d.endAt > d.startAt, {
      message: "endAt must be strictly after startAt",
      path: ["endAt"],
    }),
};

export const createBlockSchema = {
  body: z
    .object({
      vehicleId: objectIdSchema,
      recordType: z.enum(["BLOCK", "MAINTENANCE"]).default("BLOCK"),
      startAt: z.coerce.date(),
      endAt: z.coerce.date(),
      reason: z.string().trim().max(300).default(""),
    })
    .refine((d) => d.endAt > d.startAt, {
      message: "endAt must be strictly after startAt",
      path: ["endAt"],
    }),
};

export const adminUpdateBlockSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z
    .object({
      recordType: z.enum(["BLOCK", "MAINTENANCE"]).optional(),
      status: z.enum(["ACTIVE", "RELEASED", "CANCELLED"]).optional(),
      startAt: z.coerce.date().optional(),
      endAt: z.coerce.date().optional(),
      reason: z.string().trim().max(300).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided",
    }),
};

export const listAvailabilityQuerySchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    vehicleId: objectIdSchema.optional(),
    supplierId: objectIdSchema.optional(),
    recordType: z.enum(["BLOCK", "MAINTENANCE", "BOOKING", "HOLD"]).optional(),
    status: z
      .enum(["ACTIVE", "RELEASED", "EXPIRED", "CONFIRMED", "CANCELLED"])
      .optional(),
  }),
};
