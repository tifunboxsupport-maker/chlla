import { z } from "zod";
import { B2B_BUSINESS_TYPES } from "../../models/index.js";

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid ID");

export const b2bRegisterSchema = {
  body: z.object({
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().email().toLowerCase(),
    phone: z.string().trim().min(7).max(20),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(72),
    businessName: z.string().trim().min(2).max(200),
    businessType: z.enum(B2B_BUSINESS_TYPES).default("TRAVEL_AGENCY"),
    registeredAddress: z.string().trim().max(400).default(""),
    gstNumber: z.string().trim().max(20).optional().default(""),
    panNumber: z.string().trim().max(20).optional().default(""),
    businessDocuments: z
      .array(
        z.object({
          docType: z.string().trim().min(2).max(80),
          fileUrl: z.string().trim().url(),
          fileName: z.string().trim().max(150).optional().default(""),
        })
      )
      .optional()
      .default([]),
  }),
};

export const b2bLoginSchema = {
  body: z.object({
    identifier: z.string().trim().min(3, "Email or phone is required"),
    password: z.string().min(1, "Password is required"),
  }),
};

export const b2bProfileUpdateSchema = {
  body: z.object({
    contactPerson: z.string().trim().min(2).max(120).optional(),
    contactEmail: z.string().trim().email().toLowerCase().optional(),
    contactPhone: z.string().trim().min(7).max(20).optional(),
    registeredAddress: z.string().trim().max(400).optional(),
    gstNumber: z.string().trim().max(20).optional(),
    panNumber: z.string().trim().max(20).optional(),
    bankDetails: z
      .object({
        accountHolderName: z.string().trim().max(120).optional(),
        accountNumber: z.string().trim().max(40).optional(),
        ifscCode: z.string().trim().max(20).optional(),
        bankName: z.string().trim().max(120).optional(),
        branchName: z.string().trim().max(120).optional(),
        upiId: z.string().trim().max(100).optional(),
      })
      .optional(),
  }),
};

export const b2bQuoteSchema = {
  body: z.object({
    productType: z.enum(["VEHICLE_RENTAL", "TOUR_PACKAGE"]),
    vehicleId: objectIdSchema.optional(),
    serviceType: z.string().trim().optional(),
    operatingMode: z.string().trim().optional(),
    startAt: z.string().optional(),
    endAt: z.string().optional(),
    pickupCity: z.string().trim().optional(),
    estimatedDistanceKm: z.coerce.number().min(0).optional(),
    tourPackageId: objectIdSchema.optional(),
    travelDate: z.string().optional(),
    adults: z.coerce.number().int().min(1).optional(),
    children: z.coerce.number().int().min(0).optional(),
    infants: z.coerce.number().int().min(0).optional(),
    customerSellingPrice: z.coerce.number().min(0).optional(),
  }),
};

export const b2bVehicleBookingSchema = {
  body: z.object({
    vehicleId: objectIdSchema,
    serviceType: z.string().trim().min(2),
    operatingMode: z.enum(["WITH_DRIVER", "SELF_DRIVE"]).default("WITH_DRIVER"),
    startAt: z.string().min(4),
    endAt: z.string().min(4),
    pickupLocation: z.object({
      city: z.string().trim().min(2),
      address: z.string().trim().optional().default(""),
    }),
    dropLocation: z
      .object({
        city: z.string().trim().optional().default(""),
        address: z.string().trim().optional().default(""),
      })
      .optional(),
    estimatedDistanceKm: z.coerce.number().min(0).default(100),
    passengerCount: z.coerce.number().int().min(1).max(100).default(2),
    luggageCount: z.coerce.number().int().min(0).max(100).default(1),
    customerDetails: z.object({
      fullName: z.string().trim().min(2).max(120),
      phone: z.string().trim().min(7).max(20),
      email: z.string().trim().email().optional().or(z.literal("")),
    }),
    customerSellingPrice: z.coerce.number().min(0).optional(),
    b2bCustomerId: objectIdSchema.optional().nullable(),
    paymentArrangement: z
      .enum(["FULL_PAYMENT", "ADVANCE_PAYMENT", "BALANCE_PAYMENT", "CREDIT_TERMS"])
      .default("FULL_PAYMENT"),
    companyBookingReference: z.string().trim().max(80).optional().default(""),
    specialRequests: z.string().trim().max(1000).optional().default(""),
  }),
};

export const b2bTourBookingSchema = {
  body: z.object({
    tourPackageId: objectIdSchema,
    tourDepartureId: objectIdSchema.optional().nullable(),
    travelDate: z.string().min(4),
    adults: z.coerce.number().int().min(1).default(2),
    children: z.coerce.number().int().min(0).default(0),
    infants: z.coerce.number().int().min(0).default(0),
    pickupCity: z.string().trim().optional().default(""),
    customerDetails: z.object({
      fullName: z.string().trim().min(2).max(120),
      phone: z.string().trim().min(7).max(20),
      email: z.string().trim().email().optional().or(z.literal("")),
    }),
    customerSellingPrice: z.coerce.number().min(0).optional(),
    b2bCustomerId: objectIdSchema.optional().nullable(),
    paymentArrangement: z
      .enum(["FULL_PAYMENT", "ADVANCE_PAYMENT", "BALANCE_PAYMENT", "CREDIT_TERMS"])
      .default("FULL_PAYMENT"),
    companyBookingReference: z.string().trim().max(80).optional().default(""),
    specialRequests: z.string().trim().max(1000).optional().default(""),
  }),
};

export const b2bPayoutRequestSchema = {
  body: z.object({
    amount: z.coerce.number().min(1).optional(),
    paymentMethod: z.enum(["BANK_TRANSFER", "UPI"]).default("BANK_TRANSFER"),
  }),
};

export const b2bCustomerSchema = {
  body: z.object({
    fullName: z.string().trim().min(2).max(120),
    phone: z.string().trim().min(7).max(20),
    email: z.string().trim().email().optional().or(z.literal("")),
    address: z.string().trim().max(300).optional().default(""),
    notes: z.string().trim().max(1000).optional().default(""),
  }),
};

export const b2bCustomerCollectionSchema = {
  body: z.object({
    amount: z.coerce.number().positive(),
    method: z.string().trim().max(50).default("CASH"),
    reference: z.string().trim().max(100).optional().default(""),
    note: z.string().trim().max(300).optional().default(""),
  }),
};

export const b2bAssistanceSchema = {
  body: z.object({
    message: z.string().trim().min(3).max(1000),
  }),
};
