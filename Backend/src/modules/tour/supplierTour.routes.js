import { Router } from "express";
import {
  authenticate,
  authorizeUserTypes,
} from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as tourController from "./tour.controller.js";
import {
  createDepartureSchema,
  createTourPricingSchema,
  createTourSchema,
  idParamSchema,
  updateItinerarySchema,
  updateTourSchema,
} from "./tour.validator.js";

const supplierTourRouter = Router();

supplierTourRouter.use(authenticate, authorizeUserTypes("SUPPLIER"));

supplierTourRouter.post(
  "/tours",
  validate(createTourSchema),
  tourController.createSupplierTour
);
supplierTourRouter.get("/tours", tourController.listSupplierTours);
supplierTourRouter.patch(
  "/tours/:id",
  validate(updateTourSchema),
  tourController.updateSupplierTour
);
supplierTourRouter.post(
  "/tours/:id/submit",
  validate(idParamSchema),
  tourController.submitSupplierTour
);
supplierTourRouter.put(
  "/tours/:id/itinerary",
  validate(updateItinerarySchema),
  tourController.upsertSupplierItinerary
);
supplierTourRouter.post(
  "/tours/:id/pricing",
  validate(createTourPricingSchema),
  tourController.createSupplierTourPricing
);
supplierTourRouter.post(
  "/tours/:id/departures",
  validate(createDepartureSchema),
  tourController.createSupplierDeparture
);

export default supplierTourRouter;
