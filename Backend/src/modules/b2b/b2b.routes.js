import { Router } from "express";
import rateLimit from "express-rate-limit";
import { env } from "../../config/env.js";
import {
  authenticate,
  authorizeUserTypes,
} from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as b2bController from "./b2b.controller.js";
import {
  b2bAssistanceSchema,
  b2bCustomerCollectionSchema,
  b2bCustomerSchema,
  b2bLoginSchema,
  b2bPayoutRequestSchema,
  b2bProfileUpdateSchema,
  b2bQuoteSchema,
  b2bRegisterSchema,
  b2bTourBookingSchema,
  b2bVehicleBookingSchema,
} from "./b2b.validator.js";

const b2bRouter = Router();

const b2bAuthLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max:
    env.NODE_ENV === "development"
      ? Math.max(env.AUTH_RATE_LIMIT_MAX, 100)
      : env.AUTH_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    message: "Too many authentication attempts, please try again later.",
  },
});

// Public B2B Auth
b2bRouter.post(
  "/auth/register",
  b2bAuthLimiter,
  validate(b2bRegisterSchema),
  b2bController.register
);
b2bRouter.post(
  "/auth/login",
  b2bAuthLimiter,
  validate(b2bLoginSchema),
  b2bController.login
);

// Protected B2B Agent Routes (strictly userType === "B2B")
b2bRouter.use(authenticate, authorizeUserTypes("B2B"));

b2bRouter.get("/dashboard", b2bController.getDashboard);
b2bRouter.get("/profile", b2bController.getProfile);
b2bRouter.patch(
  "/profile",
  validate(b2bProfileUpdateSchema),
  b2bController.updateProfile
);
b2bRouter.get("/pricing", b2bController.getPricingAndCatalogue);
b2bRouter.post("/quote", validate(b2bQuoteSchema), b2bController.getQuote);

b2bRouter.get("/bookings", b2bController.listBookings);
b2bRouter.get("/bookings/:id", b2bController.getBookingById);
b2bRouter.post(
  "/bookings/vehicle",
  validate(b2bVehicleBookingSchema),
  b2bController.createVehicleBooking
);
b2bRouter.post(
  "/bookings/tour",
  validate(b2bTourBookingSchema),
  b2bController.createTourBooking
);
b2bRouter.post("/bookings/:id/cancel", b2bController.cancelBooking);
b2bRouter.post(
  "/bookings/:id/assistance",
  validate(b2bAssistanceSchema),
  b2bController.requestAssistance
);
b2bRouter.get("/bookings/:id/document", b2bController.downloadBookingDocument);

b2bRouter.get("/customers", b2bController.listCustomers);
b2bRouter.post(
  "/customers",
  validate(b2bCustomerSchema),
  b2bController.createCustomer
);
b2bRouter.get("/customers/:id", b2bController.getCustomerDetails);
b2bRouter.patch(
  "/customers/:id",
  validate(b2bCustomerSchema),
  b2bController.updateCustomer
);

b2bRouter.get("/payments", b2bController.listPayments);
b2bRouter.post(
  "/payments/:bookingId/collect",
  validate(b2bCustomerCollectionSchema),
  b2bController.recordCustomerCollection
);

b2bRouter.get("/reports", b2bController.getReports);
b2bRouter.get("/reports/export", b2bController.exportReportsCsv);

b2bRouter.get("/commissions", b2bController.listCommissions);
b2bRouter.get("/payouts", b2bController.listPayouts);
b2bRouter.post(
  "/payouts",
  validate(b2bPayoutRequestSchema),
  b2bController.requestPayout
);

export default b2bRouter;
