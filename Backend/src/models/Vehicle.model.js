import mongoose from "mongoose";
import { CATEGORY_VEHICLE_TYPES } from "./VehicleCategory.model.js";

export const VEHICLE_TRANSMISSION_TYPES = ["MANUAL", "AUTOMATIC", "AMT", "CVT"];
export const VEHICLE_FUEL_TYPES = [
  "PETROL",
  "DIESEL",
  "CNG",
  "ELECTRIC",
  "HYBRID",
];
export const VEHICLE_OPERATING_MODES = ["WITH_DRIVER", "SELF_DRIVE", "BOTH"];
export const VEHICLE_SERVICE_TYPES = [
  "ONE_WAY",
  "ROUND_TRIP",
  "LOCAL_RENTAL",
  "AIRPORT_TRANSFER",
  "OUTSTATION",
  "HOURLY_RENTAL",
  "DAILY_RENTAL",
  "MULTI_DAY_RENTAL",
];
export const VEHICLE_VERIFICATION_STATUSES = [
  "PENDING",
  "UNDER_REVIEW",
  "VERIFIED",
  "REJECTED",
];
export const VEHICLE_OPERATIONAL_STATUSES = [
  "ACTIVE",
  "INACTIVE",
  "MAINTENANCE",
  "SUSPENDED",
];
export const VEHICLE_DOCUMENT_TYPES = [
  "RC",
  "INSURANCE",
  "PERMIT",
  "FITNESS",
  "POLLUTION",
  "OTHER",
];

const vehicleDocumentSubSchema = new mongoose.Schema(
  {
    docType: {
      type: String,
      enum: VEHICLE_DOCUMENT_TYPES,
      required: true,
    },
    fileRef: { type: String, trim: true, required: true },
    mimeType: { type: String, trim: true, default: "" },
    issueDate: { type: Date, default: null },
    expiryDate: { type: Date, default: null },
    verificationStatus: {
      type: String,
      enum: ["PENDING", "VERIFIED", "REJECTED"],
      default: "PENDING",
    },
    adminRemarks: { type: String, trim: true, default: "" },
  },
  { _id: true, timestamps: true }
);

const driverAssignmentHistorySubSchema = new mongoose.Schema(
  {
    driverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DriverProfile",
      required: true,
    },
    assignedAt: { type: Date, default: Date.now },
    unassignedAt: { type: Date, default: null },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    unassignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    notes: { type: String, trim: true, default: "" },
  },
  { _id: true }
);

const verificationHistorySubSchema = new mongoose.Schema(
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
  { _id: true }
);

const vehicleSchema = new mongoose.Schema(
  {
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SupplierProfile",
      required: true,
      index: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "VehicleCategory",
      required: true,
      index: true,
    },
    vehicleName: {
      type: String,
      required: [true, "Vehicle name is required"],
      trim: true,
      maxlength: 150,
    },
    brand: { type: String, required: true, trim: true, maxlength: 80 },
    model: { type: String, required: true, trim: true, maxlength: 80 },
    manufacturingYear: {
      type: Number,
      required: true,
      min: 1980,
      max: 2100,
    },
    registrationNumber: {
      type: String,
      required: [true, "Registration number is required"],
      unique: true,
      uppercase: true,
      trim: true,
    },
    vehicleType: {
      type: String,
      enum: CATEGORY_VEHICLE_TYPES,
      required: true,
      index: true,
    },
    transmissionType: {
      type: String,
      enum: VEHICLE_TRANSMISSION_TYPES,
      required: true,
      index: true,
    },
    fuelType: {
      type: String,
      enum: VEHICLE_FUEL_TYPES,
      required: true,
      index: true,
    },
    seatingCapacity: {
      type: Number,
      required: true,
      min: 1,
      max: 100,
      index: true,
    },
    luggageCapacity: {
      type: Number,
      min: 0,
      default: 2,
    },
    acAvailable: {
      type: Boolean,
      default: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: 2000,
    },
    images: {
      type: [
        {
          url: { type: String, trim: true, required: true },
          caption: { type: String, trim: true, default: "" },
          isPrimary: { type: Boolean, default: false },
        },
      ],
      default: [],
    },
    features: {
      type: [{ type: String, trim: true }],
      default: [],
      index: true,
    },
    operatingMode: {
      type: String,
      enum: VEHICLE_OPERATING_MODES,
      required: true,
      index: true,
    },
    serviceTypes: {
      type: [
        {
          type: String,
          enum: VEHICLE_SERVICE_TYPES,
        },
      ],
      default: [],
      index: true,
    },
    city: {
      type: String,
      required: [true, "Operating city is required"],
      trim: true,
      index: true,
    },
    operatingLocations: {
      type: [{ type: String, trim: true }],
      default: [],
    },
    assignedDriverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DriverProfile",
      default: null,
      index: true,
    },
    driverAssignmentHistory: {
      type: [driverAssignmentHistorySubSchema],
      select: false,
      default: [],
    },
    compliance: {
      type: {
        rcNumber: { type: String, trim: true, uppercase: true, default: "" },
        insuranceNumber: { type: String, trim: true, default: "" },
        insuranceExpiry: { type: Date, default: null },
        permitNumber: { type: String, trim: true, default: "" },
        permitExpiry: { type: Date, default: null },
        fitnessNumber: { type: String, trim: true, default: "" },
        fitnessExpiry: { type: Date, default: null },
        pollutionNumber: { type: String, trim: true, default: "" },
        pollutionExpiry: { type: Date, default: null },
      },
      select: false,
      default: {},
    },
    documents: {
      type: [vehicleDocumentSubSchema],
      select: false,
      default: [],
    },
    verificationStatus: {
      type: String,
      enum: VEHICLE_VERIFICATION_STATUSES,
      default: "PENDING",
      index: true,
    },
    operationalStatus: {
      type: String,
      enum: VEHICLE_OPERATIONAL_STATUSES,
      default: "INACTIVE",
      index: true,
    },
    adminRemarks: {
      type: String,
      trim: true,
      select: false,
      default: "",
    },
    verificationHistory: {
      type: [verificationHistorySubSchema],
      select: false,
      default: [],
    },
    deletedAt: {
      type: Date,
      default: null,
      index: true,
    },
    b2bCommissionConfig: {
      commissionType: {
        type: String,
        enum: ["PERCENTAGE", "FLAT"],
        default: "PERCENTAGE",
      },
      commissionValue: { type: Number, min: 0, default: 0 },
    },
    availabilityLockUntil: {
      type: Date,
      default: null,
      select: false,
    },
    availabilityLockId: {
      type: String,
      default: null,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

vehicleSchema.index({
  verificationStatus: 1,
  operationalStatus: 1,
  deletedAt: 1,
  city: 1,
});

export const Vehicle = mongoose.model("Vehicle", vehicleSchema);
