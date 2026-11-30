import { Router } from "express";
import { requirePermission } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as pricingController from "./pricing.controller.js";
import {
  createPricingSchema,
  idParamSchema,
  listPricingQuerySchema,
  updatePricingSchema,
  updatePricingStatusSchema,
} from "./pricing.validator.js";

const adminPricingRouter = Router();

adminPricingRouter.get(
  "/vehicle-pricing",
  requirePermission("pricing.read"),
  validate(listPricingQuerySchema),
  pricingController.listAdminPricing
);
adminPricingRouter.post(
  "/vehicle-pricing",
  requirePermission("pricing.manage"),
  validate(createPricingSchema),
  pricingController.createAdminPricing
);
adminPricingRouter.get(
  "/vehicle-pricing/:id",
  requirePermission("pricing.read"),
  validate(idParamSchema),
  pricingController.getAdminPricingById
);
adminPricingRouter.patch(
  "/vehicle-pricing/:id",
  requirePermission("pricing.manage"),
  validate(updatePricingSchema),
  pricingController.updateAdminPricing
);
adminPricingRouter.patch(
  "/vehicle-pricing/:id/status",
  requirePermission("pricing.manage"),
  validate(updatePricingStatusSchema),
  pricingController.updateAdminPricingStatus
);
adminPricingRouter.delete(
  "/vehicle-pricing/:id",
  requirePermission("pricing.manage"),
  validate(idParamSchema),
  pricingController.deleteAdminPricing
);

export default adminPricingRouter;
