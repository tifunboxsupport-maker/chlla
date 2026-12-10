import mongoose from "mongoose";
import { PRICING_UNITS } from "./AccommodationCategory.model.js";

const roomCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: { type: String, trim: true, default: "", maxlength: 500 },
    maxOccupancy: { type: Number, min: 1, max: 12, default: 2 },
    defaultPrice: { type: Number, min: 0, default: 0 },
    pricingUnit: {
      type: String,
      enum: PRICING_UNITS,
      default: "PER_BOOKING",
    },
    displayOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const RoomCategory = mongoose.model("RoomCategory", roomCategorySchema);
