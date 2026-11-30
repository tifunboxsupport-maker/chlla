import { Router } from "express";
import { requirePermission } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as bookingController from "./booking.controller.js";
import {
  adminUpdateStatusSchema,
  assignDriverSchema,
  assignVehicleSchema,
  extendHoldSchema,
  idParamSchema,
  internalNoteSchema,
  listBookingsQuerySchema,
} from "./booking.validator.js";

const adminBookingRouter = Router();

adminBookingRouter.get(
  "/bookings/stats",
  requirePermission("bookings.read"),
  bookingController.getAdminBookingStats
);
adminBookingRouter.get(
  "/bookings",
  requirePermission("bookings.read"),
  validate(listBookingsQuerySchema),
  bookingController.listAdminBookings
);
adminBookingRouter.post(
  "/bookings/:id/resend-notification",
  requirePermission("bookings.manage"),
  validate(idParamSchema),
  bookingController.resendBookingNotification
);
adminBookingRouter.get(
  "/bookings/:id",
  requirePermission("bookings.read"),
  validate(idParamSchema),
  bookingController.getAdminBookingById
);
adminBookingRouter.patch(
  "/bookings/:id/status",
  requirePermission("bookings.manage"),
  validate(adminUpdateStatusSchema),
  bookingController.adminUpdateBookingStatus
);
adminBookingRouter.patch(
  "/bookings/:id/assign-vehicle",
  requirePermission("bookings.manage"),
  validate(assignVehicleSchema),
  bookingController.adminAssignVehicle
);
adminBookingRouter.patch(
  "/bookings/:id/assign-driver",
  requirePermission("bookings.manage"),
  validate(assignDriverSchema),
  bookingController.adminAssignDriver
);
adminBookingRouter.post(
  "/bookings/:id/internal-note",
  requirePermission("bookings.manage"),
  validate(internalNoteSchema),
  bookingController.addInternalNote
);
adminBookingRouter.get(
  "/bookings/:id/history",
  requirePermission("bookings.read"),
  validate(idParamSchema),
  bookingController.getBookingHistory
);
adminBookingRouter.post(
  "/bookings/:id/extend-hold",
  requirePermission("bookings.manage"),
  validate(extendHoldSchema),
  bookingController.adminExtendHold
);
adminBookingRouter.post(
  "/bookings/expire-holds",
  requirePermission("bookings.manage"),
  bookingController.adminExpireStaleHolds
);
adminBookingRouter.get(
  "/bookings/:id/eligible-assignments",
  requirePermission("bookings.read"),
  validate(idParamSchema),
  bookingController.getEligibleAssignments
);
adminBookingRouter.delete(
  "/bookings/:id/assign-driver",
  requirePermission("bookings.manage"),
  validate(idParamSchema),
  bookingController.adminUnassignDriver
);
adminBookingRouter.get(
  "/fleet/expiry-alerts",
  requirePermission("vehicles.read"),
  bookingController.getFleetExpiryAlerts
);
adminBookingRouter.get(
  "/fleet/calendar",
  requirePermission("bookings.read"),
  bookingController.getFleetAvailabilityCalendar
);
adminBookingRouter.post(
  "/drivers",
  requirePermission("drivers.manage"),
  bookingController.adminCreateDriver
);

export default adminBookingRouter;
