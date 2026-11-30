import mongoose from "mongoose";

export const REVIEW_TARGET_TYPES = ["VEHICLE", "TOUR_PACKAGE", "HOTEL"];

export const REVIEW_MODERATION_STATUSES = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "HIDDEN",
  "FLAGGED",
];

const categoryRatingsSubSchema = new mongoose.Schema(
  {
    vehicleCondition: { type: Number, min: 1, max: 5 },
    cleanliness: { type: Number, min: 1, max: 5 },
    serviceQuality: { type: Number, min: 1, max: 5 },
    driverBehaviour: { type: Number, min: 1, max: 5 },
    punctuality: { type: Number, min: 1, max: 5 },
    tourOrganization: { type: Number, min: 1, max: 5 },
    transportation: { type: Number, min: 1, max: 5 },
    accommodationInTour: { type: Number, min: 1, max: 5 },
    itineraryQuality: { type: Number, min: 1, max: 5 },
    guideSupport: { type: Number, min: 1, max: 5 },
  },
  { _id: false }
);

const reviewSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      index: true,
    },
    bookingReference: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
      index: true,
    },
    bookingCategory: {
      type: String,
      enum: ["VEHICLE_RENTAL", "TOUR_PACKAGE"],
      default: "VEHICLE_RENTAL",
      index: true,
    },
    targetType: {
      type: String,
      enum: REVIEW_TARGET_TYPES,
      required: true,
      index: true,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    targetTitle: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      index: true,
    },
    categoryRatings: {
      type: categoryRatingsSubSchema,
      default: {},
    },
    title: {
      type: String,
      trim: true,
      maxlength: 150,
      default: "",
    },
    comment: {
      type: String,
      trim: true,
      maxlength: 2000,
      required: true,
    },
    attachments: {
      type: [
        {
          url: { type: String, trim: true, required: true, maxlength: 1000 },
          caption: { type: String, trim: true, maxlength: 200, default: "" },
        },
      ],
      default: [],
    },
    moderationStatus: {
      type: String,
      enum: REVIEW_MODERATION_STATUSES,
      default: "PENDING",
      index: true,
    },
    moderationReason: {
      type: String,
      trim: true,
      maxlength: 500,
      select: false,
      default: "",
    },
    moderationHistory: {
      type: [
        {
          fromStatus: { type: String, trim: true },
          toStatus: { type: String, trim: true, required: true },
          reason: { type: String, trim: true, default: "" },
          moderatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
          moderatedAt: { type: Date, default: Date.now },
        },
      ],
      select: false,
      default: [],
    },
    adminResponse: {
      text: { type: String, trim: true, maxlength: 1500, default: "" },
      respondedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
      respondedAt: { type: Date, default: null },
      editedAt: { type: Date, default: null },
    },
    editHistory: {
      type: [
        {
          previousRating: { type: Number },
          previousComment: { type: String },
          editedAt: { type: Date, default: Date.now },
        },
      ],
      select: false,
      default: [],
    },
    status: {
      type: String,
      enum: ["PUBLISHED", "HIDDEN"],
      default: "PUBLISHED",
    },
  },
  { timestamps: true }
);

reviewSchema.index(
  { userId: 1, bookingId: 1, targetType: 1, targetId: 1 },
  { unique: true }
);
reviewSchema.index({ targetType: 1, targetId: 1, moderationStatus: 1, createdAt: -1 });

export const Review = mongoose.model("Review", reviewSchema);
