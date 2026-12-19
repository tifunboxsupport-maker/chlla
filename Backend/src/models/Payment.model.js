import mongoose from "mongoose";

export const PAYMENT_GATEWAYS = ["RAZORPAY"];
export const PAYMENT_RECORD_STATUSES = [
  "CREATED",
  "PENDING",
  "AUTHORIZED",
  "CAPTURED",
  "FAILED",
  "CANCELLED",
  "REFUNDED",
  "PARTIALLY_REFUNDED",
];
export const PAYMENT_PURPOSES = [
  "FULL_BOOKING",
  "PARTIAL_ADVANCE",
  "BALANCE",
  "SECURITY_DEPOSIT",
];

const paymentSchema = new mongoose.Schema(
  {
    transactionRef: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      index: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SupplierProfile",
      default: null,
      index: true,
    },
    gateway: {
      type: String,
      enum: PAYMENT_GATEWAYS,
      default: "RAZORPAY",
    },
    gatewayOrderId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    gatewayPaymentId: {
      type: String,
      trim: true,
      default: null,
      index: true,
    },
    paymentMethod: { type: String, trim: true, default: "" },
    amount: { type: Number, required: true, min: 0.01 },
    refundedAmount: { type: Number, min: 0, default: 0 },
    currency: { type: String, uppercase: true, default: "INR" },
    paymentStatus: {
      type: String,
      enum: PAYMENT_RECORD_STATUSES,
      default: "CREATED",
      index: true,
    },
    paymentPurpose: {
      type: String,
      enum: PAYMENT_PURPOSES,
      default: "FULL_BOOKING",
    },
    installmentTermNumber: {
      type: Number,
      min: 1,
      max: 3,
      default: null,
    },
    payFullRemaining: {
      type: Boolean,
      default: false,
    },
    gatewayResponse: {
      type: mongoose.Schema.Types.Mixed,
      select: false,
      default: {},
    },
    failureReason: { type: String, trim: true, default: "" },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true }
);

paymentSchema.index({ bookingId: 1, paymentStatus: 1 });
paymentSchema.index({ paymentStatus: 1, createdAt: -1 });
paymentSchema.index({ customerId: 1, createdAt: -1 });

export const Payment = mongoose.model("Payment", paymentSchema);
