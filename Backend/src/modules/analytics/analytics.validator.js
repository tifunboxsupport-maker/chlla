import { z } from "zod";

export const DATE_PRESETS = [
  "TODAY",
  "YESTERDAY",
  "LAST_7_DAYS",
  "LAST_30_DAYS",
  "THIS_MONTH",
  "PREVIOUS_MONTH",
  "THIS_YEAR",
  "CUSTOM",
  "ALL",
];

export const EXPORT_REPORT_TYPES = [
  "bookings",
  "revenue",
  "payments",
  "refunds",
  "vehicles",
  "tours",
  "customers",
  "enquiries",
];

export const EXPORT_FORMATS = ["csv", "xlsx", "pdf"];

const baseFilterShape = {
  preset: z.enum(DATE_PRESETS).optional().default("LAST_30_DAYS"),
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional(),
  vehicleId: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
  categoryId: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
  bookingCategory: z.enum(["VEHICLE_RENTAL", "TOUR_PACKAGE"]).optional(),
  bookingStatus: z.string().trim().optional(),
  paymentStatus: z.string().trim().optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
};

export const analyticsFilterSchema = {
  query: z.object(baseFilterShape),
};

export const exportReportSchema = {
  query: z.object({
    ...baseFilterShape,
    reportType: z.enum(EXPORT_REPORT_TYPES),
    format: z.enum(EXPORT_FORMATS).default("csv"),
  }),
};
