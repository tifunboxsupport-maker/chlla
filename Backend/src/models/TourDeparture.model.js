import mongoose from "mongoose";

export const DEPARTURE_STATUSES = [
  "DRAFT",
  "UPCOMING",
  "OPEN",
  "LIMITED",
  "FULL",
  "CLOSED",
  "CANCELLED",
  "COMPLETED",
];

const tourDepartureSchema = new mongoose.Schema(
  {
    tourPackageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TourPackage",
      required: true,
      index: true,
    },
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SupplierProfile",
      required: true,
      index: true,
    },
    departureType: {
      type: String,
      enum: ["FIXED", "PRIVATE_CUSTOM"],
      default: "FIXED",
    },
    departureDate: { type: Date, required: true, index: true },
    returnDate: { type: Date, required: true },
    departureLocation: { type: String, trim: true, default: "" },
    reportingTime: { type: String, trim: true, default: "" },
    bookingOpenDate: { type: Date, default: null },
    bookingCutoffDate: { type: Date, required: true },
    departurePriceOverride: { type: Number, min: 0, default: null },
    minGroupSize: { type: Number, min: 1, default: 1 },
    maxGroupCapacity: { type: Number, min: 1, required: true },
    bookedCount: { type: Number, min: 0, default: 0 },
    remainingCapacity: { type: Number, min: 0, required: true },
    status: {
      type: String,
      enum: DEPARTURE_STATUSES,
      default: "OPEN",
      index: true,
    },
    notes: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

tourDepartureSchema.index({ tourPackageId: 1, departureDate: 1 });

export const TourDeparture = mongoose.model(
  "TourDeparture",
  tourDepartureSchema
);
