import { z } from "zod";
import {
  HOTEL_CATEGORIES,
  HOTEL_STATUSES,
  ROOM_MEAL_PLANS,
} from "../../models/index.js";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format");

export const idParamSchema = {
  params: z.object({ id: objectIdSchema }),
};

export const slugParamSchema = {
  params: z.object({ slug: z.string().trim().min(2).max(200) }),
};

const imageSchema = z.object({
  url: z.string().trim().url(),
  caption: z.string().trim().max(150).optional(),
  isPrimary: z.boolean().optional(),
});

export const createHotelSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(200),
    slug: z
      .string()
      .trim()
      .min(2)
      .max(200)
      .regex(/^[a-z0-9-]+$/)
      .optional(),
    shortDescription: z.string().trim().max(500).default(""),
    description: z.string().trim().max(5000).default(""),
    category: z.enum(HOTEL_CATEGORIES).default("HOTEL"),
    starRating: z.coerce.number().int().min(1).max(5).default(3),
    address: z.string().trim().max(300).default(""),
    city: z.string().trim().min(2).max(100),
    state: z.string().trim().max(100).default(""),
    country: z.string().trim().max(100).default("India"),
    postalCode: z.string().trim().max(20).default(""),
    lat: z.coerce.number().min(-90).max(90).nullable().optional(),
    lng: z.coerce.number().min(-180).max(180).nullable().optional(),
    destinationRef: z.string().trim().max(100).default(""),
    contactDetails: z
      .object({
        phone: z.string().trim().max(20).optional(),
        email: z.string().trim().email().optional(),
        website: z.string().trim().url().or(z.literal("")).optional(),
      })
      .optional(),
    images: z.array(imageSchema).default([]),
    amenities: z.array(z.string().trim().max(80)).default([]),
    checkInTime: z.string().trim().max(20).default("14:00"),
    checkOutTime: z.string().trim().max(20).default("11:00"),
    policies: z.string().trim().max(2000).default(""),
    cancellationPolicy: z.string().trim().max(1000).default(""),
    rules: z.array(z.string().trim().max(200)).default([]),
    seo: z
      .object({
        title: z.string().trim().max(160).optional(),
        description: z.string().trim().max(320).optional(),
        keywords: z.array(z.string().trim().max(60)).optional(),
      })
      .optional(),
  }),
};

export const updateHotelSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z
    .object({
      name: z.string().trim().min(2).max(200).optional(),
      slug: z
        .string()
        .trim()
        .min(2)
        .max(200)
        .regex(/^[a-z0-9-]+$/)
        .optional(),
      shortDescription: z.string().trim().max(500).optional(),
      description: z.string().trim().max(5000).optional(),
      category: z.enum(HOTEL_CATEGORIES).optional(),
      starRating: z.coerce.number().int().min(1).max(5).optional(),
      address: z.string().trim().max(300).optional(),
      city: z.string().trim().min(2).max(100).optional(),
      state: z.string().trim().max(100).optional(),
      country: z.string().trim().max(100).optional(),
      postalCode: z.string().trim().max(20).optional(),
      lat: z.coerce.number().min(-90).max(90).nullable().optional(),
      lng: z.coerce.number().min(-180).max(180).nullable().optional(),
      destinationRef: z.string().trim().max(100).optional(),
      contactDetails: z
        .object({
          phone: z.string().trim().max(20).optional(),
          email: z.string().trim().email().optional(),
          website: z.string().trim().url().or(z.literal("")).optional(),
        })
        .optional(),
      images: z.array(imageSchema).optional(),
      amenities: z.array(z.string().trim().max(80)).optional(),
      checkInTime: z.string().trim().max(20).optional(),
      checkOutTime: z.string().trim().max(20).optional(),
      policies: z.string().trim().max(2000).optional(),
      cancellationPolicy: z.string().trim().max(1000).optional(),
      rules: z.array(z.string().trim().max(200)).optional(),
      seo: z
        .object({
          title: z.string().trim().max(160).optional(),
          description: z.string().trim().max(320).optional(),
          keywords: z.array(z.string().trim().max(60)).optional(),
        })
        .optional(),
    })
    .refine((d) => Object.keys(d).length > 0, {
      message: "At least one field must be provided",
    }),
};

export const adminUpdateHotelStatusSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    status: z.enum(HOTEL_STATUSES),
    isActive: z.boolean().optional(),
    remarks: z.string().trim().max(500).default(""),
  }),
};

export const createRoomTypeSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    name: z.string().trim().min(2).max(150),
    description: z.string().trim().max(2000).default(""),
    images: z.array(imageSchema).default([]),
    maxAdults: z.coerce.number().int().min(1).max(20),
    maxChildren: z.coerce.number().int().min(0).max(20).default(0),
    bedType: z.string().trim().max(60).default("Queen"),
    bedCount: z.coerce.number().int().min(1).max(10).default(1),
    roomSizeSqFt: z.coerce.number().min(0).default(0),
    facilities: z.array(z.string().trim().max(80)).default([]),
    mealPlans: z
      .array(
        z.object({
          plan: z.enum(ROOM_MEAL_PLANS),
          pricePerNight: z.coerce.number().min(0),
        })
      )
      .default([]),
    smokingAllowed: z.boolean().default(false),
    basePricePerNight: z.coerce.number().min(0),
    extraAdultCharge: z.coerce.number().min(0).default(0),
    extraChildCharge: z.coerce.number().min(0).default(0),
    extraBedAvailable: z.boolean().default(false),
    extraBedCharge: z.coerce.number().min(0).default(0),
    defaultTotalRooms: z.coerce.number().int().min(0).default(0),
    cancellationPolicy: z.string().trim().max(1000).default(""),
    taxConfig: z
      .object({
        gstEnabled: z.boolean().default(false),
        gstPercentage: z.coerce.number().min(0).max(100).default(0),
      })
      .optional(),
    additionalFeePerNight: z.coerce.number().min(0).default(0),
    isActive: z.boolean().default(true),
  }),
};

