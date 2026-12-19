import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  authenticate,
  authorizeUserTypes,
} from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as paymentController from "./payment.controller.js";
import {
  bookingIdParamSchema,
  createOrderSchema,
  reportFailureSchema,
  verifyPaymentSchema,
} from "./payment.validator.js";

const paymentRouter = Router();

const paymentRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    message: "Too many payment requests, please try again later.",
  },
});

paymentRouter.use(authenticate, authorizeUserTypes("CUSTOMER", "B2B"));

paymentRouter.post(
  "/create-order",
  paymentRateLimiter,
  validate(createOrderSchema),
  paymentController.createOrder
);

paymentRouter.post(
  "/verify",
  paymentRateLimiter,
  validate(verifyPaymentSchema),
  paymentController.verifyPayment
);

paymentRouter.post(
  "/failure",
  paymentRateLimiter,
  validate(reportFailureSchema),
  paymentController.reportFailure
);

paymentRouter.get(
  "/my",
  paymentController.listCustomerPayments
);

paymentRouter.get(
  "/booking/:bookingId",
  validate(bookingIdParamSchema),
  paymentController.getBookingPayments
);

export default paymentRouter;
