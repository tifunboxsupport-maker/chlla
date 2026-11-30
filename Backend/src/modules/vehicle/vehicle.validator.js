import { z } from "zod";
import {
  CATEGORY_VEHICLE_TYPES,
  VEHICLE_DOCUMENT_TYPES,
  VEHICLE_FUEL_TYPES,
  VEHICLE_OPERATING_MODES,
  VEHICLE_OPERATIONAL_STATUSES,
  VEHICLE_SERVICE_TYPES,
  VEHICLE_TRANSMISSION_TYPES,
} from "../../models/index.js";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format");

export const idParamSchema = {
  params: z.object({ id: objectIdSchema }),
};

export const vehicleDriverParamSchema = {
  params: z.object({
    id: objectIdSchema,
    driverId: objectIdSchema,
  }),
};

// Categories
export const createCategorySchema = {
  body: z.object({
    name: z.string().trim().min(2).max(80),
    slug: z
      .string()
      .trim()
      .min(2)
      .max(100)
      .regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens")
      .optional(),
    description: z.string().trim().max(500).default(""),
    vehicleType: z.enum(CATEGORY_VEHICLE_TYPES).default("CAR"),
    passengerCapacityRange: z
      .object({
        min: z.coerce.number().int().min(1),
        max: z.coerce.number().int().min(1),
      })
      .optional(),
    luggageCapacity: z.coerce.number().int().min(0).default(2),
    defaultFeatures: z.array(z.string().trim().max(60)).default([]),
    displayImage: z.string().trim().url().or(z.literal("")).default(""),
    isActive: z.boolean().default(true),
    displayOrder: z.coerce.number().int().min(0).default(0),
  }),
};

export const updateCategorySchema = {
  params: z.object({ id: objectIdSchema }),
  body: z
    .object({
      name: z.string().trim().min(2).max(80).optional(),
      slug: z
        .string()
        .trim()
        .min(2)
        .max(100)
        .regex(/^[a-z0-9-]+$/)
        .optional(),
      description: z.string().trim().max(500).optional(),
      vehicleType: z.enum(CATEGORY_VEHICLE_TYPES).optional(),
      passengerCapacityRange: z
        .object({
          min: z.coerce.number().int().min(1),
          max: z.coerce.number().int().min(1),
        })
        .optional(),
      luggageCapacity: z.coerce.number().int().min(0).optional(),
      defaultFeatures: z.array(z.string().trim().max(60)).optional(),
      displayImage: z.string().trim().url().or(z.literal("")).optional(),
      isActive: z.boolean().optional(),
      displayOrder: z.coerce.number().int().min(0).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided",
    }),
};

const vehicleDocumentSchema = z.object({
  docType: z.enum(VEHICLE_DOCUMENT_TYPES),
  fileRef: z.string().trim().min(3).max(500),
  mimeType: z.string().trim().max(100).optional(),
  issueDate: z.coerce.date().nullable().optional(),
  expiryDate: z.coerce.date().nullable().optional(),
});

const complianceSchema = z.object({
  rcNumber: z.string().trim().max(40).optional(),
  insuranceNumber: z.string().trim().max(60).optional(),
  insuranceExpiry: z.coerce.date().nullable().optional(),
  permitNumber: z.string().trim().max(60).optional(),
  permitExpiry: z.coerce.date().nullable().optional(),
  fitnessNumber: z.string().trim().max(60).optional(),
  fitnessExpiry: z.coerce.date().nullable().optional(),
  pollutionNumber: z.string().trim().max(60).optional(),
  pollutionExpiry: z.coerce.date().nullable().optional(),
});

const vehicleImageSchema = z.object({
  url: z.string().trim().url(),
  caption: z.string().trim().max(150).optional(),
  isPrimary: z.boolean().optional(),
});

