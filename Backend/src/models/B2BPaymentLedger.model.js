import mongoose from "mongoose";

export const B2B_PAYMENT_ARRANGEMENTS = [
  "FULL_PAYMENT",
  "ADVANCE_PAYMENT",
  "BALANCE_PAYMENT",
  "CREDIT_TERMS",
];

const paymentTransactionSubSchema = new mongoose.Schema(
  {
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    recordedRole: {
      type: String,
      enum: ["B2B", "ADMIN"],
      required: true,
    },
    party: {
      type: String,
      enum: ["CUSTOMER_TO_AGENT", "AGENT_TO_PLATFORM"],
      required: true,
    },
    amount: {
      type: Number,
      min: 0,
      required: true,
    },
    method: {
      type: String,
      trim: true,
      default: "BANK_TRANSFER",
    },
    reference: {
      type: String,
      trim: true,
      default: "",
    },
    note: {
      type: String,
      trim: true,
      default: "",
    },
    recordedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const b2bPaymentLedgerSchema = new mongoose.Schema(
  {
    b2bAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "B2BAccount",
      required: true,
      index: true,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      unique: true,
    },
    bookingReference: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    paymentArrangement: {
      type: String,
      enum: B2B_PAYMENT_ARRANGEMENTS,
      default: "FULL_PAYMENT",
    },
    customerSellingAmount: { type: Number, min: 0, required: true },
    customerCollectedAmount: { type: Number, min: 0, default: 0 },
    customerRemainingBalance: { type: Number, min: 0, default: 0 },
    platformPayableAmount: { type: Number, min: 0, required: true },
    platformPaidAmount: { type: Number, min: 0, default: 0 },
    platformRemainingBalance: { type: Number, min: 0, default: 0 },
    creditUsedAmount: { type: Number, min: 0, default: 0 },
    platformPaymentStatus: {
      type: String,
      enum: ["UNPAID", "ADVANCE_PAID", "PARTIALLY_PAID", "PAID", "CREDIT_APPROVED"],
      default: "UNPAID",
      index: true,
    },
    transactions: {
      type: [paymentTransactionSubSchema],
      default: [],
    },
  },
  { timestamps: true }
);

export const B2BPaymentLedger = mongoose.model(
  "B2BPaymentLedger",
  b2bPaymentLedgerSchema
);
