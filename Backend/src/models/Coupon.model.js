import mongoose from "mongoose";

export const DISCOUNT_TYPES = ["PERCENTAGE", "FIXED_AMOUNT", "FLAT_PRICE"];

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    discountType: {
      type: String,
      enum: DISCOUNT_TYPES,
      required: true,
      default: "PERCENTAGE",
    },
    discountValue: {
      type: Number,
      required: true,
      min: 0,
    },
    maxDiscountAmount: {
      type: Number,
      min: 0,
      default: null,
    },
    minBookingAmount: {
      type: Number,
      min: 0,
      default: 0,
    },
    startDate: {
      type: Date,
      required: true,
      index: true,
    },
    expiryDate: {
      type: Date,
      required: true,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
    totalUsageLimit: {
      type: Number,
      min: 1,
      default: null,
    },
    usedCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    reservedCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    perUserLimit: {
      type: Number,
      min: 1,
      default: 1,
    },
    eligibleBookingTypes: {
      type: [{ type: String, enum: ["VEHICLE_RENTAL", "TOUR_PACKAGE"] }],
      default: [],
    },
    eligibleVehicleCategoryIds: [
      { type: mongoose.Schema.Types.ObjectId, ref: "VehicleCategory" },
    ],
    eligibleTourPackageIds: [
      { type: mongoose.Schema.Types.ObjectId, ref: "TourPackage" },
    ],
    restrictedUserIds: [
      { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    ],
    firstBookingOnly: {
      type: Boolean,
      default: false,
    },
    newCustomerOnly: {
      type: Boolean,
      default: false,
    },
    minCustomerBookings: {
      type: Number,
      min: 0,
      default: 0,
    },
    stackable: {
      type: Boolean,
      default: false,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

export const Coupon = mongoose.model("Coupon", couponSchema);
