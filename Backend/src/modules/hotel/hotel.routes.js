import { Router } from "express";
import rateLimit from "express-rate-limit";
import { validate } from "../../middlewares/validate.js";
import * as hotelController from "./hotel.controller.js";
import {
  hotelCheckAvailabilitySchema,
  hotelSearchSchema,
  idParamSchema,
  slugParamSchema,
} from "./hotel.validator.js";

const publicHotelRouter = Router();

const hotelSearchRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    message: "Too many hotel search requests, please slow down.",
  },
});

publicHotelRouter.get("/", hotelController.listPublicHotels);
publicHotelRouter.post(
  "/search",
  hotelSearchRateLimiter,
  validate(hotelSearchSchema),
  hotelController.searchPublicHotels
);
publicHotelRouter.post(
  "/check-availability",
  hotelSearchRateLimiter,
  validate(hotelCheckAvailabilitySchema),
  hotelController.checkHotelAvailability
);
publicHotelRouter.get(
  "/:id/rooms",
  validate(idParamSchema),
  hotelController.getPublicHotelRooms
);
publicHotelRouter.get(
  "/:slug",
  validate(slugParamSchema),
  hotelController.getPublicHotelBySlug
);

export default publicHotelRouter;
