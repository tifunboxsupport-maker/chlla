import { z } from "zod";
import {
  CAMPAIGN_POSITIONS,
  CAMPAIGN_STATUSES,
  DISCOUNT_TYPES,
} from "../../models/index.js";

const objectIdString = z
  .string()
  .trim()
  .regex(/^[a-f\d]{24}$/i, "Invalid ID format");

export const idParamSchema = {
  params: z.object({ id: objectIdString }),
};

export const validateCouponSchema = {
  body: z.object({
    code: z.string().trim().min(2).max(50),
    bookingCategory: z.enum(["VEHICLE_RENTAL", "TOUR_PACKAGE"]).default("VEHICLE_RENTAL"),
    vehicleCategoryId: objectIdString.optional().nullable(),
    tourPackageId: objectIdString.optional().nullable(),
    bookingAmount: z.coerce.number().min(0),
  }),
};

export const createCouponSchema = {
  body: z.object({
    code: z.string().trim().min(2).max(50),
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().max(500).optional(),
    discountType: z.enum(DISCOUNT_TYPES).default("PERCENTAGE"),
    discountValue: z.coerce.number().min(0),
    maxDiscountAmount: z.coerce.number().min(0).nullable().optional(),
    minBookingAmount: z.coerce.number().min(0).default(0),
    startDate: z.coerce.date(),
    expiryDate: z.coerce.date(),
    isActive: z.boolean().default(true),
    totalUsageLimit: z.coerce.number().int().min(1).nullable().optional(),
    perUserLimit: z.coerce.number().int().min(1).default(1),
    eligibleBookingTypes: z.array(z.enum(["VEHICLE_RENTAL", "TOUR_PACKAGE"])).default([]),
    eligibleVehicleCategoryIds: z.array(objectIdString).default([]),
    eligibleTourPackageIds: z.array(objectIdString).default([]),
    restrictedUserIds: z.array(objectIdString).default([]),
    firstBookingOnly: z.boolean().default(false),
    newCustomerOnly: z.boolean().default(false),
    minCustomerBookings: z.coerce.number().int().min(0).default(0),
    stackable: z.boolean().default(false),
  }),
};

export const updateCouponSchema = {
  params: z.object({ id: objectIdString }),
  body: createCouponSchema.body.partial(),
};

export const createCampaignSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(150),
    description: z.string().trim().max(1000).optional(),
    bannerImageUrl: z.string().trim().max(1000).optional(),
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
    eligibleBookingTypes: z.array(z.enum(["VEHICLE_RENTAL", "TOUR_PACKAGE"])).default([]),
    eligibleVehicleCategoryIds: z.array(objectIdString).default([]),
    eligibleTourPackageIds: z.array(objectIdString).default([]),
    couponId: objectIdString.optional().nullable(),
    status: z.enum(CAMPAIGN_STATUSES).default("DRAFT"),
    displayPosition: z.enum(CAMPAIGN_POSITIONS).default("HOME_HERO"),
    landingUrl: z.string().trim().max(500).default("/tours"),
  }),
};

export const updateCampaignSchema = {
  params: z.object({ id: objectIdString }),
  body: createCampaignSchema.body.partial(),
};
