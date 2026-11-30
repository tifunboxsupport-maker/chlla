import { z } from "zod";
import {
  B2B_BUSINESS_TYPES,
  B2B_VERIFICATION_STATUSES,
  DRIVER_AVAILABILITY_STATUSES,
  DRIVER_VERIFICATION_STATUSES,
  SUPPLIER_TYPES,
  SUPPLIER_VERIFICATION_STATUSES,
} from "../../models/index.js";

const paginationBase = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
};

export const listCustomersQuerySchema = {
  query: z.object({
    ...paginationBase,
    city: z.string().trim().max(100).optional(),
  }),
};

export const adminUpdateCustomerSchema = {
  body: z.object({
    city: z.string().trim().max(100).optional(),
    state: z.string().trim().max(100).optional(),
    country: z.string().trim().max(100).optional(),
    address: z.string().trim().max(300).optional(),
    postalCode: z.string().trim().max(20).optional(),
    gstDetails: z
      .object({
        gstNumber: z.string().trim().max(20).optional(),
        companyName: z.string().trim().max(200).optional(),
      })
      .optional(),
  }),
};

export const listSuppliersQuerySchema = {
  query: z.object({
    ...paginationBase,
    supplierType: z.enum(SUPPLIER_TYPES).optional(),
    verificationStatus: z.enum(SUPPLIER_VERIFICATION_STATUSES).optional(),
    accountStatus: z.enum(["active", "inactive", "suspended"]).optional(),
  }),
};

export const adminUpdateSupplierSchema = {
  body: z.object({
    businessName: z.string().trim().min(2).max(200).optional(),
    brandName: z.string().trim().max(200).optional(),
    supplierType: z.enum(SUPPLIER_TYPES).optional(),
    adminNotes: z.string().trim().max(1000).optional(),
    accountStatus: z.enum(["active", "inactive", "suspended"]).optional(),
  }),
};

export const verifySupplierSchema = {
  body: z.object({
    verificationStatus: z.enum([
      "UNDER_REVIEW",
      "APPROVED",
      "REJECTED",
      "SUSPENDED",
    ]),
    remarks: z.string().trim().max(500).default(""),
  }),
};

export const listDriversQuerySchema = {
  query: z.object({
    ...paginationBase,
    verificationStatus: z.enum(DRIVER_VERIFICATION_STATUSES).optional(),
    availabilityStatus: z.enum(DRIVER_AVAILABILITY_STATUSES).optional(),
    supplierId: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/)
      .optional(),
  }),
};

export const adminUpdateDriverSchema = {
  body: z.object({
    supplierId: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/)
      .nullable()
      .optional(),
    availabilityStatus: z.enum(DRIVER_AVAILABILITY_STATUSES).optional(),
    adminRemarks: z.string().trim().max(1000).optional(),
  }),
};

export const verifyDriverSchema = {
  body: z.object({
    verificationStatus: z.enum(["VERIFIED", "REJECTED", "SUSPENDED"]),
    remarks: z.string().trim().max(500).default(""),
  }),
};

export const listB2BQuerySchema = {
  query: z.object({
    ...paginationBase,
    businessType: z.enum(B2B_BUSINESS_TYPES).optional(),
    verificationStatus: z.enum(B2B_VERIFICATION_STATUSES).optional(),
    accountStatus: z.enum(["active", "inactive", "suspended"]).optional(),
  }),
};

export const adminUpdateB2BSchema = {
  body: z.object({
    accountManagerId: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/)
      .nullable()
      .optional(),
    negotiatedPricingEligible: z.boolean().optional(),
    creditFacilityEligible: z.boolean().optional(),
    creditLimit: z.coerce.number().min(0).optional(),
    paymentTerms: z.enum(["PREPAID", "NET_7", "NET_15", "NET_30"]).optional(),
    commissionConfig: z
      .object({
        commissionType: z.enum(["PERCENTAGE", "FLAT"]),
        commissionValue: z.coerce.number().min(0),
      })
      .optional(),
    accountStatus: z.enum(["active", "inactive", "suspended"]).optional(),
    adminNotes: z.string().trim().max(1000).optional(),
  }),
};

export const verifyB2BSchema = {
  body: z.object({
    verificationStatus: z.enum([
      "UNDER_REVIEW",
      "APPROVED",
      "REJECTED",
      "SUSPENDED",
    ]),
    remarks: z.string().trim().max(500).default(""),
  }),
};