export const createVehicleSchema = {
  body: z.object({
    categoryId: objectIdSchema,
    vehicleName: z.string().trim().min(2).max(150),
    brand: z.string().trim().min(1).max(80),
    model: z.string().trim().min(1).max(80),
    manufacturingYear: z.coerce.number().int().min(1980).max(2100),
    registrationNumber: z.string().trim().min(4).max(30).toUpperCase(),
    vehicleType: z.enum(CATEGORY_VEHICLE_TYPES).optional(),
    transmissionType: z.enum(VEHICLE_TRANSMISSION_TYPES),
    fuelType: z.enum(VEHICLE_FUEL_TYPES),
    seatingCapacity: z.coerce.number().int().min(1).max(100),
    luggageCapacity: z.coerce.number().int().min(0).default(2),
    acAvailable: z.boolean().default(true),
    description: z.string().trim().max(2000).default(""),
    images: z.array(vehicleImageSchema).default([]),
    features: z.array(z.string().trim().max(60)).default([]),
    operatingMode: z.enum(VEHICLE_OPERATING_MODES),
    serviceTypes: z.array(z.enum(VEHICLE_SERVICE_TYPES)).min(1),
    city: z.string().trim().min(2).max(100),
    operatingLocations: z.array(z.string().trim().max(120)).default([]),
    compliance: complianceSchema.optional(),
    documents: z.array(vehicleDocumentSchema).default([]),
    b2bCommissionConfig: z
      .object({
        commissionType: z.enum(["PERCENTAGE", "FLAT"]).default("PERCENTAGE"),
        commissionValue: z.coerce.number().min(0).default(0),
      })
      .optional(),
  }),
};

export const updateVehicleSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z
    .object({
      categoryId: objectIdSchema.optional(),
      vehicleName: z.string().trim().min(2).max(150).optional(),
      brand: z.string().trim().min(1).max(80).optional(),
      model: z.string().trim().min(1).max(80).optional(),
      manufacturingYear: z.coerce.number().int().min(1980).max(2100).optional(),
      registrationNumber: z.string().trim().min(4).max(30).toUpperCase().optional(),
      vehicleType: z.enum(CATEGORY_VEHICLE_TYPES).optional(),
      transmissionType: z.enum(VEHICLE_TRANSMISSION_TYPES).optional(),
      fuelType: z.enum(VEHICLE_FUEL_TYPES).optional(),
      seatingCapacity: z.coerce.number().int().min(1).max(100).optional(),
      luggageCapacity: z.coerce.number().int().min(0).optional(),
      acAvailable: z.boolean().optional(),
      description: z.string().trim().max(2000).optional(),
      images: z.array(vehicleImageSchema).optional(),
      features: z.array(z.string().trim().max(60)).optional(),
      operatingMode: z.enum(VEHICLE_OPERATING_MODES).optional(),
      serviceTypes: z.array(z.enum(VEHICLE_SERVICE_TYPES)).min(1).optional(),
      city: z.string().trim().min(2).max(100).optional(),
      operatingLocations: z.array(z.string().trim().max(120)).optional(),
      compliance: complianceSchema.optional(),
      documents: z.array(vehicleDocumentSchema).optional(),
      b2bCommissionConfig: z
        .object({
          commissionType: z.enum(["PERCENTAGE", "FLAT"]).default("PERCENTAGE"),
          commissionValue: z.coerce.number().min(0).default(0),
        })
        .optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided",
    }),
};

export const updateVehicleStatusSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    operationalStatus: z.enum(VEHICLE_OPERATIONAL_STATUSES),
  }),
};

export const verifyVehicleSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    verificationStatus: z.enum(["UNDER_REVIEW", "VERIFIED", "REJECTED"]),
    remarks: z.string().trim().max(500).default(""),
    activateImmediately: z.boolean().default(true),
  }),
};

export const assignDriverSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    driverId: objectIdSchema,
    notes: z.string().trim().max(300).default(""),
  }),
};

export const listVehiclesQuerySchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().max(100).optional(),
    city: z.string().trim().max(100).optional(),
    categoryId: objectIdSchema.optional(),
    categorySlug: z.string().trim().max(100).optional(),
    seatingCapacity: z.coerce.number().int().min(1).optional(),
    fuelType: z.enum(VEHICLE_FUEL_TYPES).optional(),
    transmissionType: z.enum(VEHICLE_TRANSMISSION_TYPES).optional(),
    operatingMode: z.enum(VEHICLE_OPERATING_MODES).optional(),
    serviceType: z.enum(VEHICLE_SERVICE_TYPES).optional(),
    features: z.string().trim().max(300).optional(),
    verificationStatus: z
      .enum(["PENDING", "UNDER_REVIEW", "VERIFIED", "REJECTED"])
      .optional(),
    operationalStatus: z.enum(VEHICLE_OPERATIONAL_STATUSES).optional(),
    supplierId: objectIdSchema.optional(),
    sortBy: z
      .enum(["createdAt", "seatingCapacity", "manufacturingYear", "vehicleName"])
      .default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
  }),
};
