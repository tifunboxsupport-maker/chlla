import { Router } from "express";
import { ApiResponse } from "../../utils/ApiResponse.js";
import authRouter from "../../modules/auth/auth.routes.js";
import adminRouter from "../../modules/admin/admin.routes.js";
import profileRouter from "../../modules/profile/profile.routes.js";
import publicVehicleRouter from "../../modules/vehicle/vehicle.routes.js";
import supplierVehicleRouter from "../../modules/vehicle/supplierVehicle.routes.js";
import publicPricingRouter from "../../modules/pricing/pricing.routes.js";
import supplierPricingRouter from "../../modules/pricing/supplierPricing.routes.js";
import publicAvailabilityRouter from "../../modules/availability/availability.routes.js";
import supplierAvailabilityRouter from "../../modules/availability/supplierAvailability.routes.js";
import bookingRouter from "../../modules/booking/booking.routes.js";
import supplierBookingRouter from "../../modules/booking/supplierBooking.routes.js";
import paymentRouter from "../../modules/payment/payment.routes.js";
import refundRouter from "../../modules/payment/refund.routes.js";
import webhookRouter from "../../modules/payment/webhook.routes.js";
import publicHotelRouter from "../../modules/hotel/hotel.routes.js";
import supplierHotelRouter from "../../modules/hotel/supplierHotel.routes.js";
import publicTourRouter from "../../modules/tour/tour.routes.js";
import supplierTourRouter from "../../modules/tour/supplierTour.routes.js";
import customerRouter from "../../modules/customer/customer.routes.js";
import notificationRouter from "../../modules/notification/notification.routes.js";
import promotionRouter from "../../modules/promotion/promotion.routes.js";
import reviewRouter from "../../modules/review/review.routes.js";
import cmsRouter from "../../modules/cms/cms.routes.js";
import uploadRouter from "../../modules/upload/upload.routes.js";
import b2bRouter from "../../modules/b2b/b2b.routes.js";

const v1Router = Router();

v1Router.get("/", (req, res) => {
  res
    .status(200)
    .json(new ApiResponse(200, { version: "v1" }, "Tour API v1 is running"));
});

v1Router.use("/auth", authRouter);
v1Router.use("/admin", adminRouter);
v1Router.use("/b2b", b2bRouter);
v1Router.use("/uploads", uploadRouter);
v1Router.use("/customer", customerRouter);
v1Router.use("/notifications", notificationRouter);
v1Router.use("/profile", profileRouter);
v1Router.use("/supplier/vehicles", supplierVehicleRouter);
v1Router.use("/supplier/vehicle-pricing", supplierPricingRouter);
v1Router.use("/supplier/vehicle-availability", supplierAvailabilityRouter);
v1Router.use("/supplier/bookings", supplierBookingRouter);
v1Router.use("/supplier", supplierHotelRouter);
v1Router.use("/supplier", supplierTourRouter);
v1Router.use("/hotels", publicHotelRouter);
v1Router.use("/", publicTourRouter);
v1Router.use("/", promotionRouter);
v1Router.use("/", reviewRouter);
v1Router.use("/", cmsRouter);
v1Router.use("/bookings", bookingRouter);
v1Router.use("/payments", paymentRouter);
v1Router.use("/refunds", refundRouter);
v1Router.use("/webhooks", webhookRouter);
v1Router.use("/pricing", publicPricingRouter);
v1Router.use("/", publicAvailabilityRouter);
v1Router.use("/", publicVehicleRouter);

export default v1Router;
