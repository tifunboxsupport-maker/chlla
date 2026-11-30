import { Router } from "express";
import {
  authenticate,
  authorizeUserTypes,
} from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as bookingController from "./booking.controller.js";
import {
  idParamSchema,
  listBookingsQuerySchema,
  supplierUpdateStatusSchema,
} from "./booking.validator.js";

const supplierBookingRouter = Router();

supplierBookingRouter.use(authenticate, authorizeUserTypes("SUPPLIER"));

supplierBookingRouter.get(
  "/",
  validate(listBookingsQuerySchema),
  bookingController.listSupplierBookings
);
supplierBookingRouter.get(
  "/:id",
  validate(idParamSchema),
  bookingController.getSupplierBookingById
);
supplierBookingRouter.patch(
  "/:id/status",
  validate(supplierUpdateStatusSchema),
  bookingController.supplierUpdateBookingStatus
);

export default supplierBookingRouter;
