import { z } from "zod";
import {
  PRICING_APPROVAL_STATUSES,
  PRICING_OPERATING_MODES,
  PRICING_TIERS,
  VEHICLE_SERVICE_TYPES,
} from "../../models/index.js";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format");

export const idParamSchema = {
  params: z.object({ id: objectIdSchema }),
};

const localPackageSchema = z.object({
  name: z.string().trim().min(1).max(100),
  hours: z.coerce.number().int().min(1).max(168),
  includedKm: z.coerce.number().min(0),
  packageFare: z.coerce.number().min(0),
});

const extraCatalogItemSchema = z.object({
  code: z.string().trim().min(1).max(40).toUpperCase(),
  name: z.string().trim().min(1).max(100),
  chargeType: z.enum(["FLAT", "PER_DAY", "PER_HOUR"]).default("FLAT"),
  amount: z.coerce.number().min(0),
});

const pricingBodyBase = {
  name: z.string().trim().max(150).optional(),
  vehicleId: objectIdSchema.nullable().optional(),
  categoryId: objectIdSchema.nullable().optional(),
  supplierId: objectIdSchema.nullable().optional(),
  city: z.string().trim().max(100).default(""),
  serviceType: z.enum(VEHICLE_SERVICE_TYPES),
  operatingMode: z.enum(PRICING_OPERATING_MODES),
  currency: z.string().trim().min(3).max(5).toUpperCase().default("INR"),
  pricingTier: z.enum(PRICING_TIERS).default("BASE"),
  priority: z.coerce.number().int().default(0),
  effectiveFrom: z.coerce.date().nullable().optional(),
  effectiveTo: z.coerce.date().nullable().optional(),
  applicableDays: z.array(z.coerce.number().int().min(0).max(6)).optional(),

  baseFare: z.coerce.number().min(0).default(0),
  perKmRate: z.coerce.number().min(0).default(0),
  minimumDistanceKm: z.coerce.number().min(0).default(0),
  minimumDailyKm: z.coerce.number().min(0).default(0),
  minimumFare: z.coerce.number().min(0).default(0),
  includedKm: z.coerce.number().min(0).default(0),
  extraKmCharge: z.coerce.number().min(0).default(0),
  perHourRate: z.coerce.number().min(0).default(0),
  minimumRentalHours: z.coerce.number().min(0).default(0),
  perDayRate: z.coerce.number().min(0).default(0),
  extraHourCharge: z.coerce.number().min(0).default(0),
  localPackages: z.array(localPackageSchema).default([]),

  driverAllowancePerDay: z.coerce.number().min(0).default(0),
  nightAllowance: z.coerce.number().min(0).default(0),
  waitingChargePerHour: z.coerce.number().min(0).default(0),
  outstationAllowancePerDay: z.coerce.number().min(0).default(0),
  securityDeposit: z.coerce.number().min(0).default(0),
  additionalDriverCharge: z.coerce.number().min(0).default(0),
  lateReturnChargePerHour: z.coerce.number().min(0).default(0),
  extrasCatalog: z.array(extraCatalogItemSchema).default([]),

  policies: z
    .object({
      fuelPolicy: z.enum(["INCLUDED", "EXCLUDED", "FULL_TO_FULL"]).optional(),
      tollPolicy: z.enum(["INCLUDED", "EXCLUDED", "ACTUALS"]).optional(),
      parkingPolicy: z.enum(["INCLUDED", "EXCLUDED", "ACTUALS"]).optional(),
      stateTaxPolicy: z.enum(["INCLUDED", "EXCLUDED", "ACTUALS"]).optional(),
    })
    .optional(),

  taxConfig: z
    .object({
      gstEnabled: z.boolean().default(false),
      gstPercentage: z.coerce.number().min(0).max(100).default(0),
      taxInclusive: z.boolean().default(false),
    })
    .optional(),

  discountConfig: z
    .object({
      discountType: z.enum(["NONE", "PERCENTAGE", "FLAT"]).default("NONE"),
      discountValue: z.coerce.number().min(0).default(0),
    })
    .optional(),
};

export const createPricingSchema = {
  body: z
    .object(pricingBodyBase)
    .refine((d) => Boolean(d.vehicleId || d.categoryId), {
      message: "Either vehicleId or categoryId must be specified",
      path: ["vehicleId"],
    }),
};

export const updatePricingSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z
    .object({
      ...Object.fromEntries(
        Object.entries(pricingBodyBase).map(([k, v]) => [k, v.optional()])
      ),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided",
    }),
};

export const updatePricingStatusSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z
    .object({
      isActive: z.boolean().optional(),
      approvalStatus: z.enum(PRICING_APPROVAL_STATUSES).optional(),
      remarks: z.string().trim().max(300).optional(),
    })
    .refine(
      (data) => data.isActive !== undefined || data.approvalStatus !== undefined,
      { message: "Provide isActive or approvalStatus" }
    ),
};

export const listPricingQuerySchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    vehicleId: objectIdSchema.optional(),
    categoryId: objectIdSchema.optional(),
    supplierId: objectIdSchema.optional(),
    city: z.string().trim().max(100).optional(),
    serviceType: z.enum(VEHICLE_SERVICE_TYPES).optional(),
    operatingMode: z.enum(PRICING_OPERATING_MODES).optional(),
    pricingTier: z.enum(PRICING_TIERS).optional(),
    approvalStatus: z.enum(PRICING_APPROVAL_STATUSES).optional(),
    isActive: z
      .enum(["true", "false"])
      .transform((v) => v === "true")
      .optional(),
  }),
};

export const estimatePricingSchema = {
  body: z
    .object({
      vehicleId: objectIdSchema,
      serviceType: z.enum(VEHICLE_SERVICE_TYPES),
      operatingMode: z.enum(PRICING_OPERATING_MODES),
      pickupLocation: z.string().trim().max(200).optional(),
      dropLocation: z.string().trim().max(200).optional(),
      city: z.string().trim().max(100).optional(),
      estimatedDistanceKm: z.coerce.number().min(0).default(0),
      startDateTime: z.coerce.date(),
      endDateTime: z.coerce.date().optional(),
      numberOfDays: z.coerce.number().int().min(1).max(365).optional(),
      rentalHours: z.coerce.number().min(0).max(8760).optional(),
      waitingHours: z.coerce.number().min(0).max(100).default(0),
      nightCount: z.coerce.number().int().min(0).max(365).default(0),
      packageName: z.string().trim().max(100).optional(),
      additionalDrivers: z.coerce.number().int().min(0).max(5).default(0),
      selectedExtras: z.array(z.string().trim().toUpperCase()).default([]),
    })
    .strict(),
};
