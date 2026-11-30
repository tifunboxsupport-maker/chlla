import { ApiResponse } from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { calculateVehicleFareEstimate } from "./pricing.engine.js";
import * as pricingService from "./pricing.service.js";

// Public
export const estimatePricing = asyncHandler(async (req, res) => {
  const estimate = await calculateVehicleFareEstimate(req.body);
  res
    .status(200)
    .json(new ApiResponse(200, estimate, "Fare estimate calculated"));
});

// Admin
export const listAdminPricing = asyncHandler(async (req, res) => {
  const data = await pricingService.listAdminPricing(req.query);
  res.status(200).json(new ApiResponse(200, data, "Pricing rules fetched"));
});

export const createAdminPricing = asyncHandler(async (req, res) => {
  const rule = await pricingService.createAdminPricing(req.user, req.body);
  res
    .status(201)
    .json(new ApiResponse(201, { rule }, "Pricing rule created successfully"));
});

export const getAdminPricingById = asyncHandler(async (req, res) => {
  const data = await pricingService.getAdminPricingById(req.params.id);
  res.status(200).json(new ApiResponse(200, data, "Pricing rule fetched"));
});

export const updateAdminPricing = asyncHandler(async (req, res) => {
  const rule = await pricingService.updateAdminPricing(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { rule }, "Pricing rule updated successfully"));
});

export const updateAdminPricingStatus = asyncHandler(async (req, res) => {
  const rule = await pricingService.updateAdminPricingStatus(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(
      new ApiResponse(200, { rule }, "Pricing rule status updated successfully")
    );
});

export const deleteAdminPricing = asyncHandler(async (req, res) => {
  await pricingService.deleteAdminPricing(req.user, req.params.id);
  res
    .status(200)
    .json(new ApiResponse(200, null, "Pricing rule deleted successfully"));
});

// Supplier
export const listSupplierPricing = asyncHandler(async (req, res) => {
  const data = await pricingService.listSupplierPricing(req.user.id, req.query);
  res
    .status(200)
    .json(new ApiResponse(200, data, "Supplier pricing rules fetched"));
});

export const createSupplierPricing = asyncHandler(async (req, res) => {
  const rule = await pricingService.createSupplierPricing(
    req.user.id,
    req.body
  );
  res
    .status(201)
    .json(new ApiResponse(201, { rule }, "Pricing rule created as DRAFT"));
});

export const getSupplierPricingById = asyncHandler(async (req, res) => {
  const rule = await pricingService.getSupplierPricingById(
    req.user.id,
    req.params.id
  );
  res.status(200).json(new ApiResponse(200, { rule }, "Pricing rule fetched"));
});

export const updateSupplierPricing = asyncHandler(async (req, res) => {
  const rule = await pricingService.updateSupplierPricing(
    req.user.id,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { rule }, "Pricing rule updated"));
});

export const submitSupplierPricing = asyncHandler(async (req, res) => {
  const rule = await pricingService.submitSupplierPricing(
    req.user.id,
    req.params.id
  );
  res
    .status(200)
    .json(
      new ApiResponse(200, { rule }, "Pricing rule submitted for admin approval")
    );
});
