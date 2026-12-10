import mongoose from "mongoose";

export const SIGHTSEEING_CATEGORIES = [
  "TEMPLE",
  "GHAT",
  "HERITAGE",
  "MUSEUM",
  "NATURE",
  "WILDLIFE",
  "SPIRITUAL",
  "MARKET",
  "OTHER",
];

const sightseeingLocationSchema = new mongoose.Schema(
  {
    destinationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Destination",
      default: null,
      index: true,
    },
    city: { type: String, required: true, trim: true, maxlength: 120, index: true },
    state: { type: String, trim: true, default: "Uttar Pradesh", maxlength: 120 },
    name: { type: String, required: true, trim: true, maxlength: 180 },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    category: {
      type: String,
      enum: SIGHTSEEING_CATEGORIES,
      default: "SPIRITUAL",
      index: true,
    },
    shortDescription: { type: String, trim: true, default: "", maxlength: 400 },
    description: { type: String, trim: true, default: "", maxlength: 2000 },
    defaultDuration: { type: String, trim: true, default: "1-2 hrs" },
    bestTimeToVisit: { type: String, trim: true, default: "" },
    entryFeeNote: { type: String, trim: true, default: "" },
    imageUrl: { type: String, trim: true, default: "" },
    displayOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

sightseeingLocationSchema.index({ city: 1, isActive: 1, displayOrder: 1 });

export const SightseeingLocation = mongoose.model(
  "SightseeingLocation",
  sightseeingLocationSchema
);
