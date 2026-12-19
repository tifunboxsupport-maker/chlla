import mongoose from "mongoose";

export const REFUND_STATUSES = [
  "REQUESTED",
  "PENDING_APPROVAL",
  "APPROVED",
  "PROCESSING",
  "PROCESSED",
  "FAILED",
  "REJECTED",
];

const refundSchema = new mongoose.Schema(
  {
    refundRef: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
      required: true,
      index: true,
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
    amount: { type: Number, required: true, min: 0.01 },
    currency: { type: String, uppercase: true, default: "INR" },
    reason: { type: String, required: true, trim: true, maxlength: 500 },
    refundStatus: {
      type: String,
      enum: REFUND_STATUSES,
      default: "REQUESTED",
      index: true,
    },
    gatewayRefundId: {
      type: String,
      trim: true,
      default: null,
      index: true,
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    processedAt: { type: Date, default: null },
    failureDetails: { type: String, trim: true, default: "" },
    adminRemarks: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

refundSchema.index({ refundStatus: 1, createdAt: -1 });
refundSchema.index({ customerId: 1, createdAt: -1 });
refundSchema.index({ paymentId: 1, refundStatus: 1 });

export const Refund = mongoose.model("Refund", refundSchema);
