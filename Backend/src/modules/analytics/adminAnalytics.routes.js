import { Router } from "express";
import { requirePermission } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as analyticsController from "./analytics.controller.js";
import {
  analyticsFilterSchema,
  exportReportSchema,
} from "./analytics.validator.js";

const adminAnalyticsRouter = Router();

adminAnalyticsRouter.get(
  "/analytics/overview",
  requirePermission("reports.read"),
  validate(analyticsFilterSchema),
  analyticsController.getOverview
);

adminAnalyticsRouter.get(
  "/analytics/revenue",
  requirePermission("reports.read", "payments.read"),
  validate(analyticsFilterSchema),
  analyticsController.getRevenue
);

adminAnalyticsRouter.get(
  "/analytics/bookings",
  requirePermission("reports.read"),
  validate(analyticsFilterSchema),
  analyticsController.getBookingsReport
);

adminAnalyticsRouter.get(
  "/analytics/vehicles",
  requirePermission("reports.read"),
  validate(analyticsFilterSchema),
  analyticsController.getVehicles
);

adminAnalyticsRouter.get(
  "/analytics/tours",
  requirePermission("reports.read"),
  validate(analyticsFilterSchema),
  analyticsController.getTours
);

adminAnalyticsRouter.get(
  "/analytics/customers",
  requirePermission("reports.read", "customers.read"),
  validate(analyticsFilterSchema),
  analyticsController.getCustomers
);

adminAnalyticsRouter.get(
  "/analytics/enquiries",
  requirePermission("reports.read"),
  validate(analyticsFilterSchema),
  analyticsController.getCustomers
);

adminAnalyticsRouter.get(
  "/analytics/marketing",
  requirePermission("reports.read"),
  validate(analyticsFilterSchema),
  analyticsController.getMarketing
);

adminAnalyticsRouter.get(
  "/analytics/reviews",
  requirePermission("reports.read"),
  validate(analyticsFilterSchema),
  analyticsController.getReviews
);

adminAnalyticsRouter.get(
  "/reports/bookings",
  requirePermission("reports.read"),
  validate(analyticsFilterSchema),
  analyticsController.getBookingsReport
);

adminAnalyticsRouter.get(
  "/reports/payments",
  requirePermission("reports.read", "payments.read"),
  validate(analyticsFilterSchema),
  analyticsController.getPaymentsReport
);

adminAnalyticsRouter.get(
  "/reports/refunds",
  requirePermission("reports.read", "payments.read"),
  validate(analyticsFilterSchema),
  analyticsController.getRefundsReport
);

adminAnalyticsRouter.get(
  "/reports/export",
  requirePermission("reports.read"),
  validate(exportReportSchema),
  analyticsController.exportReport
);

export default adminAnalyticsRouter;
