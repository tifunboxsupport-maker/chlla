import { ApiResponse } from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { calculateVehicleFareEstimate } from "../pricing/pricing.engine.js";
import * as bookingService from "./booking.service.js";

// Customer / B2B
export const createBooking = asyncHandler(async (req, res) => {
  const { booking, isDuplicate } = await bookingService.createBooking(
    req.user,
    req.body
  );
  const statusCode = isDuplicate ? 200 : 201;
  res
    .status(statusCode)
    .json(
      new ApiResponse(
        statusCode,
        { booking, isDuplicate },
        isDuplicate
          ? "Existing booking returned for idempotency key"
          : "Booking created successfully"
      )
    );
});

export const listCustomerBookings = asyncHandler(async (req, res) => {
  const data = await bookingService.listCustomerBookings(
    req.user.id,
    req.query
  );
  res.status(200).json(new ApiResponse(200, data, "Bookings fetched"));
});

export const getCustomerBookingById = asyncHandler(async (req, res) => {
  const booking = await bookingService.getCustomerBookingById(
    req.user.id,
    req.params.id
  );
  res.status(200).json(new ApiResponse(200, { booking }, "Booking fetched"));
});

export const cancelCustomerBooking = asyncHandler(async (req, res) => {
  const booking = await bookingService.cancelCustomerBooking(
    req.user,
    req.params.id,
    req.body.reason
  );
  res
    .status(200)
    .json(new ApiResponse(200, { booking }, "Booking cancelled successfully"));
});

export const getCancellationEstimate = asyncHandler(async (req, res) => {
  const estimate = await bookingService.getCancellationEstimate(
    req.user.id,
    req.params.id
  );
  res
    .status(200)
    .json(new ApiResponse(200, { estimate }, "Cancellation estimate computed"));
});

export const estimateVehicleBooking = asyncHandler(async (req, res) => {
  const estimate = await calculateVehicleFareEstimate(req.body);
  res
    .status(200)
    .json(new ApiResponse(200, { estimate }, "Vehicle fare estimate calculated"));
});

export const estimateTourBooking = asyncHandler(async (req, res) => {
  const estimate = await bookingService.estimateTourBooking(req.body);
  res
    .status(200)
    .json(new ApiResponse(200, { estimate }, "Tour package estimate calculated"));
});

export const createTourBooking = asyncHandler(async (req, res) => {
  const { booking, isDuplicate } = await bookingService.createTourBooking(
    req.user,
    req.body
  );
  const statusCode = isDuplicate ? 200 : 201;
  res
    .status(statusCode)
    .json(
      new ApiResponse(
        statusCode,
        { booking, isDuplicate },
        isDuplicate
          ? "Existing tour booking returned for idempotency key"
          : "Tour booking created successfully"
      )
    );
});

export const getBookingInvoice = asyncHandler(async (req, res) => {
  const invoice = await bookingService.getBookingInvoice(
    req.user.id,
    req.params.id
  );
  res.status(200).json(new ApiResponse(200, { invoice }, "Booking invoice fetched"));
});

export const adminExtendHold = asyncHandler(async (req, res) => {
  const booking = await bookingService.adminExtendHold(
    req.user,
    req.params.id,
    req.body
  );
  res.status(200).json(new ApiResponse(200, { booking }, "Booking hold extended"));
});

export const adminExpireStaleHolds = asyncHandler(async (req, res) => {
  const result = await bookingService.expireStaleBookingHolds(req.user);
  res.status(200).json(new ApiResponse(200, result, "Stale booking holds expired"));
});

// Supplier
export const listSupplierBookings = asyncHandler(async (req, res) => {
  const data = await bookingService.listSupplierBookings(
    req.user.id,
    req.query
  );
  res.status(200).json(new ApiResponse(200, data, "Supplier bookings fetched"));
});

export const getSupplierBookingById = asyncHandler(async (req, res) => {
  const booking = await bookingService.getSupplierBookingById(
    req.user.id,
    req.params.id
  );
  res.status(200).json(new ApiResponse(200, { booking }, "Booking fetched"));
});

export const supplierUpdateBookingStatus = asyncHandler(async (req, res) => {
  const booking = await bookingService.supplierUpdateBookingStatus(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { booking }, "Booking status updated"));
});

// Admin
export const listAdminBookings = asyncHandler(async (req, res) => {
  const data = await bookingService.listAdminBookings(req.query);
  res.status(200).json(new ApiResponse(200, data, "Bookings fetched"));
});

export const getAdminBookingById = asyncHandler(async (req, res) => {
  const booking = await bookingService.getAdminBookingById(req.params.id);
  res.status(200).json(new ApiResponse(200, { booking }, "Booking fetched"));
});

export const adminUpdateBookingStatus = asyncHandler(async (req, res) => {
  const booking = await bookingService.adminUpdateBookingStatus(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { booking }, "Booking status updated"));
});

export const adminAssignVehicle = asyncHandler(async (req, res) => {
  const booking = await bookingService.adminAssignVehicle(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { booking }, "Vehicle assigned to booking"));
});

export const adminAssignDriver = asyncHandler(async (req, res) => {
  const booking = await bookingService.adminAssignDriver(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { booking }, "Driver assigned to booking"));
});

export const addInternalNote = asyncHandler(async (req, res) => {
  const internalNotes = await bookingService.addInternalNote(
    req.user,
    req.params.id,
    req.body.note
  );
  res
    .status(201)
    .json(new ApiResponse(201, { internalNotes }, "Internal note added"));
});

export const getBookingHistory = asyncHandler(async (req, res) => {
  const history = await bookingService.getBookingHistory(req.params.id);
  res
    .status(200)
    .json(new ApiResponse(200, history, "Booking history fetched"));
});

export const getEligibleAssignments = asyncHandler(async (req, res) => {
  const data = await bookingService.getEligibleAssignments(req.params.id);
  res
    .status(200)
    .json(new ApiResponse(200, data, "Eligible driver and vehicle assignments fetched"));
});

export const adminUnassignDriver = asyncHandler(async (req, res) => {
  const booking = await bookingService.adminUnassignDriver(
    req.user,
    req.params.id,
    req.body || {}
  );
  res
    .status(200)
    .json(new ApiResponse(200, { booking }, "Driver unassigned from booking"));
});

export const getFleetExpiryAlerts = asyncHandler(async (req, res) => {
  const days = Number(req.query.days || 30);
  const data = await bookingService.getFleetExpiryAlerts(days);
  res
    .status(200)
    .json(new ApiResponse(200, data, "Fleet document expiry alerts fetched"));
});

export const getFleetAvailabilityCalendar = asyncHandler(async (req, res) => {
  const data = await bookingService.getFleetAvailabilityCalendar(req.query);
  res
    .status(200)
    .json(new ApiResponse(200, data, "Fleet availability calendar fetched"));
});

export const adminCreateDriver = asyncHandler(async (req, res) => {
  const driver = await bookingService.adminCreateDriver(req.user, req.body);
  res
    .status(201)
    .json(new ApiResponse(201, { driver }, "Driver created successfully"));
});

export const getAdminBookingStats = asyncHandler(async (req, res) => {
  const stats = await bookingService.getAdminBookingStats();
  res.status(200).json(new ApiResponse(200, { stats }, "Booking stats fetched"));
});

export const resendBookingNotification = asyncHandler(async (req, res) => {
  const notification = await bookingService.resendBookingNotification(
    req.user,
    req.params.id
  );
  res
    .status(200)
    .json(new ApiResponse(200, { notification }, "Booking notification resent"));
});
