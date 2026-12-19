import mongoose from "mongoose";

const webhookEventSchema = new mongoose.Schema(
  {
    gateway: { type: String, default: "RAZORPAY", trim: true },
    eventId: { type: String, required: true, unique: true, trim: true },
    eventType: { type: String, required: true, trim: true, index: true },
    entityId: { type: String, trim: true, default: "", index: true },
    status: {
      type: String,
      enum: ["PROCESSED", "IGNORED", "FAILED"],
      default: "PROCESSED",
    },
    processedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Auto-expire processed webhook deduplication logs after 90 days
webhookEventSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

export const WebhookEvent = mongoose.model("WebhookEvent", webhookEventSchema);
