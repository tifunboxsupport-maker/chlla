import { ApiResponse } from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as adminProfilesService from "./adminProfiles.service.js";

export const listCustomers = asyncHandler(async (req, res) => {
  const data = await adminProfilesService.listCustomers(req.query);
  res.status(200).json(new ApiResponse(200, data, "Customers fetched"));
});

export const getCustomerById = asyncHandler(async (req, res) => {
  const customer = await adminProfilesService.getCustomerById(req.params.id);
  res.status(200).json(new ApiResponse(200, { customer }, "Customer fetched"));
});

export const updateCustomer = asyncHandler(async (req, res) => {
  const customer = await adminProfilesService.updateCustomerByAdmin(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { customer }, "Customer updated successfully"));
});

export const listSuppliers = asyncHandler(async (req, res) => {
  const data = await adminProfilesService.listSuppliers(req.query);
  res.status(200).json(new ApiResponse(200, data, "Suppliers fetched"));
});

export const getSupplierById = asyncHandler(async (req, res) => {
  const supplier = await adminProfilesService.getSupplierById(req.params.id);
  res.status(200).json(new ApiResponse(200, { supplier }, "Supplier fetched"));
});

export const updateSupplier = asyncHandler(async (req, res) => {
  const supplier = await adminProfilesService.updateSupplierByAdmin(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { supplier }, "Supplier updated successfully"));
});

export const verifySupplier = asyncHandler(async (req, res) => {
  const supplier = await adminProfilesService.verifySupplier(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(
      new ApiResponse(200, { supplier }, "Supplier verification status updated")
    );
});

export const listDrivers = asyncHandler(async (req, res) => {
  const data = await adminProfilesService.listDrivers(req.query);
  res.status(200).json(new ApiResponse(200, data, "Drivers fetched"));
});

export const getDriverById = asyncHandler(async (req, res) => {
  const driver = await adminProfilesService.getDriverById(req.params.id);
  res.status(200).json(new ApiResponse(200, { driver }, "Driver fetched"));
});

export const updateDriver = asyncHandler(async (req, res) => {
  const driver = await adminProfilesService.updateDriverByAdmin(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { driver }, "Driver updated successfully"));
});

export const verifyDriver = asyncHandler(async (req, res) => {
  const driver = await adminProfilesService.verifyDriver(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(
      new ApiResponse(200, { driver }, "Driver verification status updated")
    );
});

export const listB2BAccounts = asyncHandler(async (req, res) => {
  const data = await adminProfilesService.listB2BAccounts(req.query);
  res.status(200).json(new ApiResponse(200, data, "B2B accounts fetched"));
});

export const getB2BAccountById = asyncHandler(async (req, res) => {
  const account = await adminProfilesService.getB2BAccountById(req.params.id);
  res
    .status(200)
    .json(new ApiResponse(200, { account }, "B2B account fetched"));
});

export const updateB2BAccount = asyncHandler(async (req, res) => {
  const account = await adminProfilesService.updateB2BAccountByAdmin(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(
      new ApiResponse(200, { account }, "B2B account updated successfully")
    );
});

export const verifyB2BAccount = asyncHandler(async (req, res) => {
  const account = await adminProfilesService.verifyB2BAccount(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(
      new ApiResponse(200, { account }, "B2B verification status updated")
    );
});
