import mongoose from "mongoose";

export const DEVICE_PLATFORMS = ["WEB", "ANDROID", "IOS"];

const deviceTokenSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    token: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    platform: {
      type: String,
      enum: DEVICE_PLATFORMS,
      default: "WEB",
    },
    deviceLabel: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },
    userAgent: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    lastUsedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

export const DeviceToken = mongoose.model("DeviceToken", deviceTokenSchema);
