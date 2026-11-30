import mongoose from "mongoose";

export const CATEGORY_VEHICLE_TYPES = [
  "CAR",
  "SUV",
  "LUXURY",
  "VAN_TEMPO",
  "BUS",
  "COACH",
  "BIKE",
  "OTHER",
];

const vehicleCategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      unique: true,
      trim: true,
      maxlength: 80,
    },
    slug: {
      type: String,
      required: [true, "Category slug is required"],
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: 100,
    },
    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: 500,
    },
    vehicleType: {
      type: String,
      enum: CATEGORY_VEHICLE_TYPES,
      required: true,
      default: "CAR",
      index: true,
    },
    passengerCapacityRange: {
      min: { type: Number, min: 1, default: 1 },
      max: { type: Number, min: 1, default: 4 },
    },
    luggageCapacity: {
      type: Number,
      min: 0,
      default: 2,
    },
    defaultFeatures: {
      type: [{ type: String, trim: true }],
      default: [],
    },
    displayImage: {
      type: String,
      trim: true,
      default: "",
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    displayOrder: {
      type: Number,
      default: 0,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

export const VehicleCategory = mongoose.model(
  "VehicleCategory",
  vehicleCategorySchema
);
