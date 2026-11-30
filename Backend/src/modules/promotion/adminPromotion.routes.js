import { Router } from "express";
import { requirePermission } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as promotionController from "./promotion.controller.js";
import {
  createCampaignSchema,
  createCouponSchema,
  idParamSchema,
  updateCampaignSchema,
  updateCouponSchema,
} from "./promotion.validator.js";

const adminPromotionRouter = Router();

adminPromotionRouter.get(
  "/coupons",
  requirePermission("marketing.manage"),
  promotionController.listAdminCoupons
);
adminPromotionRouter.post(
  "/coupons",
  requirePermission("marketing.manage"),
  validate(createCouponSchema),
  promotionController.createCoupon
);
adminPromotionRouter.patch(
  "/coupons/:id",
  requirePermission("marketing.manage"),
  validate(updateCouponSchema),
  promotionController.updateCoupon
);
adminPromotionRouter.delete(
  "/coupons/:id",
  requirePermission("marketing.manage"),
  validate(idParamSchema),
  promotionController.deleteOrArchiveCoupon
);
adminPromotionRouter.get(
  "/coupons/:id/redemptions",
  requirePermission("marketing.manage"),
  validate(idParamSchema),
  promotionController.getCouponRedemptions
);

adminPromotionRouter.get(
  "/campaigns",
  requirePermission("marketing.manage"),
  promotionController.listAdminCampaigns
);
adminPromotionRouter.post(
  "/campaigns",
  requirePermission("marketing.manage"),
  validate(createCampaignSchema),
  promotionController.createCampaign
);
adminPromotionRouter.patch(
  "/campaigns/:id",
  requirePermission("marketing.manage"),
  validate(updateCampaignSchema),
  promotionController.updateCampaign
);
adminPromotionRouter.post(
  "/campaigns/:id/broadcast",
  requirePermission("marketing.manage"),
  validate(idParamSchema),
  promotionController.broadcastCampaign
);

adminPromotionRouter.get(
  "/promotions/stats",
  requirePermission("marketing.manage"),
  promotionController.getPromotionStats
);

export default adminPromotionRouter;
