import mongoose from "mongoose";

export const ENQUIRY_STATUSES = [
  "NEW",
  "CONTACTED",
  "PROPOSAL_SENT",
  "NEGOTIATION",
  "CONVERTED",
  "CLOSED",
  "REJECTED",
];

const tourEnquirySchema = new mongoose.Schema(
  {
    enquiryRef: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    tourPackageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TourPackage",
      default: null,
      index: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    preferredDestination: { type: String, required: true, trim: true, maxlength: 200 },
    travelStartDate: { type: Date, default: null },
    travelEndDate: { type: Date, default: null },
    adults: { type: Number, min: 1, default: 2 },
    children: { type: Number, min: 0, default: 0 },
    infants: { type: Number, min: 0, default: 0 },
    preferredBudget: { type: Number, min: 0, default: null },
    hotelPreference: { type: String, trim: true, default: "" },
    transportPreference: { type: String, trim: true, default: "" },
    enquiryType: {
      type: String,
      enum: ["CUSTOM_TOUR", "GROUP_TOUR", "VEHICLE_RENTAL", "CORPORATE_TRAVEL", "GENERAL"],
      default: "CUSTOM_TOUR",
      index: true,
    },
    followUpDate: { type: Date, default: null },
    travelRequirements: { type: String, trim: true, default: "", maxlength: 1000 },
    message: { type: String, trim: true, default: "", maxlength: 2000 },
    status: {
      type: String,
      enum: ENQUIRY_STATUSES,
      default: "NEW",
      index: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    internalNotes: {
      type: [
        {
          note: { type: String, trim: true, required: true },
          addedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
          },
          addedAt: { type: Date, default: Date.now },
        },
      ],
      select: false,
      default: [],
    },
    history: {
      type: [
        {
          fromStatus: { type: String, trim: true },
          toStatus: { type: String, trim: true, required: true },
          remarks: { type: String, trim: true, default: "" },
          changedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
          },
          changedAt: { type: Date, default: Date.now },
        },
      ],
      select: false,
      default: [],
    },
  },
  { timestamps: true }
);

export const TourEnquiry = mongoose.model("TourEnquiry", tourEnquirySchema);
