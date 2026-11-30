import mongoose from "mongoose";

export const SUPPLIER_TYPES = [
  "VEHICLE_SUPPLIER",
  "HOTEL_SUPPLIER",
  "TOUR_OPERATOR",
  "TRAVEL_AGENCY",
  "MULTI_SERVICE_SUPPLIER",
];

export const SUPPLIER_VERIFICATION_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "APPROVED",
  "REJECTED",
  "SUSPENDED",
];

const documentSubSchema = new mongoose.Schema(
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

const supplierProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    businessName: {
      type: String,
      required: [true, "Business/legal name is required"],
      trim: true,
      maxlength: 200,
    },
    brandName: { type: String, trim: true, default: "", maxlength: 200 },
    supplierType: {
      type: String,
      enum: SUPPLIER_TYPES,
      required: [true, "Supplier type is required"],
      index: true,
    },
    contactPerson: { type: String, trim: true, required: true, maxlength: 120 },
    contactEmail: { type: String, trim: true, lowercase: true, default: "" },
    contactPhone: { type: String, trim: true, default: "" },
    businessAddress: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, default: "", index: true },
    state: { type: String, trim: true, default: "" },
    country: { type: String, trim: true, default: "" },
    gstNumber: { type: String, trim: true, uppercase: true, default: "", index: true },
    panNumber: { type: String, trim: true, uppercase: true, default: "" },
    businessRegistration: {
      registrationNumber: { type: String, trim: true, default: "" },
      registrationType: { type: String, trim: true, default: "" },
    },
    bankDetails: {
      type: {
        accountHolderName: { type: String, trim: true, default: "" },
        accountNumber: { type: String, trim: true, default: "" },
        ifscOrSwift: { type: String, trim: true, uppercase: true, default: "" },
        bankName: { type: String, trim: true, default: "" },
        branchName: { type: String, trim: true, default: "" },
        upiId: { type: String, trim: true, default: "" },
      },
      select: false,
      default: {},
    },
    businessDescription: { type: String, trim: true, default: "", maxlength: 2000 },
    documents: {
      type: [documentSubSchema],
      default: [],
    },
    verificationStatus: {
      type: String,
      enum: SUPPLIER_VERIFICATION_STATUSES,
      default: "DRAFT",
      index: true,
    },
    verificationHistory: {
      type: [verificationHistorySubSchema],
      default: [],
    },
    adminNotes: { type: String, trim: true, default: "" },
    accountStatus: {
      type: String,
      enum: ["active", "inactive", "suspended"],
      default: "active",
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

export const SupplierProfile = mongoose.model(
  "SupplierProfile",
  supplierProfileSchema
);
