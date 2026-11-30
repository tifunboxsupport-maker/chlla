import { ApiResponse } from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as paymentService from "./payment.service.js";

export const createOrder = asyncHandler(async (req, res) => {
  const data = await paymentService.createPaymentOrder(req.user, req.body);
  res
    .status(data.reused ? 200 : 201)
    .json(
      new ApiResponse(
        data.reused ? 200 : 201,
        data,
        data.reused ? "Existing payment order returned" : "Payment order created"
      )
    );
});

export const verifyPayment = asyncHandler(async (req, res) => {
  const data = await paymentService.verifyPayment(req.user, req.body);
  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        data,
        data.alreadyVerified
          ? "Payment already verified"
          : "Payment verified and booking confirmed"
      )
    );
});

export const reportFailure = asyncHandler(async (req, res) => {
  const payment = await paymentService.reportPaymentFailure(req.user, req.body);
  res
    .status(200)
    .json(new ApiResponse(200, { payment }, "Payment failure recorded"));
});

export const getBookingPayments = asyncHandler(async (req, res) => {
  const payments = await paymentService.getBookingPayments(
    req.user,
    req.params.bookingId
  );
  res
    .status(200)
    .json(new ApiResponse(200, { payments }, "Booking payments fetched"));
});

export const listCustomerPayments = asyncHandler(async (req, res) => {
  const data = await paymentService.listCustomerPayments(req.user.id, req.query);
  res
    .status(200)
    .json(new ApiResponse(200, data, "Customer payment history fetched"));
});

export const listCustomerRefunds = asyncHandler(async (req, res) => {
  const data = await paymentService.listCustomerRefunds(req.user.id, req.query);
  res
    .status(200)
    .json(new ApiResponse(200, data, "Customer refunds fetched"));
});

export const razorpayWebhook = asyncHandler(async (req, res) => {
  const result = await paymentService.handleRazorpayWebhook({
    rawBody: req.rawBody,
    signature: req.get("x-razorpay-signature"),
    eventIdHeader: req.get("x-razorpay-event-id"),
    payload: req.body,
  });
  res.status(200).json(new ApiResponse(200, result, "Webhook processed"));
});

export const requestRefund = asyncHandler(async (req, res) => {
  const refund = await paymentService.requestRefund(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(201)
    .json(new ApiResponse(201, { refund }, "Refund request submitted"));
});

export const getRefundById = asyncHandler(async (req, res) => {
  const refund = await paymentService.getRefundById(req.user, req.params.id);
  res.status(200).json(new ApiResponse(200, { refund }, "Refund fetched"));
});

// Admin
export const listAdminPayments = asyncHandler(async (req, res) => {
  const data = await paymentService.listAdminPayments(req.query);
  res.status(200).json(new ApiResponse(200, data, "Payments fetched"));
});

export const getAdminPaymentById = asyncHandler(async (req, res) => {
  const data = await paymentService.getAdminPaymentById(req.params.id);
  res.status(200).json(new ApiResponse(200, data, "Payment details fetched"));
});

export const listAdminRefunds = asyncHandler(async (req, res) => {
  const data = await paymentService.listAdminRefunds(req.query);
  res.status(200).json(new ApiResponse(200, data, "Refunds fetched"));
});

export const approveRefund = asyncHandler(async (req, res) => {
  const refund = await paymentService.approveRefund(
    req.user,
    req.params.id,
    req.body.remarks
  );
  res.status(200).json(new ApiResponse(200, { refund }, "Refund approved"));
});

export const rejectRefund = asyncHandler(async (req, res) => {
  const refund = await paymentService.rejectRefund(
    req.user,
    req.params.id,
    req.body.remarks
  );
  res.status(200).json(new ApiResponse(200, { refund }, "Refund rejected"));
});

export const processRefund = asyncHandler(async (req, res) => {
  const refund = await paymentService.processRefund(
    req.user,
    req.params.id,
    req.body.remarks
  );
  res.status(200).json(new ApiResponse(200, { refund }, "Refund processed"));
});
