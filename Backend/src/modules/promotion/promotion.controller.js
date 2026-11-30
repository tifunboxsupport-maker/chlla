import { ApiResponse } from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as promotionService from "./promotion.service.js";

// Customer / Public
export const listPublicPromotions = asyncHandler(async (req, res) => {
  const data = await promotionService.listPublicPromotions();
  res.status(200).json(new ApiResponse(200, data, "Promotions fetched"));
});

export const listEligiblePromotions = asyncHandler(async (req, res) => {
  const data = await promotionService.listEligiblePromotions(
    req.user.id,
    req.query
  );
  res.status(200).json(new ApiResponse(200, data, "Eligible promotions fetched"));
});

export const validateCoupon = asyncHandler(async (req, res) => {
  const result = await promotionService.validateAndCalculateCoupon({
    ...req.body,
    userId: req.user.id,
  });
  res
    .status(200)
    .json(new ApiResponse(200, { coupon: result.snapshot }, "Coupon is valid"));
});

// Admin
export const listAdminCoupons = asyncHandler(async (req, res) => {
  const data = await promotionService.listAdminCoupons(req.query);
  res.status(200).json(new ApiResponse(200, data, "Coupons fetched"));
});

export const createCoupon = asyncHandler(async (req, res) => {
  const coupon = await promotionService.createCoupon(req.user, req.body);
  res.status(201).json(new ApiResponse(201, { coupon }, "Coupon created"));
});

export const updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await promotionService.updateCoupon(
    req.user,
    req.params.id,
    req.body
  );
  res.status(200).json(new ApiResponse(200, { coupon }, "Coupon updated"));
});

export const deleteOrArchiveCoupon = asyncHandler(async (req, res) => {
  const result = await promotionService.deleteOrArchiveCoupon(
    req.user,
    req.params.id
  );
  res.status(200).json(new ApiResponse(200, result, "Coupon removed/archived"));
});

export const getCouponRedemptions = asyncHandler(async (req, res) => {
  const data = await promotionService.getCouponRedemptions(req.params.id);
  res.status(200).json(new ApiResponse(200, data, "Coupon redemptions fetched"));
});

export const listAdminCampaigns = asyncHandler(async (req, res) => {
  const data = await promotionService.listAdminCampaigns();
  res.status(200).json(new ApiResponse(200, data, "Campaigns fetched"));
});

export const createCampaign = asyncHandler(async (req, res) => {
  const campaign = await promotionService.createCampaign(req.user, req.body);
  res.status(201).json(new ApiResponse(201, { campaign }, "Campaign created"));
});

export const updateCampaign = asyncHandler(async (req, res) => {
  const campaign = await promotionService.updateCampaign(
    req.user,
    req.params.id,
    req.body
  );
  res.status(200).json(new ApiResponse(200, { campaign }, "Campaign updated"));
});

export const broadcastCampaign = asyncHandler(async (req, res) => {
  const result = await promotionService.broadcastCampaignOffer(
    req.user,
    req.params.id
  );
  res
    .status(200)
    .json(new ApiResponse(200, result, "Promotional campaign broadcast sent"));
});

export const getPromotionStats = asyncHandler(async (req, res) => {
  const stats = await promotionService.getPromotionStats();
  res.status(200).json(new ApiResponse(200, stats, "Promotion stats fetched"));
});
