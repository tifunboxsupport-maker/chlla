import mongoose from "mongoose";

export const REDEMPTION_STATUSES = ["RESERVED", "CONFIRMED", "RELEASED"];

const couponRedemptionSchema = new mongoose.Schema(
  {
    couponId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Coupon",
      required: true,
      index: true,
    },
    couponCode: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      unique: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    bookingCategory: {
      type: String,
      trim: true,
      default: "VEHICLE_RENTAL",
    },
    originalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    discountAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    finalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: REDEMPTION_STATUSES,
      default: "RESERVED",
      index: true,
    },
    reservedAt: {
      type: Date,
      default: Date.now,
    },
    confirmedAt: {
      type: Date,
      default: null,
    },
    releasedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

couponRedemptionSchema.index({ couponId: 1, userId: 1, status: 1 });

export const CouponRedemption = mongoose.model(
  "CouponRedemption",
  couponRedemptionSchema
);
