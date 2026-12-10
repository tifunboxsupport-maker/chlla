import { Router } from "express";
import rateLimit from "express-rate-limit";
import { validate } from "../../middlewares/validate.js";
import * as tourController from "./tour.controller.js";
import * as tourOpsController from "./tourOperations.controller.js";
import * as tourCustomizationController from "./tourCustomization.controller.js";
import {
  calculateTourPriceSchema,
  createEnquirySchema,
  idParamSchema,
  slugParamSchema,
  tourSearchSchema,
} from "./tour.validator.js";

const publicTourRouter = Router();

const tourRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    message: "Too many requests, please slow down.",
  },
});

// Destinations & Categories
publicTourRouter.get("/destinations", tourController.listPublicDestinations);
publicTourRouter.get(
  "/destinations/:slug",
  validate(slugParamSchema),
  tourController.getPublicDestinationBySlug
);
publicTourRouter.get("/tour-categories", tourController.listPublicTourCategories);

// Tours
publicTourRouter.get("/tours", tourController.listPublicTours);
publicTourRouter.post(
  "/tours/search",
  tourRateLimiter,
  validate(tourSearchSchema),
  tourController.searchPublicTours
);
publicTourRouter.post(
  "/tours/calculate-price",
  tourRateLimiter,
  validate(calculateTourPriceSchema),
  tourController.calculateTourPrice
);
publicTourRouter.get(
  "/tours/:id/departures",
  validate(idParamSchema),
  tourController.getPublicTourDepartures
);
publicTourRouter.get(
  "/tours/:id/accommodations",
  validate(idParamSchema),
  tourOpsController.getPublicTourAccommodations
);
publicTourRouter.get(
  "/tours/:id/customization",
  validate(idParamSchema),
  tourCustomizationController.getPublicTourCustomization
);
publicTourRouter.get(
  "/tours/:slug",
  validate(slugParamSchema),
  tourController.getPublicTourBySlug
);

// Custom Tour Enquiries
publicTourRouter.post(
  "/tour-enquiries",
  tourRateLimiter,
  validate(createEnquirySchema),
  tourController.createTourEnquiry
);

export default publicTourRouter;
