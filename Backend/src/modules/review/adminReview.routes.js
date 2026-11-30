import { Router } from "express";
import { requirePermission } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as reviewController from "./review.controller.js";
import {
  idParamSchema,
  moderateReviewSchema,
  respondReviewSchema,
} from "./review.validator.js";

const adminReviewRouter = Router();

adminReviewRouter.get(
  "/reviews/stats",
  requirePermission("reviews.read"),
  reviewController.getReviewStats
);
adminReviewRouter.get(
  "/reviews",
  requirePermission("reviews.read"),
  reviewController.listAdminReviews
);
adminReviewRouter.get(
  "/reviews/:id",
  requirePermission("reviews.read"),
  validate(idParamSchema),
  reviewController.getAdminReviewById
);
adminReviewRouter.patch(
  "/reviews/:id/moderation",
  requirePermission("reviews.manage"),
  validate(moderateReviewSchema),
  reviewController.moderateReview
);
adminReviewRouter.post(
  "/reviews/:id/respond",
  requirePermission("reviews.manage"),
  validate(respondReviewSchema),
  reviewController.respondToReview
);

export default adminReviewRouter;
