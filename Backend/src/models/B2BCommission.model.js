import mongoose from "mongoose";
import { B2B_COMMISSION_METHODS } from "./B2BAccount.model.js";

export const B2B_COMMISSION_STATUSES = [
  "PENDING",
  "APPROVED",
  "EARNED",
  "PAID",
  "CANCELLED",
  "REVERSED",
];

const b2bCommissionSchema = new mongoose.Schema(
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
      uppercase: true,
      trim: true,
      index: true,
    },
    customerName: { type: String, trim: true, default: "" },
    productType: {
      type: String,
      enum: ["VEHICLE_RENTAL", "TOUR_PACKAGE"],
      required: true,
    },
    productTitle: { type: String, trim: true, default: "" },
    publicPrice: { type: Number, min: 0, required: true },
    b2bPurchasePrice: { type: Number, min: 0, required: true },
    customerSellingPrice: { type: Number, min: 0, required: true },
    taxAmount: { type: Number, min: 0, default: 0 },
    additionalCharges: { type: Number, min: 0, default: 0 },
    finalPayableAmount: { type: Number, min: 0, required: true },
    commissionMethod: {
      type: String,
      enum: B2B_COMMISSION_METHODS,
      required: true,
    },
    commissionPercentage: { type: Number, min: 0, default: null },
    commissionAmount: { type: Number, min: 0, required: true },
    status: {
      type: String,
      enum: B2B_COMMISSION_STATUSES,
      default: "PENDING",
      index: true,
    },
    payoutId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "B2BPayout",
      default: null,
      index: true,
    },
    bookingDate: { type: Date, default: Date.now, index: true },
    earnedAt: { type: Date, default: null },
    approvedAt: { type: Date, default: null },
    paidAt: { type: Date, default: null },
    reversedAt: { type: Date, default: null },
    reversalReason: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

b2bCommissionSchema.index({ b2bAccountId: 1, status: 1, bookingDate: -1 });

export const B2BCommission = mongoose.model(
  "B2BCommission",
  b2bCommissionSchema
);
