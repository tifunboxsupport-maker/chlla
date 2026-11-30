import mongoose from "mongoose";

export const NOTIFICATION_CHANNELS = [
  "IN_APP",
  "PUSH",
  "EMAIL",
  "SMS",
  "WHATSAPP",
];

export const NOTIFICATION_DELIVERY_STATUSES = [
  "PENDING_PROVIDER",
  "PENDING",
  "LOGGED",
  "SENT",
  "DELIVERED",
  "FAILED",
];

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      default: null,
      index: true,
    },
    event: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    templateKey: {
      type: String,
      trim: true,
      default: "",
    },
    subject: {
      type: String,
      trim: true,
      maxlength: 250,
      default: "",
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    channel: {
      type: String,
      enum: NOTIFICATION_CHANNELS,
      default: "IN_APP",
      index: true,
    },
    deliveryStatus: {
      type: String,
      enum: NOTIFICATION_DELIVERY_STATUSES,
      default: "PENDING_PROVIDER",
      index: true,
    },
    idempotencyKey: {
      type: String,
      trim: true,
      default: null,
    },
    retryCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    maxRetries: {
      type: Number,
      min: 1,
      default: 3,
    },
    lastError: {
      type: String,
      trim: true,
      default: "",
    },
    providerResponse: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    isPromotional: {
      type: Boolean,
      default: false,
    },
    scheduledFor: {
      type: Date,
      default: null,
    },
    sentAt: {
      type: Date,
      default: null,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

notificationSchema.index(
  { idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: "string" } } }
);

export const Notification = mongoose.model("Notification", notificationSchema);
