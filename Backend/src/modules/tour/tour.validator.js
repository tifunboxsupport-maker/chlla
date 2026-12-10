import { z } from "zod";
import {
  DEPARTURE_STATUSES,
  DESTINATION_TYPES,
  ENQUIRY_STATUSES,
  TOUR_APPROVAL_STATUSES,
  TOUR_CLASSIFICATIONS,
  TOUR_PUBLICATION_STATUSES,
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

// Destination
export const createDestinationSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(150),
    slug: z
      .string()
      .trim()
      .min(2)
      .max(200)
      .regex(/^[a-z0-9-]+$/)
      .optional(),
    shortDescription: z.string().trim().max(500).default(""),
    description: z.string().trim().max(5000).default(""),
    country: z.string().trim().min(2).max(100),
    state: z.string().trim().max(100).default(""),
    city: z.string().trim().max(100).default(""),
    isInternational: z.boolean().default(false),
    destinationType: z.enum(DESTINATION_TYPES).default("CITY"),
    mainImage: z.string().trim().url().or(z.literal("")).default(""),
    gallery: z
      .array(
        z.object({
          url: z.string().trim().url(),
          caption: z.string().trim().max(150).optional(),
        })
      )
      .default([]),
    popularAttractions: z.array(z.string().trim().max(120)).default([]),
    bestTimeToVisit: z.string().trim().max(200).default(""),
    recommendedDuration: z.string().trim().max(100).default(""),
    weatherInfo: z.string().trim().max(500).default(""),
    localTravelInfo: z.string().trim().max(1000).default(""),
    popularActivities: z.array(z.string().trim().max(120)).default([]),
    travelTips: z.array(z.string().trim().max(300)).default([]),
    seo: z
      .object({
        title: z.string().trim().max(160).optional(),
        description: z.string().trim().max(320).optional(),
        keywords: z.array(z.string().trim().max(60)).optional(),
      })
      .optional(),
    isActive: z.boolean().default(true),
    isFeatured: z.boolean().default(false),
  }),
};

export const updateDestinationSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z
    .object({
      name: z.string().trim().min(2).max(150).optional(),
      slug: z
        .string()
        .trim()
        .min(2)
        .max(200)
        .regex(/^[a-z0-9-]+$/)
        .optional(),
      shortDescription: z.string().trim().max(500).optional(),
      description: z.string().trim().max(5000).optional(),
      country: z.string().trim().min(2).max(100).optional(),
      state: z.string().trim().max(100).optional(),
      city: z.string().trim().max(100).optional(),
      isInternational: z.boolean().optional(),
      destinationType: z.enum(DESTINATION_TYPES).optional(),
      mainImage: z.string().trim().url().or(z.literal("")).optional(),
      popularAttractions: z.array(z.string().trim().max(120)).optional(),
      bestTimeToVisit: z.string().trim().max(200).optional(),
      recommendedDuration: z.string().trim().max(100).optional(),
      weatherInfo: z.string().trim().max(500).optional(),
      localTravelInfo: z.string().trim().max(1000).optional(),
      popularActivities: z.array(z.string().trim().max(120)).optional(),
      travelTips: z.array(z.string().trim().max(300)).optional(),
      isActive: z.boolean().optional(),
      isFeatured: z.boolean().optional(),
    })
    .refine((d) => Object.keys(d).length > 0, {
      message: "At least one field must be provided",
    }),
};

// Tour Category
export const createTourCategorySchema = {
  body: z.object({
    name: z.string().trim().min(2).max(80),
    slug: z
      .string()
      .trim()
      .min(2)
      .max(100)
      .regex(/^[a-z0-9-]+$/)
      .optional(),
    description: z.string().trim().max(500).default(""),
    isActive: z.boolean().default(true),
    displayOrder: z.coerce.number().int().min(0).default(0),
  }),
};

// Tour Package
const linkedHotelSchema = z.object({
  hotelId: objectIdSchema.nullable().optional(),
  roomTypeId: objectIdSchema.nullable().optional(),
  nights: z.coerce.number().int().min(1).default(1),
  isOptionalUpgrade: z.boolean().default(false),
  upgradePrice: z.coerce.number().min(0).default(0),
  externalHotelName: z.string().trim().max(200).default(""),
});

const linkedTransportSchema = z.object({
  vehicleId: objectIdSchema.nullable().optional(),
  vehicleCategoryId: objectIdSchema.nullable().optional(),
  pickupLocation: z.string().trim().max(150).default(""),
  dropLocation: z.string().trim().max(150).default(""),
  serviceDescription: z.string().trim().max(300).default(""),
  isOptionalUpgrade: z.boolean().default(false),
  upgradePrice: z.coerce.number().min(0).default(0),
  externalTransportName: z.string().trim().max(200).default(""),
});

