import { Router } from "express";
import rateLimit from "express-rate-limit";
import { validate } from "../../middlewares/validate.js";
import * as availabilityController from "./availability.controller.js";
import {
  checkAvailabilitySchema,
  getVehicleAvailabilityQuerySchema,
  searchVehiclesQuerySchema,
} from "./availability.validator.js";

const publicAvailabilityRouter = Router();

const searchRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    message: "Too many search requests, please slow down.",
  },
});

publicAvailabilityRouter.get(
  "/vehicles/search",
  searchRateLimiter,
  validate(searchVehiclesQuerySchema),
  availabilityController.searchVehicles
);

publicAvailabilityRouter.post(
  "/vehicles/check-availability",
  searchRateLimiter,
  validate(checkAvailabilitySchema),
  availabilityController.checkAvailability
);

publicAvailabilityRouter.get(
  "/vehicles/:id/availability",
  validate(getVehicleAvailabilityQuerySchema),
  availabilityController.getVehicleAvailability
);

export default publicAvailabilityRouter;
