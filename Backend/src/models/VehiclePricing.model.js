import mongoose from "mongoose";
import { VEHICLE_SERVICE_TYPES } from "./Vehicle.model.js";

export const PRICING_OPERATING_MODES = ["WITH_DRIVER", "SELF_DRIVE"];
export const PRICING_TIERS = [
  "BASE",
  "WEEKEND",
  "HOLIDAY",
  "SEASONAL",
  "SPECIAL_EVENT",
  "PROMOTIONAL",
];
export const PRICING_APPROVAL_STATUSES = [
  "DRAFT",
  "PENDING_APPROVAL",
  "APPROVED",
  "REJECTED",
];

const localPackageSubSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, required: true },
    hours: { type: Number, min: 1, required: true },
    includedKm: { type: Number, min: 0, required: true },
    packageFare: { type: Number, min: 0, required: true },
  },
  { _id: true }
);

const extraCatalogSubSchema = new mongoose.Schema(
  {
    code: { type: String, trim: true, uppercase: true, required: true },
    name: { type: String, trim: true, required: true },
    chargeType: {
      type: String,
      enum: ["FLAT", "PER_DAY", "PER_HOUR"],
      default: "FLAT",
    },
    amount: { type: Number, min: 0, required: true },
  },
  { _id: true }
);

const vehiclePricingSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, default: "", maxlength: 150 },
    vehicleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      default: null,
      index: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "VehicleCategory",
      default: null,
      index: true,
    },
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SupplierProfile",
      default: null,
      index: true,
    },
    city: { type: String, trim: true, default: "", index: true },
    serviceType: {
      type: String,
      enum: VEHICLE_SERVICE_TYPES,
      required: true,
      index: true,
    },
    operatingMode: {
      type: String,
      enum: PRICING_OPERATING_MODES,
      required: true,
      index: true,
    },
    currency: { type: String, trim: true, uppercase: true, default: "INR" },
    pricingTier: {
      type: String,
      enum: PRICING_TIERS,
      default: "BASE",
      index: true,
    },
    priority: { type: Number, default: 0 },
    effectiveFrom: { type: Date, default: null, index: true },
    effectiveTo: { type: Date, default: null, index: true },
    applicableDays: {
      type: [{ type: Number, min: 0, max: 6 }],
      default: [],
    },

    // Rate components
    baseFare: { type: Number, min: 0, default: 0 },
    perKmRate: { type: Number, min: 0, default: 0 },
    minimumDistanceKm: { type: Number, min: 0, default: 0 },
    minimumDailyKm: { type: Number, min: 0, default: 0 },
    minimumFare: { type: Number, min: 0, default: 0 },
    includedKm: { type: Number, min: 0, default: 0 },
    extraKmCharge: { type: Number, min: 0, default: 0 },
    perHourRate: { type: Number, min: 0, default: 0 },
    minimumRentalHours: { type: Number, min: 0, default: 0 },
    perDayRate: { type: Number, min: 0, default: 0 },
    extraHourCharge: { type: Number, min: 0, default: 0 },
    localPackages: { type: [localPackageSubSchema], default: [] },

    // Allowances & extras
    driverAllowancePerDay: { type: Number, min: 0, default: 0 },
    nightAllowance: { type: Number, min: 0, default: 0 },
    waitingChargePerHour: { type: Number, min: 0, default: 0 },
    outstationAllowancePerDay: { type: Number, min: 0, default: 0 },
    securityDeposit: { type: Number, min: 0, default: 0 },
    additionalDriverCharge: { type: Number, min: 0, default: 0 },
    lateReturnChargePerHour: { type: Number, min: 0, default: 0 },
    extrasCatalog: { type: [extraCatalogSubSchema], default: [] },

    // Policies
    policies: {
      fuelPolicy: {
        type: String,
        enum: ["INCLUDED", "EXCLUDED", "FULL_TO_FULL"],
        default: "INCLUDED",
      },
      tollPolicy: {
        type: String,
        enum: ["INCLUDED", "EXCLUDED", "ACTUALS"],
        default: "EXCLUDED",
      },
      parkingPolicy: {
        type: String,
        enum: ["INCLUDED", "EXCLUDED", "ACTUALS"],
        default: "EXCLUDED",
      },
      stateTaxPolicy: {
        type: String,
        enum: ["INCLUDED", "EXCLUDED", "ACTUALS"],
        default: "EXCLUDED",
      },
    },

    // Configurable tax & discount
    taxConfig: {
      gstEnabled: { type: Boolean, default: false },
      gstPercentage: { type: Number, min: 0, max: 100, default: 0 },
      taxInclusive: { type: Boolean, default: false },
    },
    discountConfig: {
      discountType: {
        type: String,
        enum: ["NONE", "PERCENTAGE", "FLAT"],
        default: "NONE",
      },
      discountValue: { type: Number, min: 0, default: 0 },
    },

    approvalStatus: {
      type: String,
      enum: PRICING_APPROVAL_STATUSES,
      default: "APPROVED",
      index: true,
    },
    isActive: { type: Boolean, default: true, index: true },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    deletedAt: { type: Date, default: null, index: true },
  },
  { timestamps: true }
);

vehiclePricingSchema.index({
  serviceType: 1,
  operatingMode: 1,
  approvalStatus: 1,
  isActive: 1,
  deletedAt: 1,
});

export const VehiclePricing = mongoose.model(
  "VehiclePricing",
  vehiclePricingSchema
);
