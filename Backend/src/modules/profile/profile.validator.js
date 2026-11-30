import { z } from "zod";
import {
  B2B_BUSINESS_TYPES,
  DRIVER_AVAILABILITY_STATUSES,
  SUPPLIER_TYPES,
} from "../../models/index.js";

const documentItemSchema = z.object({
  docType: z.string().trim().min(2).max(60),
  fileUrl: z.string().trim().url("Document fileUrl must be a valid URL"),
  fileName: z.string().trim().max(200).optional(),
});

export const updateCustomerProfileSchema = {
  body: z.object({
    fullName: z.string().trim().min(2).max(120).optional(),
    profilePhoto: z.string().trim().url().or(z.literal("")).optional(),
    dateOfBirth: z.coerce.date().nullable().optional(),
    gender: z
      .enum(["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"])
      .optional(),
    address: z.string().trim().max(300).optional(),
    city: z.string().trim().max(100).optional(),
    state: z.string().trim().max(100).optional(),
    country: z.string().trim().max(100).optional(),
    postalCode: z.string().trim().max(20).optional(),
    emergencyContact: z
      .object({
        name: z.string().trim().max(120).optional(),
        phone: z.string().trim().max(20).optional(),
        relationship: z.string().trim().max(60).optional(),
      })
      .optional(),
    savedPickupLocations: z
      .array(
        z.object({
          label: z.string().trim().min(1).max(60),
          address: z.string().trim().min(1).max(300),
          city: z.string().trim().max(100).optional(),
          lat: z.number().optional(),
          lng: z.number().optional(),
        })
      )
      .optional(),
    savedAddresses: z
      .array(
        z.object({
          label: z.string().trim().max(60).optional(),
          addressLine: z.string().trim().min(1).max(300),
          city: z.string().trim().max(100).optional(),
          state: z.string().trim().max(100).optional(),
          country: z.string().trim().max(100).optional(),
          postalCode: z.string().trim().max(20).optional(),
          isDefault: z.boolean().optional(),
        })
      )
      .optional(),
    gstDetails: z
      .object({
        gstNumber: z.string().trim().max(20).optional(),
        companyName: z.string().trim().max(200).optional(),
      })
      .optional(),
    preferences: z
      .object({
        preferredLanguage: z.string().trim().max(10).optional(),
        preferredCurrency: z.string().trim().max(10).optional(),
        marketingOptIn: z.boolean().optional(),
      })
      .optional(),
  }),
};

export const updateSupplierProfileSchema = {
  body: z.object({
    businessName: z.string().trim().min(2).max(200).optional(),
    brandName: z.string().trim().max(200).optional(),
    supplierType: z.enum(SUPPLIER_TYPES).optional(),
    contactPerson: z.string().trim().min(2).max(120).optional(),
    contactEmail: z.string().trim().email().toLowerCase().optional(),
    contactPhone: z.string().trim().min(7).max(20).optional(),
    businessAddress: z.string().trim().max(300).optional(),
    city: z.string().trim().max(100).optional(),
    state: z.string().trim().max(100).optional(),
    country: z.string().trim().max(100).optional(),
    gstNumber: z.string().trim().max(20).optional(),
    panNumber: z.string().trim().max(20).optional(),
    businessRegistration: z
      .object({
        registrationNumber: z.string().trim().max(100).optional(),
        registrationType: z.string().trim().max(100).optional(),
      })
      .optional(),
    bankDetails: z
      .object({
        accountHolderName: z.string().trim().max(120).optional(),
        accountNumber: z.string().trim().max(40).optional(),
        ifscOrSwift: z.string().trim().max(20).optional(),
        bankName: z.string().trim().max(120).optional(),
        branchName: z.string().trim().max(120).optional(),
        upiId: z.string().trim().max(100).optional(),
      })
      .optional(),
    businessDescription: z.string().trim().max(2000).optional(),
    documents: z.array(documentItemSchema).optional(),
  }),
};

export const updateDriverProfileSchema = {
  body: z.object({
    fullName: z.string().trim().min(2).max(120).optional(),
    profilePhoto: z.string().trim().url().or(z.literal("")).optional(),
    dateOfBirth: z.coerce.date().nullable().optional(),
    address: z.string().trim().max(300).optional(),
    licenceNumber: z.string().trim().min(4).max(40).optional(),
    licenceIssuingState: z.string().trim().max(100).optional(),
    licenceExpiryDate: z.coerce.date().optional(),
    licenceDocument: z
      .object({
        fileUrl: z.string().trim().url(),
        fileName: z.string().trim().max(200).optional(),
      })
      .optional(),
    identityDocuments: z.array(documentItemSchema).optional(),
    experienceYears: z.coerce.number().min(0).max(70).optional(),
    languagesSpoken: z.array(z.string().trim().max(40)).optional(),
    emergencyContact: z
      .object({
        name: z.string().trim().max(120).optional(),
        phone: z.string().trim().max(20).optional(),
        relationship: z.string().trim().max(60).optional(),
      })
      .optional(),
    availabilityStatus: z.enum(DRIVER_AVAILABILITY_STATUSES).optional(),
  }),
};

export const updateB2BProfileSchema = {
  body: z.object({
    businessName: z.string().trim().min(2).max(200).optional(),
    businessType: z.enum(B2B_BUSINESS_TYPES).optional(),
    contactPerson: z.string().trim().min(2).max(120).optional(),
    contactEmail: z.string().trim().email().toLowerCase().optional(),
    contactPhone: z.string().trim().min(7).max(20).optional(),
    registeredAddress: z.string().trim().max(300).optional(),
    gstNumber: z.string().trim().max(20).optional(),
    panNumber: z.string().trim().max(20).optional(),
    businessDocuments: z.array(documentItemSchema).optional(),
  }),
};
