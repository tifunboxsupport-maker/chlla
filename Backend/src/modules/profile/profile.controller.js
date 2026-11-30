import { ApiResponse } from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as profileService from "./profile.service.js";

export const getCustomerProfile = asyncHandler(async (req, res) => {
  const profile = await profileService.getCustomerProfile(req.user.id);
  res
    .status(200)
    .json(new ApiResponse(200, { profile }, "Customer profile fetched"));
});

export const updateCustomerProfile = asyncHandler(async (req, res) => {
  const profile = await profileService.updateCustomerProfile(
    req.user.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { profile }, "Customer profile updated"));
});

export const getSupplierProfile = asyncHandler(async (req, res) => {
  const profile = await profileService.getSupplierProfile(req.user.id);
  res
    .status(200)
    .json(new ApiResponse(200, { profile }, "Supplier profile fetched"));
});

export const updateSupplierProfile = asyncHandler(async (req, res) => {
  const profile = await profileService.upsertSupplierProfile(
    req.user.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { profile }, "Supplier profile saved"));
});

export const submitSupplierProfile = asyncHandler(async (req, res) => {
  const profile = await profileService.submitSupplierForVerification(
    req.user.id
  );
  res
    .status(200)
    .json(
      new ApiResponse(200, { profile }, "Supplier profile submitted for review")
    );
});

export const getSupplierDrivers = asyncHandler(async (req, res) => {
  const drivers = await profileService.getSupplierDrivers(req.user.id);
  res
    .status(200)
    .json(new ApiResponse(200, { drivers }, "Supplier drivers fetched"));
});

export const getDriverProfile = asyncHandler(async (req, res) => {
  const profile = await profileService.getDriverProfile(req.user.id);
  res
    .status(200)
    .json(new ApiResponse(200, { profile }, "Driver profile fetched"));
});

export const updateDriverProfile = asyncHandler(async (req, res) => {
  const profile = await profileService.upsertDriverProfile(
    req.user.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { profile }, "Driver profile saved"));
});

export const submitDriverProfile = asyncHandler(async (req, res) => {
  const profile = await profileService.submitDriverForVerification(req.user.id);
  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { profile },
        "Driver documents submitted for verification"
      )
    );
});

export const getB2BProfile = asyncHandler(async (req, res) => {
  const account = await profileService.getB2BProfile(req.user.id);
  res
    .status(200)
    .json(new ApiResponse(200, { account }, "B2B account fetched"));
});

export const updateB2BProfile = asyncHandler(async (req, res) => {
  const account = await profileService.upsertB2BProfile(req.user.id, req.body);
  res
    .status(200)
    .json(new ApiResponse(200, { account }, "B2B account saved"));
});

export const submitB2BProfile = asyncHandler(async (req, res) => {
  const account = await profileService.submitB2BForVerification(req.user.id);
  res
    .status(200)
    .json(
      new ApiResponse(200, { account }, "B2B account submitted for verification")
    );
});
