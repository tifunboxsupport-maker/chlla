import mongoose from "mongoose";

const hotelPricingRuleSchema = new mongoose.Schema(
  {
    hotelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hotel",
      required: true,
      index: true,
    },
    roomTypeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RoomType",
      default: null,
      index: true,
    },
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SupplierProfile",
      required: true,
      index: true,
    },
    name: { type: String, trim: true, required: true, maxlength: 150 },
    pricingTier: {
      type: String,
      enum: ["WEEKEND", "SEASONAL", "HOLIDAY"],
      required: true,
      index: true,
    },
    effectiveFrom: { type: Date, default: null },
    effectiveTo: { type: Date, default: null },
    applicableDays: {
      type: [{ type: Number, min: 0, max: 6 }],
      default: [],
    },
    nightlyRateOverride: { type: Number, required: true, min: 0 },
    isActive: { type: Boolean, default: true, index: true },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

export const HotelPricingRule = mongoose.model(
  "HotelPricingRule",
  hotelPricingRuleSchema
);
