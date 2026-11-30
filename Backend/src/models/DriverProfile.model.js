import mongoose from "mongoose";

export const DRIVER_VERIFICATION_STATUSES = [
  "PENDING_VERIFICATION",
  "VERIFIED",
  "REJECTED",
  "SUSPENDED",
  "DOCUMENT_EXPIRED",
];

export const DRIVER_AVAILABILITY_STATUSES = [
  "AVAILABLE",
  "UNAVAILABLE",
  "ON_TRIP",
  "INACTIVE",
];

const driverDocumentSubSchema = new mongoose.Schema(
  {
    docType: { type: String, trim: true, required: true },
    fileUrl: { type: String, trim: true, required: true },
    fileName: { type: String, trim: true, default: "" },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const verificationHistorySubSchema = new mongoose.Schema(
  {
    fromStatus: { type: String, trim: true },
    toStatus: { type: String, trim: true, required: true },
    remarks: { type: String, trim: true, default: "" },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const driverProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    profilePhoto: { type: String, trim: true, default: "" },
    dateOfBirth: { type: Date, default: null },
    address: { type: String, trim: true, default: "" },
    licenceNumber: {
      type: String,
      required: [true, "Driving licence number is required"],
      trim: true,
      uppercase: true,
      unique: true,
    },
    licenceIssuingState: { type: String, trim: true, default: "" },
    licenceIssueDate: { type: Date, default: null },
    licenceExpiryDate: {
      type: Date,
      required: [true, "Licence expiry date is required"],
    },
    driverCategories: {
      type: [{ type: String, trim: true }],
      default: [],
    },
    internalNotes: { type: String, trim: true, default: "" },
    licenceDocument: {
      fileUrl: { type: String, trim: true, default: "" },
      fileName: { type: String, trim: true, default: "" },
    },
    identityDocuments: {
      type: [driverDocumentSubSchema],
      default: [],
    },
    experienceYears: { type: Number, min: 0, max: 70, default: 0 },
    languagesSpoken: {
      type: [{ type: String, trim: true }],
      default: [],
    },
    emergencyContact: {
      name: { type: String, trim: true, default: "" },
      phone: { type: String, trim: true, default: "" },
      relationship: { type: String, trim: true, default: "" },
    },
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SupplierProfile",
      default: null,
      index: true,
    },
    verificationStatus: {
      type: String,
      enum: DRIVER_VERIFICATION_STATUSES,
      default: "PENDING_VERIFICATION",
      index: true,
    },
    availabilityStatus: {
      type: String,
      enum: DRIVER_AVAILABILITY_STATUSES,
      default: "INACTIVE",
      index: true,
    },
    verificationHistory: {
      type: [verificationHistorySubSchema],
      default: [],
    },
    adminRemarks: { type: String, trim: true, default: "" },
  },
  {
    timestamps: true,
  }
);

export const DriverProfile = mongoose.model(
  "DriverProfile",
  driverProfileSchema
);
