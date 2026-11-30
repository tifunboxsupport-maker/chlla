import { Router } from "express";
import {
  authenticate,
  authorizeUserTypes,
} from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as bookingController from "./booking.controller.js";
import * as paymentController from "../payment/payment.controller.js";
import * as tourOpsController from "../tour/tourOperations.controller.js";
import { refundRequestSchema } from "../payment/payment.validator.js";
import {
  cancelBookingSchema,
  createBookingSchema,
  createTourBookingSchema,
  estimateTourBookingSchema,
  idParamSchema,
  listBookingsQuerySchema,
} from "./booking.validator.js";
import { estimatePricingSchema } from "../pricing/pricing.validator.js";

const bookingRouter = Router();

bookingRouter.use(authenticate, authorizeUserTypes("CUSTOMER", "B2B"));

bookingRouter.post(
  "/",
  validate(createBookingSchema),
  bookingController.createBooking
);
bookingRouter.post(
  "/vehicle",
  validate(createBookingSchema),
  bookingController.createBooking
);
bookingRouter.post(
  "/vehicle/estimate",
  validate(estimatePricingSchema),
  bookingController.estimateVehicleBooking
);
bookingRouter.get(
  "/vehicle/:id",
  validate(idParamSchema),
  bookingController.getCustomerBookingById
);
bookingRouter.post(
  "/tour/estimate",
  validate(estimateTourBookingSchema),
  bookingController.estimateTourBooking
);
bookingRouter.post(
  "/tour",
  validate(createTourBookingSchema),
  bookingController.createTourBooking
);
bookingRouter.get(
  "/tour/:id",
  validate(idParamSchema),
  bookingController.getCustomerBookingById
);
bookingRouter.get(
  "/",
  validate(listBookingsQuerySchema),
  bookingController.listCustomerBookings
);
bookingRouter.get(
  "/my-bookings",
  validate(listBookingsQuerySchema),
  bookingController.listCustomerBookings
);
bookingRouter.get(
  "/my-bookings/:id/accommodation",
  validate(idParamSchema),
  tourOpsController.getCustomerBookingAccommodation
);
bookingRouter.get(
  "/:id",
  validate(idParamSchema),
  bookingController.getCustomerBookingById
);
bookingRouter.get(
  "/:id/invoice",
  validate(idParamSchema),
  bookingController.getBookingInvoice
);
bookingRouter.get(
  "/:id/cancellation-estimate",
  validate(idParamSchema),
  bookingController.getCancellationEstimate
);
bookingRouter.post(
  "/:id/cancel",
  validate(cancelBookingSchema),
  bookingController.cancelCustomerBooking
);
bookingRouter.post(
  "/:id/refund-request",
  validate(refundRequestSchema),
  paymentController.requestRefund
);

export default bookingRouter;
