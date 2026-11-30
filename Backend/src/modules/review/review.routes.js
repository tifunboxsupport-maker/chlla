import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authenticate, authorizeUserTypes } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as reviewController from "./review.controller.js";
import {
  createReviewSchema,
  idParamSchema,
  updateReviewSchema,
} from "./review.validator.js";

const reviewRouter = Router();

const reviewLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    message: "Too many review submissions, please try again later.",
  },
});

// Public approved reviews
reviewRouter.get(
  "/vehicles/:id/reviews",
  validate(idParamSchema),
  reviewController.getVehicleReviews
);
reviewRouter.get(
  "/tours/:id/reviews",
  validate(idParamSchema),
  reviewController.getTourReviews
);

// Customer reviews
reviewRouter.get(
  "/reviews/eligible-bookings",
  authenticate,
  authorizeUserTypes("CUSTOMER"),
  reviewController.getEligibleBookings
);
reviewRouter.get(
  "/reviews/my-reviews",
  authenticate,
  authorizeUserTypes("CUSTOMER"),
  reviewController.listMyReviews
);
reviewRouter.post(
  "/reviews",
  authenticate,
  authorizeUserTypes("CUSTOMER"),
  reviewLimiter,
  validate(createReviewSchema),
  reviewController.createReview
);
reviewRouter.patch(
  "/reviews/:id",
  authenticate,
  authorizeUserTypes("CUSTOMER"),
  validate(updateReviewSchema),
  reviewController.updateMyReview
);

export default reviewRouter;
