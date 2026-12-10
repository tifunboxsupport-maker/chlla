import mongoose from "mongoose";
import { PRICING_UNITS } from "./AccommodationCategory.model.js";

export const ADDON_SCOPES = ["GLOBAL", "TOUR_SPECIFIC"];

const tourAddonOverrideSchema = new mongoose.Schema(
  {
    tourPackageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TourPackage",
      required: true,
    },
    price: { type: Number, min: 0, default: null },
    maxQuantity: { type: Number, min: 1, default: null },
    isEnabled: { type: Boolean, default: true },
  },
  { _id: false }
);

const tourAddonSchema = new mongoose.Schema(
  {
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TourAddonCategory",
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 150 },
    displayName: { type: String, trim: true, default: "", maxlength: 150 },
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 80,
    },
    description: { type: String, trim: true, default: "", maxlength: 600 },
    defaultPrice: { type: Number, required: true, min: 0, default: 0 },
    pricingUnit: {
      type: String,
      enum: PRICING_UNITS,
      default: "PER_BOOKING",
    },
    maxQuantity: { type: Number, min: 1, max: 100, default: 10 },
    allowQuantity: { type: Boolean, default: true },
    scope: {
      type: String,
      enum: ADDON_SCOPES,
      default: "GLOBAL",
      index: true,
    },
    tourPackageIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "TourPackage",
        index: true,
      },
    ],
    tourOverrides: {
      type: [tourAddonOverrideSchema],
      default: [],
    },
    displayOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

tourAddonSchema.index({ isActive: 1, scope: 1, displayOrder: 1 });

export const TourAddon = mongoose.model("TourAddon", tourAddonSchema);