export const createTourSchema = {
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
    destinationIds: z.array(objectIdSchema).min(1),
    classification: z.enum(TOUR_CLASSIFICATIONS).default("DOMESTIC"),
    startingLocation: z.string().trim().min(2).max(150),
    endingLocation: z.string().trim().min(2).max(150),
    durationDays: z.coerce.number().int().min(1).max(90),
    durationNights: z.coerce.number().int().min(0).max(90),
    images: z.array(imageSchema).default([]),
    categoryId: objectIdSchema,
    highlights: z.array(z.string().trim().max(200)).default([]),
    inclusions: z.array(z.string().trim().max(300)).default([]),
    exclusions: z.array(z.string().trim().max(300)).default([]),
    importantInfo: z.array(z.string().trim().max(300)).default([]),
    termsAndConditions: z.string().trim().max(3000).default(""),
    cancellationPolicy: z.string().trim().max(2000).default(""),
    bookingInstructions: z.string().trim().max(2000).default(""),
    linkedHotels: z.array(linkedHotelSchema).default([]),
    linkedTransport: z.array(linkedTransportSchema).default([]),
    seo: z
      .object({
        title: z.string().trim().max(160).optional(),
        description: z.string().trim().max(320).optional(),
        keywords: z.array(z.string().trim().max(60)).optional(),
      })
      .optional(),
    b2bCommissionConfig: z
      .object({
        commissionType: z.enum(["PERCENTAGE", "FLAT"]).default("PERCENTAGE"),
        commissionValue: z.coerce.number().min(0).default(0),
      })
      .optional(),
  }),
};

export const updateTourSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z
    .object({
      name: z.string().trim().min(2).max(200).optional(),
      shortDescription: z.string().trim().max(500).optional(),
      description: z.string().trim().max(5000).optional(),
      destinationIds: z.array(objectIdSchema).min(1).optional(),
      classification: z.enum(TOUR_CLASSIFICATIONS).optional(),
      startingLocation: z.string().trim().min(2).max(150).optional(),
      endingLocation: z.string().trim().min(2).max(150).optional(),
      durationDays: z.coerce.number().int().min(1).max(90).optional(),
      durationNights: z.coerce.number().int().min(0).max(90).optional(),
      images: z.array(imageSchema).optional(),
      categoryId: objectIdSchema.optional(),
      highlights: z.array(z.string().trim().max(200)).optional(),
      inclusions: z.array(z.string().trim().max(300)).optional(),
      exclusions: z.array(z.string().trim().max(300)).optional(),
      linkedHotels: z.array(linkedHotelSchema).optional(),
      linkedTransport: z.array(linkedTransportSchema).optional(),
      b2bCommissionConfig: z
        .object({
          commissionType: z.enum(["PERCENTAGE", "FLAT"]).default("PERCENTAGE"),
          commissionValue: z.coerce.number().min(0).default(0),
        })
        .optional(),
    })
    .refine((d) => Object.keys(d).length > 0, {
      message: "At least one field must be provided",
    }),
};

export const updateItinerarySchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    itinerary: z
      .array(
        z.object({
          dayNumber: z.coerce.number().int().min(1),
          title: z.string().trim().min(2).max(200),
          description: z.string().trim().max(3000).default(""),
          startingLocation: z.string().trim().max(150).default(""),
          endingLocation: z.string().trim().max(150).default(""),
          activities: z.array(z.string().trim().max(200)).default([]),
          sightseeingPlaces: z.array(z.string().trim().max(200)).default([]),
          approximateTimings: z.string().trim().max(200).default(""),
          mealsIncluded: z.array(z.string().trim().max(60)).default([]),
          hotelId: objectIdSchema.nullable().optional(),
          accommodationNote: z.string().trim().max(300).default(""),
          vehicleCategoryId: objectIdSchema.nullable().optional(),
          transportNote: z.string().trim().max(300).default(""),
          images: z.array(z.string().trim().url()).default([]),
          specialInstructions: z.string().trim().max(500).default(""),
        })
      )
      .min(1),
  }),
};

export const createTourPricingSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    currency: z.string().trim().min(3).max(5).toUpperCase().default("INR"),
    pricingTier: z
      .enum(["BASE", "WEEKEND", "SEASONAL", "HOLIDAY", "DATE_SPECIFIC"])
      .default("BASE"),
    effectiveFrom: z.coerce.date().nullable().optional(),
    effectiveTo: z.coerce.date().nullable().optional(),
    applicableDays: z.array(z.coerce.number().int().min(0).max(6)).optional(),
    adultPrice: z.coerce.number().min(0),
    childPrice: z.coerce.number().min(0).default(0),
    infantPrice: z.coerce.number().min(0).default(0),
    singlePersonPrice: z.coerce.number().min(0).nullable().optional(),
    couplePrice: z.coerce.number().min(0).nullable().optional(),
    groupPricePerPerson: z.coerce.number().min(0).nullable().optional(),
    minGroupSizeForDiscount: z.coerce.number().int().min(2).default(6),
    roomSharingOptions: z
      .array(
        z.object({
          option: z.enum(["SINGLE", "TWIN", "TRIPLE", "QUAD"]),
          supplementPerPerson: z.coerce.number().min(0).default(0),
        })
      )
      .default([]),
    optionalActivities: z
      .array(
        z.object({
          code: z.string().trim().min(1).max(40).toUpperCase(),
          name: z.string().trim().min(1).max(100),
          pricePerPerson: z.coerce.number().min(0),
        })
      )
      .default([]),
    additionalFeePerPerson: z.coerce.number().min(0).default(0),
    taxConfig: z
      .object({
        gstEnabled: z.boolean().default(false),
        gstPercentage: z.coerce.number().min(0).max(100).default(0),
      })
      .optional(),
  }),
};

