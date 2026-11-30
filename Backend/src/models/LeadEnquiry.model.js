import mongoose from "mongoose";

export const LEAD_ENQUIRY_TYPES = [
  "CONTACT",
  "TAXI",
  "TOUR",
  "VEHICLE",
  "BOOKING",
];

export const LEAD_ENQUIRY_STATUSES = [
  "NEW",
  "CONTACTED",
  "CONVERTED",
  "CLOSED",
];

const leadEnquirySchema = new mongoose.Schema(
  {
    enquiryType: {
      type: String,
      enum: LEAD_ENQUIRY_TYPES,
      default: "CONTACT",
      index: true,
    },
    sourcePage: { type: String, trim: true, default: "/" },
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    email: { type: String, trim: true, lowercase: true, default: "", maxlength: 150 },
    pickupLocation: { type: String, trim: true, default: "", maxlength: 200 },
    dropLocation: { type: String, trim: true, default: "", maxlength: 200 },
    travelDate: { type: String, trim: true, default: "", maxlength: 50 },
    vehicleType: { type: String, trim: true, default: "", maxlength: 100 },
    message: { type: String, trim: true, default: "", maxlength: 2000 },
    status: {
      type: String,
      enum: LEAD_ENQUIRY_STATUSES,
      default: "NEW",
      index: true,
    },
    adminNotes: { type: String, trim: true, default: "", maxlength: 1000 },
    ipAddress: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

leadEnquirySchema.index({ status: 1, createdAt: -1 });

export const LeadEnquiry = mongoose.model("LeadEnquiry", leadEnquirySchema);
