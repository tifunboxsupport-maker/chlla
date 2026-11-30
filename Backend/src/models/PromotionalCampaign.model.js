import mongoose from "mongoose";

export const CAMPAIGN_STATUSES = [
  "DRAFT",
  "SCHEDULED",
  "ACTIVE",
  "PAUSED",
  "EXPIRED",
  "ARCHIVED",
];

export const CAMPAIGN_POSITIONS = [
  "HOME_HERO",
  "VEHICLE_SEARCH",
  "TOUR_CATALOG",
  "CHECKOUT_BANNER",
];

const promotionalCampaignSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    bannerImageUrl: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    startDate: {
      type: Date,
      required: true,
      index: true,
    },
    endDate: {
      type: Date,
      required: true,
      index: true,
    },
    eligibleBookingTypes: {
      type: [{ type: String, enum: ["VEHICLE_RENTAL", "TOUR_PACKAGE"] }],
      default: [],
    },
    eligibleVehicleCategoryIds: [
      { type: mongoose.Schema.Types.ObjectId, ref: "VehicleCategory" },
    ],
    eligibleTourPackageIds: [
      { type: mongoose.Schema.Types.ObjectId, ref: "TourPackage" },
    ],
    couponId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Coupon",
      default: null,
    },
    status: {
      type: String,
      enum: CAMPAIGN_STATUSES,
      default: "DRAFT",
      index: true,
    },
    displayPosition: {
      type: String,
      enum: CAMPAIGN_POSITIONS,
      default: "HOME_HERO",
    },
    landingUrl: {
      type: String,
      trim: true,
      default: "/tours",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

export const PromotionalCampaign = mongoose.model(
  "PromotionalCampaign",
  promotionalCampaignSchema
);
