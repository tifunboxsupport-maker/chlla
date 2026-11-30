import mongoose from "mongoose";

const vehiclePricingHistorySchema = new mongoose.Schema(
  {
    pricingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "VehiclePricing",
      required: true,
      index: true,
    },
    previousPricing: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    newPricing: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    approvalInfo: {
      status: { type: String, trim: true },
      approvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
      remarks: { type: String, trim: true, default: "" },
      approvedAt: { type: Date, default: null },
    },
    effectiveDate: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export const VehiclePricingHistory = mongoose.model(
  "VehiclePricingHistory",
  vehiclePricingHistorySchema
);
