import { Router } from "express";
import { requirePermission } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as tourController from "./tour.controller.js";
import * as tourOpsController from "./tourOperations.controller.js";
import {
  adminUpdateEnquirySchema,
  adminUpdateTourStatusSchema,
  createDestinationSchema,
  createTourCategorySchema,
  updateDestinationSchema,
} from "./tour.validator.js";

const adminTourRouter = Router();

// Destinations
adminTourRouter.get(
  "/destinations",
  requirePermission("tours.read"),
  tourController.listAdminDestinations
);
adminTourRouter.post(
  "/destinations",
  requirePermission("tours.manage"),
  validate(createDestinationSchema),
  tourController.createDestination
);
adminTourRouter.patch(
  "/destinations/:id",
  requirePermission("tours.manage"),
  validate(updateDestinationSchema),
  tourController.updateDestination
);

// Tour Categories
adminTourRouter.get(
  "/tour-categories",
  requirePermission("tours.read"),
  tourController.listAdminTourCategories
);
adminTourRouter.post(
  "/tour-categories",
  requirePermission("tours.manage"),
  validate(createTourCategorySchema),
  tourController.createTourCategory
);

// Tours
adminTourRouter.get(
  "/tours",
  requirePermission("tours.read"),
  tourController.listAdminTours
);
adminTourRouter.post(
  "/tours",
  requirePermission("tours.manage"),
  tourController.adminCreateTour
);
adminTourRouter.patch(
  "/tours/:id",
  requirePermission("tours.manage"),
  tourController.adminUpdateTour
);
adminTourRouter.delete(
  "/tours/:id",
  requirePermission("tours.manage"),
  tourController.adminDeleteTour
);
adminTourRouter.patch(
  "/tours/:id/status",
  requirePermission("tours.verify"),
  validate(adminUpdateTourStatusSchema),
  tourController.adminUpdateTourStatus
);

// Enquiries
adminTourRouter.get(
  "/tour-enquiries",
  requirePermission("tours.read"),
  tourController.listAdminEnquiries
);
adminTourRouter.patch(
  "/tour-enquiries/:id",
  requirePermission("tours.manage"),
  validate(adminUpdateEnquirySchema),
  tourController.adminUpdateEnquiry
);

// Tour Departures
adminTourRouter.get(
  "/tour-departures",
  requirePermission("tours.read"),
  tourOpsController.listAdminTourDepartures
);
adminTourRouter.post(
  "/tour-departures",
  requirePermission("tours.manage"),
  tourOpsController.createAdminTourDeparture
);
adminTourRouter.patch(
  "/tour-departures/:id",
  requirePermission("tours.manage"),
  tourOpsController.updateAdminTourDeparture
);
adminTourRouter.post(
  "/tour-departures/:id/duplicate",
  requirePermission("tours.manage"),
  tourOpsController.duplicateAdminTourDeparture
);
adminTourRouter.get(
  "/tour-departures/:id/bookings",
  requirePermission("tours.read"),
  tourOpsController.getDepartureBookings
);

// Tour Accommodations
adminTourRouter.get(
  "/accommodations",
  requirePermission("tours.read"),
  tourOpsController.listAdminAccommodations
);
adminTourRouter.post(
  "/tour-packages/:id/accommodations",
  requirePermission("tours.manage"),
  tourOpsController.addTourAccommodation
);
adminTourRouter.patch(
  "/accommodations/:id",
  requirePermission("tours.manage"),
  tourOpsController.updateTourAccommodation
);
adminTourRouter.delete(
  "/accommodations/:id",
  requirePermission("tours.manage"),
  tourOpsController.deleteTourAccommodation
);

// Room Inventory, Tour Booking Allocations & Reports
adminTourRouter.get(
  "/room-inventory",
  requirePermission("hotels.read"),
  tourOpsController.listAdminRoomInventory
);
adminTourRouter.get(
  "/tour-reports",
  requirePermission("tours.read"),
  tourOpsController.getAdminTourReports
);
adminTourRouter.get(
  "/tour-bookings/:id/allocations",
  requirePermission("bookings.read"),
  tourOpsController.getTourBookingAllocations
);
adminTourRouter.patch(
  "/tour-bookings/:id/allocations/:allocationId",
  requirePermission("bookings.manage"),
  tourOpsController.updateTourBookingAllocation
);

export default adminTourRouter;
