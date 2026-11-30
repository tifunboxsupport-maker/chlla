import { ApiResponse } from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as tourOpsService from "./tourOperations.service.js";

export const listAdminTourDepartures = asyncHandler(async (req, res) => {
  const data = await tourOpsService.listAdminTourDepartures(req.query);
  res.status(200).json(new ApiResponse(200, data, "Tour departures fetched"));
});

export const createAdminTourDeparture = asyncHandler(async (req, res) => {
  const departure = await tourOpsService.createAdminTourDeparture(req.user, req.body);
  res.status(201).json(new ApiResponse(201, { departure }, "Tour departure created"));
});

export const updateAdminTourDeparture = asyncHandler(async (req, res) => {
  const departure = await tourOpsService.updateAdminTourDeparture(
    req.user,
    req.params.id,
    req.body
  );
  res.status(200).json(new ApiResponse(200, { departure }, "Tour departure updated"));
});

export const duplicateAdminTourDeparture = asyncHandler(async (req, res) => {
  const departure = await tourOpsService.duplicateAdminTourDeparture(
    req.user,
    req.params.id,
    req.body
  );
  res.status(201).json(new ApiResponse(201, { departure }, "Tour departure duplicated"));
});

export const getDepartureBookings = asyncHandler(async (req, res) => {
  const data = await tourOpsService.getDepartureBookings(req.params.id);
  res.status(200).json(new ApiResponse(200, data, "Departure bookings fetched"));
});

export const listAdminAccommodations = asyncHandler(async (req, res) => {
  const data = await tourOpsService.listAdminAccommodations(req.query);
  res.status(200).json(new ApiResponse(200, data, "Tour accommodations fetched"));
});

export const addTourAccommodation = asyncHandler(async (req, res) => {
  const accommodation = await tourOpsService.addTourAccommodation(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(201)
    .json(new ApiResponse(201, { accommodation }, "Tour accommodation added"));
});

export const updateTourAccommodation = asyncHandler(async (req, res) => {
  const accommodation = await tourOpsService.updateTourAccommodation(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { accommodation }, "Tour accommodation updated"));
});

export const deleteTourAccommodation = asyncHandler(async (req, res) => {
  const result = await tourOpsService.deleteTourAccommodation(
    req.user,
    req.params.id
  );
  res
    .status(200)
    .json(new ApiResponse(200, result, "Tour accommodation deleted"));
});

export const listAdminRoomInventory = asyncHandler(async (req, res) => {
  const data = await tourOpsService.listAdminRoomInventory(req.query);
  res.status(200).json(new ApiResponse(200, data, "Room inventory fetched"));
});

export const getAdminTourReports = asyncHandler(async (req, res) => {
  const data = await tourOpsService.getAdminTourReports();
  res.status(200).json(new ApiResponse(200, data, "Tour & room utilization reports fetched"));
});

export const getTourBookingAllocations = asyncHandler(async (req, res) => {
  const data = await tourOpsService.getTourBookingAllocations(req.params.id);
  res.status(200).json(new ApiResponse(200, data, "Tour booking allocations fetched"));
});

export const updateTourBookingAllocation = asyncHandler(async (req, res) => {
  const booking = await tourOpsService.updateTourBookingAllocation(
    req.user,
    req.params.id,
    req.params.allocationId || 0,
    req.body
  );
  res.status(200).json(new ApiResponse(200, { booking }, "Tour booking allocation updated"));
});

export const getPublicTourAccommodations = asyncHandler(async (req, res) => {
  const data = await tourOpsService.getPublicTourAccommodations(req.params.id);
  res.status(200).json(new ApiResponse(200, data, "Tour accommodations fetched"));
});

export const getCustomerBookingAccommodation = asyncHandler(async (req, res) => {
  const data = await tourOpsService.getCustomerBookingAccommodation(
    req.user.id,
    req.params.id
  );
  res
    .status(200)
    .json(new ApiResponse(200, { accommodation: data }, "Booking accommodation fetched"));
});