export const updateRoomTypeSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z
    .object({
      name: z.string().trim().min(2).max(150).optional(),
      description: z.string().trim().max(2000).optional(),
      images: z.array(imageSchema).optional(),
      maxAdults: z.coerce.number().int().min(1).max(20).optional(),
      maxChildren: z.coerce.number().int().min(0).max(20).optional(),
      bedType: z.string().trim().max(60).optional(),
      bedCount: z.coerce.number().int().min(1).max(10).optional(),
      roomSizeSqFt: z.coerce.number().min(0).optional(),
      facilities: z.array(z.string().trim().max(80)).optional(),
      mealPlans: z
        .array(
          z.object({
            plan: z.enum(ROOM_MEAL_PLANS),
            pricePerNight: z.coerce.number().min(0),
          })
        )
        .optional(),
      smokingAllowed: z.boolean().optional(),
      basePricePerNight: z.coerce.number().min(0).optional(),
      extraAdultCharge: z.coerce.number().min(0).optional(),
      extraChildCharge: z.coerce.number().min(0).optional(),
      extraBedAvailable: z.boolean().optional(),
      extraBedCharge: z.coerce.number().min(0).optional(),
      defaultTotalRooms: z.coerce.number().int().min(0).optional(),
      cancellationPolicy: z.string().trim().max(1000).optional(),
      taxConfig: z
        .object({
          gstEnabled: z.boolean().optional(),
          gstPercentage: z.coerce.number().min(0).max(100).optional(),
        })
        .optional(),
      additionalFeePerNight: z.coerce.number().min(0).optional(),
      isActive: z.boolean().optional(),
    })
    .refine((d) => Object.keys(d).length > 0, {
      message: "At least one field must be provided",
    }),
};

export const upsertInventorySchema = {
  params: z.object({ id: objectIdSchema }),
  body: z
    .object({
      roomTypeId: objectIdSchema,
      startDate: z.coerce.date(),
      endDate: z.coerce.date(),
      totalRooms: z.coerce.number().int().min(0).optional(),
      blockedRooms: z.coerce.number().int().min(0).optional(),
      blockDelta: z.coerce.number().int().optional(),
      priceOverride: z.coerce.number().min(0).nullable().optional(),
      pricingTier: z
        .enum(["BASE", "WEEKEND", "SEASONAL", "HOLIDAY"])
        .optional(),
      minStayNights: z.coerce.number().int().min(1).max(90).optional(),
      maxStayNights: z.coerce.number().int().min(1).max(365).optional(),
      closedToArrival: z.boolean().optional(),
      closedToDeparture: z.boolean().optional(),
      blockReason: z.string().trim().max(300).optional(),
    })
    .refine((d) => d.endDate >= d.startDate, {
      message: "endDate must be on or after startDate",
      path: ["endDate"],
    }),
};

export const createHotelPricingRuleSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    roomTypeId: objectIdSchema.nullable().optional(),
    name: z.string().trim().min(2).max(150),
    pricingTier: z.enum(["WEEKEND", "SEASONAL", "HOLIDAY"]),
    effectiveFrom: z.coerce.date().nullable().optional(),
    effectiveTo: z.coerce.date().nullable().optional(),
    applicableDays: z.array(z.coerce.number().int().min(0).max(6)).optional(),
    nightlyRateOverride: z.coerce.number().min(0),
    isActive: z.boolean().default(true),
  }),
};

export const hotelSearchSchema = {
  body: z
    .object({
      city: z.string().trim().max(100).optional(),
      checkIn: z.coerce.date().optional(),
      checkOut: z.coerce.date().optional(),
      adults: z.coerce.number().int().min(1).max(20).default(2),
      children: z.coerce.number().int().min(0).max(20).default(0),
      rooms: z.coerce.number().int().min(1).max(20).default(1),
      category: z.enum(HOTEL_CATEGORIES).optional(),
      amenities: z.array(z.string().trim()).optional(),
      minPrice: z.coerce.number().min(0).optional(),
      maxPrice: z.coerce.number().min(0).optional(),
      roomTypeName: z.string().trim().max(100).optional(),
      mealPlan: z.enum(ROOM_MEAL_PLANS).optional(),
      sortBy: z
        .enum(["price_asc", "price_desc", "star_desc", "name_asc"])
        .default("price_asc"),
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(50).default(20),
    })
    .refine(
      (d) => !(d.checkIn && d.checkOut) || d.checkOut > d.checkIn,
      {
        message: "checkOut must be strictly after checkIn",
        path: ["checkOut"],
      }
    ),
};

export const hotelCheckAvailabilitySchema = {
  body: z
    .object({
      hotelId: objectIdSchema,
      roomTypeId: objectIdSchema,
      checkIn: z.coerce.date(),
      checkOut: z.coerce.date(),
      rooms: z.coerce.number().int().min(1).max(20).default(1),
      adults: z.coerce.number().int().min(1).max(20).default(2),
      children: z.coerce.number().int().min(0).max(20).default(0),
      extraAdults: z.coerce.number().int().min(0).max(10).default(0),
      extraChildren: z.coerce.number().int().min(0).max(10).default(0),
      extraBeds: z.coerce.number().int().min(0).max(10).default(0),
      mealPlan: z.enum(ROOM_MEAL_PLANS).default("ROOM_ONLY"),
    })
    .strict()
    .refine((d) => d.checkOut > d.checkIn, {
      message: "checkOut must be strictly after checkIn",
      path: ["checkOut"],
    }),
};
