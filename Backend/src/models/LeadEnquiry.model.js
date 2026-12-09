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

export const LEAD_CATEGORIES = ["B2C", "B2B", "CORPORATE"];

export const LEAD_SERVICE_TYPES = [
  "TRANSFER",
  "TOUR_PACKAGE",
  "SIGHTSEEING",
  "GROUP_DEPARTURE",
  "OTHER",
];

export const LEAD_SOURCES = [
  "WEBSITE",
  "WEBSITE_B2B",
  "WALK_IN",
  "AGENCY",
  "WHATSAPP",
  "FACEBOOK",
  "INSTAGRAM",
  "PROPOSAL",
  "OTHER",
];

export const LEAD_STAGES = [
  "NEW",
  "CALL_BACK",
  "UNANSWERED",
  "NOT_REACHABLE",
  "WRONG_NUMBER",
  "CAN_NOT_BE_CONTACTED",
  "NOT_INTERESTED",
  "JUNK",
  "DUPLICATE",
  "PROPOSAL_SENT",
  "VERBAL_WON",
  "WON",
  "LOST",
];

const leadEnquirySchema = new mongoose.Schema(
  {
    enquiryType: {
      type: String,
      enum: LEAD_ENQUIRY_TYPES,
      default: "CONTACT",
      index: true,
    },
    leadCategory: {
      type: String,
      enum: LEAD_CATEGORIES,
      default: "B2C",
      index: true,
    },
    serviceType: {
      type: String,
      enum: LEAD_SERVICE_TYPES,
      default: "TRANSFER",
      index: true,
    },
    salutation: { type: String, trim: true, default: "", maxlength: 15 },
    sourcePage: { type: String, trim: true, default: "/" },
    leadSource: {
      type: String,
      enum: LEAD_SOURCES,
      default: "WEBSITE",
      index: true,
    },
    stage: {
      type: String,
      enum: LEAD_STAGES,
      default: "NEW",
      index: true,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    email: { type: String, trim: true, lowercase: true, default: "", maxlength: 150 },
    pickupLocation: { type: String, trim: true, default: "", maxlength: 200 },
    dropLocation: { type: String, trim: true, default: "", maxlength: 200 },
    travelDate: { type: String, trim: true, default: "", maxlength: 50 },
    vehicleType: { type: String, trim: true, default: "", maxlength: 100 },
    estimatedValue: { type: Number, min: 0, default: 0 },
    proposalAmount: { type: Number, min: 0, default: 0 },
    proposalSentAt: { type: Date, default: null },
    followUpDate: { type: Date, default: null, index: true },
    followUpNote: { type: String, trim: true, default: "", maxlength: 500 },
    message: { type: String, trim: true, default: "", maxlength: 2000 },
    status: {
      type: String,
      enum: LEAD_ENQUIRY_STATUSES,
      default: "NEW",
      index: true,
    },
    adminNotes: { type: String, trim: true, default: "", maxlength: 1000 },
    isArchived: { type: Boolean, default: false, index: true },
    ipAddress: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

leadEnquirySchema.index({ status: 1, createdAt: -1 });
leadEnquirySchema.index({ ownerId: 1, stage: 1, createdAt: -1 });

export const LeadEnquiry = mongoose.model("LeadEnquiry", leadEnquirySchema);
