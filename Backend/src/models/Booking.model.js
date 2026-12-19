import mongoose from "mongoose";
import { PRICING_OPERATING_MODES } from "./VehiclePricing.model.js";
import { VEHICLE_SERVICE_TYPES } from "./Vehicle.model.js";

export const BOOKING_CATEGORIES = ["VEHICLE_RENTAL", "TOUR_PACKAGE"];
export const BOOKING_TYPES = [
  ...VEHICLE_SERVICE_TYPES,
  "SELF_DRIVE",
  "TOUR_PACKAGE",
];
export const BOOKING_SOURCES = ["B2C_WEB", "B2B_PORTAL", "ADMIN_PANEL"];
export const BOOKING_STATUSES = [
  "DRAFT",
  "PENDING_CONFIRMATION",
  "PENDING_PAYMENT",
  "CONFIRMED",
  "ASSIGNED",
  "DRIVER_ASSIGNED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLATION_REQUESTED",
  "CANCELLED",
  "REJECTED",
  "EXPIRED",
];
export const PAYMENT_STATUSES = [
  "UNPAID",
  "PENDING",
  "PARTIALLY_PAID",
  "PAID",
  "REFUND_PENDING",
  "REFUNDED",
];

const locationSubSchema = new mongoose.Schema(
  {
    address: { type: String, trim: true, default: "" },
    placeName: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, required: true },
    state: { type: String, trim: true, default: "" },
    country: { type: String, trim: true, default: "" },
    postalCode: { type: String, trim: true, default: "" },
    lat: { type: Number },
    lng: { type: Number },
    placeId: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    bookingReference: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    idempotencyKey: {
      type: String,
      trim: true,
      default: null,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    vehicleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      default: null,
      index: true,
    },
    tourPackageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TourPackage",
      default: null,
      index: true,
    },
    tourDepartureId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TourDeparture",
      default: null,
      index: true,
    },
    bookingCategory: {
      type: String,
      enum: BOOKING_CATEGORIES,
      default: "VEHICLE_RENTAL",
      index: true,
    },
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SupplierProfile",
      required: true,
      index: true,
    },
    driverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DriverProfile",
      default: null,
      index: true,
    },
    b2bAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "B2BAccount",
      default: null,
      index: true,
    },
    bookedByAgentUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    b2bCustomerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "B2BCustomer",
      default: null,
      index: true,
    },
    b2bSnapshot: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    companyBookingReference: { type: String, trim: true, default: "" },
    bookingSource: {
      type: String,
      enum: BOOKING_SOURCES,
      default: "B2C_WEB",
    },
    bookingType: {
      type: String,
      enum: BOOKING_TYPES,
      required: true,
      index: true,
    },
    serviceType: {
      type: String,
      enum: [...VEHICLE_SERVICE_TYPES, "TOUR_PACKAGE"],
      default: "OUTSTATION",
    },
    operatingMode: {
      type: String,
      enum: [...PRICING_OPERATING_MODES, "GUIDED_TOUR"],
      default: "WITH_DRIVER",
    },
    pickupLocation: {
      type: locationSubSchema,
      default: null,
    },
    dropLocation: {
      type: locationSubSchema,
      default: null,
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
    passengerCount: {
      type: Number,
      required: true,
      min: 1,
    },
    luggageCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    luggageNotes: { type: String, trim: true, default: "" },
    contactDetails: {
      fullName: { type: String, trim: true, required: true },
      email: { type: String, trim: true, lowercase: true, required: true },
      phone: { type: String, trim: true, required: true },
    },
    specialRequests: { type: String, trim: true, default: "", maxlength: 1000 },
    estimatedDistanceKm: { type: Number, min: 0, default: 0 },
    rentalDuration: {
      hours: { type: Number, min: 0, default: 0 },
      days: { type: Number, min: 0, default: 1 },
    },

    // Snapshots at booking time
    vehicleSnapshot: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    tourSnapshot: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    travellers: {
      adults: { type: Number, min: 0, default: 1 },
      children: { type: Number, min: 0, default: 0 },
      infants: { type: Number, min: 0, default: 0 },
      totalTravellers: { type: Number, min: 1, default: 1 },
      details: {
        type: [
          {
            fullName: { type: String, trim: true },
            age: { type: Number, min: 0, max: 120 },
            type: { type: String, enum: ["ADULT", "CHILD", "INFANT"], default: "ADULT" },
          },
        ],
        default: [],
      },
    },
    accommodationAllocation: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    tourOptions: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    pricingRuleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "VehiclePricing",
      default: null,
    },
    fareBreakdown: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    holdExpiresAt: {
      type: Date,
      default: null,
    },
    inventoryReleasedAt: {
      type: Date,
      default: null,
    },
    timeline: {
      type: [
        {
          eventType: { type: String, trim: true, required: true },
          previousValue: { type: String, trim: true, default: "" },
          newValue: { type: String, trim: true, default: "" },
          note: { type: String, trim: true, default: "" },
          actorId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
          },
          actorRole: { type: String, trim: true, default: "SYSTEM" },
          isInternal: { type: Boolean, default: false },
          createdAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    currency: { type: String, uppercase: true, default: "INR" },
    refundableDepositAmount: { type: Number, min: 0, default: 0 },
    couponSnapshot: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    totalEstimatedPayable: { type: Number, min: 0, required: true },
    paymentPlanMode: {
      type: String,
      enum: ["FULL", "INSTALLMENTS_3"],
      default: "FULL",
    },
    amountPaid: { type: Number, min: 0, default: 0 },
    amountRemaining: { type: Number, min: 0, default: 0 },
    installments: {
      type: [
        {
          termNumber: { type: Number, required: true, min: 1, max: 3 },
          code: { type: String, trim: true, required: true },
          label: { type: String, trim: true, required: true },
          stageNote: { type: String, trim: true, default: "" },
          percentage: { type: Number, min: 0, max: 100, required: true },
          amount: { type: Number, min: 0, required: true },
          status: {
            type: String,
            enum: ["PENDING", "PAID"],
            default: "PENDING",
          },
          paidAt: { type: Date, default: null },
          paymentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Payment",
            default: null,
          },
          transactionRef: { type: String, trim: true, default: "" },
        },
      ],
      default: [],
    },

    bookingStatus: {
      type: String,
      enum: BOOKING_STATUSES,
      default: "PENDING_CONFIRMATION",
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: "UNPAID",
      index: true,
    },
    availabilityHoldId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "VehicleAvailability",
      default: null,
    },
    cancellation: {
      requestedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
      requestedByRole: { type: String, trim: true, default: "" },
      reason: { type: String, trim: true, default: "" },
      cancelledAt: { type: Date, default: null },
      cancellationStatus: {
        type: String,
        enum: ["NONE", "REQUESTED", "APPROVED", "COMPLETED"],
        default: "NONE",
      },
      policyReference: { type: String, trim: true, default: "PENDING_CONFIG" },
      refundEligibilityNote: {
        type: String,
        trim: true,
        default: "Refund eligibility pending cancellation policy & payment evaluation",
      },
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
    statusHistory: {
      type: [
        {
          fromStatus: { type: String, trim: true },
          toStatus: { type: String, trim: true, required: true },
          reason: { type: String, trim: true, default: "" },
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

bookingSchema.index(
  { customerId: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: "string" } },
  }
);
bookingSchema.index({ createdAt: -1, bookingStatus: 1 });
bookingSchema.index({ bookingCategory: 1, createdAt: -1 });
bookingSchema.index({ customerId: 1, createdAt: -1 });
bookingSchema.index({ b2bAccountId: 1, createdAt: -1 });
bookingSchema.index({ bookingStatus: 1, holdExpiresAt: 1 });

export const Booking = mongoose.model("Booking", bookingSchema);
