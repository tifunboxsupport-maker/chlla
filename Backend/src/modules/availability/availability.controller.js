import { ApiResponse } from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as availabilityService from "./availability.service.js";

// Public
export const searchVehicles = asyncHandler(async (req, res) => {
  const data = await availabilityService.searchAvailableVehicles(req.query);
  res
    .status(200)
    .json(new ApiResponse(200, data, "Available vehicles fetched"));
});

export const getVehicleAvailability = asyncHandler(async (req, res) => {
  const data = await availabilityService.getPublicVehicleAvailability(
    req.params.id,
    req.query
  );
  res
    .status(200)
    .json(new ApiResponse(200, data, "Vehicle availability fetched"));
});

export const checkAvailability = asyncHandler(async (req, res) => {
  const data = await availabilityService.checkVehicleAvailability(req.body);
  res
    .status(200)
    .json(new ApiResponse(200, data, "Availability check completed"));
});

// Supplier
export const listSupplierAvailability = asyncHandler(async (req, res) => {
  const data = await availabilityService.listSupplierAvailability(
    req.user.id,
    req.query
  );
  res
    .status(200)
    .json(new ApiResponse(200, data, "Supplier availability fetched"));
});

export const getSupplierVehicleCalendar = asyncHandler(async (req, res) => {
  const records = await availabilityService.getSupplierVehicleCalendar(
    req.user.id,
    req.params.vehicleId
  );
  res
    .status(200)
    .json(new ApiResponse(200, { records }, "Vehicle calendar fetched"));
});

export const createSupplierBlock = asyncHandler(async (req, res) => {
  const block = await availabilityService.createSupplierBlock(
    req.user.id,
    req.body
  );
  res
    .status(201)
    .json(new ApiResponse(201, { block }, "Availability block created"));
});

export const removeSupplierBlock = asyncHandler(async (req, res) => {
  await availabilityService.removeSupplierBlock(req.user.id, req.params.id);
  res
    .status(200)
    .json(new ApiResponse(200, null, "Availability block removed"));
});

// Admin
export const listAdminAvailability = asyncHandler(async (req, res) => {
  const data = await availabilityService.listAdminAvailability(req.query);
  res
    .status(200)
    .json(new ApiResponse(200, data, "Availability records fetched"));
});

export const getAdminVehicleCalendar = asyncHandler(async (req, res) => {
  const records = await availabilityService.getAdminVehicleCalendar(
    req.params.vehicleId
  );
  res
    .status(200)
    .json(new ApiResponse(200, { records }, "Vehicle calendar fetched"));
});

export const createAdminBlock = asyncHandler(async (req, res) => {
  const block = await availabilityService.createAdminBlock(req.user, req.body);
  res
    .status(201)
    .json(new ApiResponse(201, { block }, "Admin availability block created"));
});

export const updateAdminBlock = asyncHandler(async (req, res) => {
  const block = await availabilityService.updateAdminBlock(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { block }, "Availability record updated"));
});

export const deleteAdminBlock = asyncHandler(async (req, res) => {
  await availabilityService.deleteAdminBlock(req.user, req.params.id);
  res
    .status(200)
    .json(new ApiResponse(200, null, "Availability record deleted"));
});
