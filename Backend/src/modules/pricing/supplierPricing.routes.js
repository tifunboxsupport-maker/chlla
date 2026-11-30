import { Router } from "express";
import {
  authenticate,
  authorizeUserTypes,
} from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as pricingController from "./pricing.controller.js";
import {
  createPricingSchema,
  idParamSchema,
  listPricingQuerySchema,
  updatePricingSchema,
} from "./pricing.validator.js";

const supplierPricingRouter = Router();

supplierPricingRouter.use(authenticate, authorizeUserTypes("SUPPLIER"));

supplierPricingRouter.get(
  "/",
  validate(listPricingQuerySchema),
  pricingController.listSupplierPricing
);
supplierPricingRouter.post(
  "/",
  validate(createPricingSchema),
  pricingController.createSupplierPricing
);
supplierPricingRouter.get(
  "/:id",
  validate(idParamSchema),
  pricingController.getSupplierPricingById
);
supplierPricingRouter.patch(
  "/:id",
  validate(updatePricingSchema),
  pricingController.updateSupplierPricing
);
supplierPricingRouter.post(
  "/:id/submit",
  validate(idParamSchema),
  pricingController.submitSupplierPricing
);

export default supplierPricingRouter;
