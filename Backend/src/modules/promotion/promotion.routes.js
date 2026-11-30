import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as promotionController from "./promotion.controller.js";
import { validateCouponSchema } from "./promotion.validator.js";

const promotionRouter = Router();

const couponValidateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    message: "Too many coupon validation attempts, please try again later.",
  },
});

promotionRouter.get("/promotions", promotionController.listPublicPromotions);
promotionRouter.get(
  "/promotions/eligible",
  authenticate,
  promotionController.listEligiblePromotions
);
promotionRouter.post(
  "/coupons/validate",
  authenticate,
  couponValidateLimiter,
  validate(validateCouponSchema),
  promotionController.validateCoupon
);

export default promotionRouter;
