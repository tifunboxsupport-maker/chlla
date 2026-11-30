import mongoose from "mongoose";

export const LEAD_EVENT_TYPES = [
  "PHONE_CLICK",
  "WHATSAPP_CLICK",
  "CONTACT_FORM",
  "TOUR_ENQUIRY",
  "VEHICLE_ENQUIRY",
  "BOOKING_ENQUIRY",
];

const leadEventSchema = new mongoose.Schema(
  {
    eventType: {
      type: String,
      enum: LEAD_EVENT_TYPES,
      required: true,
      index: true,
    },
    pagePath: { type: String, trim: true, default: "/", maxlength: 200 },
    label: { type: String, trim: true, default: "", maxlength: 150 },
  },
  { timestamps: true }
);

export const LeadEvent = mongoose.model("LeadEvent", leadEventSchema);
