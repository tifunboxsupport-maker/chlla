import mongoose from "mongoose";

export const AVAILABILITY_RECORD_TYPES = [
  "BLOCK",
  "MAINTENANCE",
  "BOOKING",
  "HOLD",
];

export const AVAILABILITY_STATUSES = [
  "ACTIVE",
  "RELEASED",
  "EXPIRED",
  "CONFIRMED",
  "CANCELLED",
];

const vehicleAvailabilitySchema = new mongoose.Schema(
  {
    vehicleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      required: true,
      index: true,
    },
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SupplierProfile",
      required: true,
      index: true,
    },
    recordType: {
      type: String,
      enum: AVAILABILITY_RECORD_TYPES,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: AVAILABILITY_STATUSES,
      default: "ACTIVE",
      index: true,
    },
    startAt: {
      type: Date,
      required: true,
      index: true,
    },
    endAt: {
      type: Date,
      required: true,
      index: true,
    },
    reason: {
      type: String,
      trim: true,
      default: "",
      maxlength: 300,
    },
    expiresAt: {
      type: Date,
      default: null,
      index: true,
    },
    holdToken: {
      type: String,
      trim: true,
      default: null,
      index: true,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
      index: true,
    },
    isAdminOverride: {
      type: Boolean,
      default: false,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

vehicleAvailabilitySchema.index({
  vehicleId: 1,
  status: 1,
  startAt: 1,
  endAt: 1,
});
vehicleAvailabilitySchema.index({ bookingId: 1 });
vehicleAvailabilitySchema.index({ recordType: 1, status: 1, expiresAt: 1 });

export const VehicleAvailability = mongoose.model(
  "VehicleAvailability",
  vehicleAvailabilitySchema
);
