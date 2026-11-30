import mongoose from "mongoose";
import { NOTIFICATION_CHANNELS } from "./Notification.model.js";

const notificationTemplateSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    eventKey: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    channel: {
      type: String,
      enum: NOTIFICATION_CHANNELS,
      default: "PUSH",
    },
    subject: {
      type: String,
      trim: true,
      maxlength: 250,
      default: "",
    },
    body: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000,
    },
    variables: {
      type: [{ type: String, trim: true }],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

export const NotificationTemplate = mongoose.model(
  "NotificationTemplate",
  notificationTemplateSchema
);
