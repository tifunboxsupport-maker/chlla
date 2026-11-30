import { ApiResponse } from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as vehicleService from "./vehicle.service.js";

// Public
export const listPublicCategories = asyncHandler(async (req, res) => {
  const categories = await vehicleService.listCategories({ activeOnly: true });
  res
    .status(200)
    .json(new ApiResponse(200, { categories }, "Vehicle categories fetched"));
});

export const listPublicVehicles = asyncHandler(async (req, res) => {
  const data = await vehicleService.listPublicVehicles(req.query);
  res.status(200).json(new ApiResponse(200, data, "Vehicles fetched"));
});

export const getPublicVehicleById = asyncHandler(async (req, res) => {
  const vehicle = await vehicleService.getPublicVehicleById(req.params.id);
  res.status(200).json(new ApiResponse(200, { vehicle }, "Vehicle fetched"));
});

// Supplier
export const listSupplierVehicles = asyncHandler(async (req, res) => {
  const data = await vehicleService.listSupplierVehicles(req.user.id, req.query);
  res.status(200).json(new ApiResponse(200, data, "Supplier vehicles fetched"));
});

export const getSupplierVehicleById = asyncHandler(async (req, res) => {
  const vehicle = await vehicleService.getSupplierVehicleById(
    req.user.id,
    req.params.id
  );
  res.status(200).json(new ApiResponse(200, { vehicle }, "Vehicle fetched"));
});

export const createSupplierVehicle = asyncHandler(async (req, res) => {
  const vehicle = await vehicleService.createSupplierVehicle(
    req.user.id,
    req.body
  );
  res
    .status(201)
    .json(new ApiResponse(201, { vehicle }, "Vehicle created successfully"));
});

export const updateSupplierVehicle = asyncHandler(async (req, res) => {
  const vehicle = await vehicleService.updateSupplierVehicle(
    req.user.id,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { vehicle }, "Vehicle updated successfully"));
});

export const submitSupplierVehicle = asyncHandler(async (req, res) => {
  const vehicle = await vehicleService.submitSupplierVehicle(
    req.user.id,
    req.params.id
  );
  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { vehicle },
        "Vehicle submitted for verification"
      )
    );
});

export const updateSupplierVehicleStatus = asyncHandler(async (req, res) => {
  const vehicle = await vehicleService.updateSupplierVehicleStatus(
    req.user.id,
    req.params.id,
    req.body.operationalStatus
  );
  res
    .status(200)
    .json(
      new ApiResponse(200, { vehicle }, "Vehicle status updated successfully")
    );
});

export const supplierAssignDriver = asyncHandler(async (req, res) => {
  const vehicle = await vehicleService.assignDriverToVehicle(
    req.user,
    req.params.id,
    req.body,
    { supplierUserId: req.user.id }
  );
  res
    .status(200)
    .json(new ApiResponse(200, { vehicle }, "Driver assigned to vehicle"));
});

export const supplierUnassignDriver = asyncHandler(async (req, res) => {
  const vehicle = await vehicleService.unassignDriverFromVehicle(
    req.user,
    req.params.id,
    req.params.driverId,
    { supplierUserId: req.user.id }
  );
  res
    .status(200)
    .json(new ApiResponse(200, { vehicle }, "Driver unassigned from vehicle"));
});

// Admin Categories
export const listAdminCategories = asyncHandler(async (req, res) => {
  const categories = await vehicleService.listCategories({ activeOnly: false });
  res
    .status(200)
    .json(new ApiResponse(200, { categories }, "Vehicle categories fetched"));
});

export const createCategory = asyncHandler(async (req, res) => {
  const category = await vehicleService.createCategory(req.user, req.body);
  res
    .status(201)
    .json(new ApiResponse(201, { category }, "Category created successfully"));
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await vehicleService.updateCategory(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { category }, "Category updated successfully"));
});

export const deleteCategory = asyncHandler(async (req, res) => {
  await vehicleService.deleteCategory(req.user, req.params.id);
  res
    .status(200)
    .json(new ApiResponse(200, null, "Category deleted successfully"));
});

// Admin Vehicles
export const listAdminVehicles = asyncHandler(async (req, res) => {
  const data = await vehicleService.listAdminVehicles(req.query);
  res.status(200).json(new ApiResponse(200, data, "Vehicles fetched"));
});

export const getAdminVehicleById = asyncHandler(async (req, res) => {
  const vehicle = await vehicleService.getAdminVehicleById(req.params.id);
  res.status(200).json(new ApiResponse(200, { vehicle }, "Vehicle fetched"));
});

export const updateAdminVehicle = asyncHandler(async (req, res) => {
  const vehicle = await vehicleService.updateAdminVehicle(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { vehicle }, "Vehicle updated successfully"));
});

export const verifyVehicle = asyncHandler(async (req, res) => {
  const vehicle = await vehicleService.verifyVehicle(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(
      new ApiResponse(200, { vehicle }, "Vehicle verification status updated")
    );
});

export const updateAdminVehicleStatus = asyncHandler(async (req, res) => {
  const vehicle = await vehicleService.updateAdminVehicleStatus(
    req.user,
    req.params.id,
    req.body.operationalStatus
  );
  res
    .status(200)
    .json(
      new ApiResponse(200, { vehicle }, "Vehicle operational status updated")
    );
});

export const deleteAdminVehicle = asyncHandler(async (req, res) => {
  await vehicleService.softDeleteVehicle(req.user, req.params.id);
  res
    .status(200)
    .json(new ApiResponse(200, null, "Vehicle deleted successfully"));
});

export const adminAssignDriver = asyncHandler(async (req, res) => {
  const vehicle = await vehicleService.assignDriverToVehicle(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { vehicle }, "Driver assigned to vehicle"));
});

export const adminUnassignDriver = asyncHandler(async (req, res) => {
  const vehicle = await vehicleService.unassignDriverFromVehicle(
    req.user,
    req.params.id,
    req.params.driverId
  );
  res
    .status(200)
    .json(new ApiResponse(200, { vehicle }, "Driver unassigned from vehicle"));
});
