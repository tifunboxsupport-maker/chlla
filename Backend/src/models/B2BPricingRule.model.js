import mongoose from "mongoose";
import { B2B_COMMISSION_METHODS, B2B_PRICING_PLANS } from "./B2BAccount.model.js";

export const B2B_RULE_SCOPES = ["GLOBAL", "PLAN", "AGENT"];
export const B2B_PRODUCT_TYPES = ["ALL", "VEHICLE_RENTAL", "TOUR_PACKAGE"];
export const B2B_RATE_TYPES = [
  "PERCENTAGE_DISCOUNT",
  "FLAT_DISCOUNT",
  "FIXED_PRICE",
];

const b2bPricingRuleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Rule name is required"],
      trim: true,
      maxlength: 160,
    },
    scope: {
      type: String,
      enum: B2B_RULE_SCOPES,
      required: true,
      default: "GLOBAL",
      index: true,
    },
    pricingPlan: {
      type: String,
      enum: [...B2B_PRICING_PLANS, null],
      default: null,
      index: true,
    },
    b2bAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "B2BAccount",
      default: null,
      index: true,
    },
    productType: {
      type: String,
      enum: B2B_PRODUCT_TYPES,
      default: "ALL",
      index: true,
    },
    vehicleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      default: null,
      index: true,
    },
    vehicleCategoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "VehicleCategory",
      default: null,
    },
    tourPackageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TourPackage",
      default: null,
      index: true,
    },
    serviceType: { type: String, trim: true, default: "" },
    destinationCity: { type: String, trim: true, default: "" },
    minDurationDays: { type: Number, min: 0, default: null },
    maxDurationDays: { type: Number, min: 0, default: null },
    rateType: {
      type: String,
      enum: B2B_RATE_TYPES,
      required: true,
      default: "PERCENTAGE_DISCOUNT",
    },
    rateValue: { type: Number, required: true, min: 0 },
    commissionMethodOverride: {
      type: String,
      enum: [...B2B_COMMISSION_METHODS, null],
      default: null,
    },
    commissionTypeOverride: {
      type: String,
      enum: ["PERCENTAGE", "FLAT", null],
      default: null,
    },
    commissionValueOverride: { type: Number, min: 0, default: null },
    priority: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

b2bPricingRuleSchema.index({ isActive: 1, scope: 1, productType: 1 });

export const B2BPricingRule = mongoose.model(
  "B2BPricingRule",
  b2bPricingRuleSchema
);
