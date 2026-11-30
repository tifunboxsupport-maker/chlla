import { Router } from "express";
import { validate } from "../../middlewares/validate.js";
import * as pricingController from "./pricing.controller.js";
import { estimatePricingSchema } from "./pricing.validator.js";

const publicPricingRouter = Router();

publicPricingRouter.post(
  "/estimate",
  validate(estimatePricingSchema),
  pricingController.estimatePricing
);

export default publicPricingRouter;
