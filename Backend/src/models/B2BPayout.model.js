import mongoose from "mongoose";

export const B2B_PAYOUT_STATUSES = ["PENDING", "APPROVED", "PAID", "REJECTED"];

const b2bPayoutSchema = new mongoose.Schema(
  {
    payoutReference: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    b2bAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "B2BAccount",
      required: true,
      index: true,
    },
    commissionIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "B2BCommission",
      },
    ],
    amount: { type: Number, min: 1, required: true },
    paymentMethod: {
      type: String,
      enum: ["BANK_TRANSFER", "UPI"],
      default: "BANK_TRANSFER",
    },
    bankDetailsSnapshot: {
      accountHolderName: { type: String, trim: true, default: "" },
      accountNumber: { type: String, trim: true, default: "" },
      accountNumberMasked: { type: String, trim: true, default: "" },
      ifscCode: { type: String, trim: true, default: "" },
      bankName: { type: String, trim: true, default: "" },
      upiId: { type: String, trim: true, default: "" },
    },
    status: {
      type: String,
      enum: B2B_PAYOUT_STATUSES,
      default: "PENDING",
      index: true,
    },
    transactionReference: { type: String, trim: true, default: "" },
    adminRemarks: { type: String, trim: true, default: "" },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    requestedAt: { type: Date, default: Date.now },
    approvedAt: { type: Date, default: null },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true }
);

b2bPayoutSchema.index({ b2bAccountId: 1, status: 1, createdAt: -1 });

export const B2BPayout = mongoose.model("B2BPayout", b2bPayoutSchema);
