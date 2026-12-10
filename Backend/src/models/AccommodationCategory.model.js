import mongoose from "mongoose";

export const PRICING_UNITS = [
  "PER_PERSON",
  "PER_ROOM",
  "PER_VEHICLE",
  "PER_DAY",
  "PER_BOOKING",
];

const accommodationCategorySchema = new mongoose.Schema(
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
    defaultPrice: { type: Number, min: 0, default: 0 },
    pricingUnit: {
      type: String,
      enum: PRICING_UNITS,
      default: "PER_BOOKING",
    },
    allowedRoomCategoryIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "RoomCategory",
      },
    ],
    displayOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const AccommodationCategory = mongoose.model(
  "AccommodationCategory",
  accommodationCategorySchema
);