export const createDepartureSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z
    .object({
      departureType: z.enum(["FIXED", "PRIVATE_CUSTOM"]).default("FIXED"),
      departureDate: z.coerce.date(),
      returnDate: z.coerce.date(),
      bookingCutoffDate: z.coerce.date(),
      minGroupSize: z.coerce.number().int().min(1).default(1),
      maxGroupCapacity: z.coerce.number().int().min(1),
      status: z.enum(DEPARTURE_STATUSES).default("OPEN"),
      notes: z.string().trim().max(300).default(""),
    })
    .refine((d) => d.returnDate >= d.departureDate, {
      message: "returnDate must be on or after departureDate",
      path: ["returnDate"],
    })
    .refine((d) => d.bookingCutoffDate <= d.departureDate, {
      message: "bookingCutoffDate must be on or before departureDate",
      path: ["bookingCutoffDate"],
    }),
};

export const adminUpdateTourStatusSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    approvalStatus: z.enum(TOUR_APPROVAL_STATUSES).optional(),
    publicationStatus: z.enum(TOUR_PUBLICATION_STATUSES).optional(),
    isFeatured: z.boolean().optional(),
    remarks: z.string().trim().max(500).default(""),
  }),
};

export const calculateTourPriceSchema = {
  body: z
    .object({
      tourPackageId: objectIdSchema,
      travelDate: z.coerce.date(),
      adults: z.coerce.number().int().min(1).max(50).default(2),
      children: z.coerce.number().int().min(0).max(50).default(0),
      infants: z.coerce.number().int().min(0).max(20).default(0),
      roomSharingOption: z
        .enum(["SINGLE", "TWIN", "TRIPLE", "QUAD"])
        .optional(),
      selectedHotelUpgradeIndex: z.coerce.number().int().min(0).optional(),
      selectedTransportUpgradeIndex: z.coerce.number().int().min(0).optional(),
      selectedActivityCodes: z
        .array(z.string().trim().toUpperCase())
        .default([]),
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
    })
    .strict(),
};

export const tourSearchSchema = {
  body: z.object({
    destinationSlug: z.string().trim().max(200).optional(),
    destinationQuery: z.string().trim().max(150).optional(),
    classification: z.enum(TOUR_CLASSIFICATIONS).optional(),
    categoryId: objectIdSchema.optional(),
    minDays: z.coerce.number().int().min(1).optional(),
    maxDays: z.coerce.number().int().min(1).optional(),
    minBudget: z.coerce.number().min(0).optional(),
    maxBudget: z.coerce.number().min(0).optional(),
    travelDate: z.coerce.date().optional(),
    sortBy: z
      .enum(["price_asc", "price_desc", "duration_asc", "duration_desc"])
      .default("price_asc"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  }),
};

export const createEnquirySchema = {
  body: z.object({
    tourPackageId: objectIdSchema.nullable().optional(),
    name: z.string().trim().min(2).max(120),
    email: z.string().trim().email().toLowerCase(),
    phone: z.string().trim().min(7).max(20),
    preferredDestination: z.string().trim().min(2).max(200),
    travelStartDate: z.coerce.date().nullable().optional(),
    travelEndDate: z.coerce.date().nullable().optional(),
    adults: z.coerce.number().int().min(1).max(50).default(2),
    children: z.coerce.number().int().min(0).max(50).default(0),
    infants: z.coerce.number().int().min(0).max(20).default(0),
    preferredBudget: z.coerce.number().min(0).nullable().optional(),
    hotelPreference: z.string().trim().max(150).default(""),
    transportPreference: z.string().trim().max(150).default(""),
    travelRequirements: z.string().trim().max(1000).default(""),
    message: z.string().trim().max(2000).default(""),
  }),
};

export const adminUpdateEnquirySchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    status: z.enum(ENQUIRY_STATUSES).optional(),
    assignedTo: objectIdSchema.nullable().optional(),
    internalNote: z.string().trim().max(1000).optional(),
    remarks: z.string().trim().max(500).default(""),
  }),
};
