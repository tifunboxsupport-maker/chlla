import mongoose from "mongoose";

export const HOTEL_CATEGORIES = [
  "HOTEL",
  "RESORT",
  "BOUTIQUE",
  "HOMESTAY",
  "VILLA",
  "HOSTEL",
  "GUEST_HOUSE",
  "APART_HOTEL",
  "OTHER",
];

export const HOTEL_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "APPROVED",
  "REJECTED",
  "SUSPENDED",
  "INACTIVE",
];

const statusHistorySubSchema = new mongoose.Schema(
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

const hotelSchema = new mongoose.Schema(
  {
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SupplierProfile",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, "Hotel name is required"],
      trim: true,
      maxlength: 200,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    shortDescription: { type: String, trim: true, default: "", maxlength: 500 },
    description: { type: String, trim: true, default: "", maxlength: 5000 },
    category: {
      type: String,
      enum: HOTEL_CATEGORIES,
      default: "HOTEL",
      index: true,
    },
    starRating: { type: Number, min: 1, max: 5, default: 3, index: true },
    address: { type: String, trim: true, default: "" },
    city: { type: String, required: true, trim: true, index: true },
    state: { type: String, trim: true, default: "" },
    country: { type: String, trim: true, default: "India" },
    postalCode: { type: String, trim: true, default: "" },
    lat: { type: Number, min: -90, max: 90, default: null },
    lng: { type: Number, min: -180, max: 180, default: null },
    destinationRef: { type: String, trim: true, default: "", index: true },
    contactDetails: {
      type: {
        phone: { type: String, trim: true, default: "" },
        email: { type: String, trim: true, lowercase: true, default: "" },
        website: { type: String, trim: true, default: "" },
      },
      select: false,
      default: {},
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
    amenities: {
      type: [{ type: String, trim: true }],
      default: [],
      index: true,
    },
    checkInTime: { type: String, trim: true, default: "14:00" },
    checkOutTime: { type: String, trim: true, default: "11:00" },
    policies: { type: String, trim: true, default: "" },
    cancellationPolicy: { type: String, trim: true, default: "" },
    rules: { type: [{ type: String, trim: true }], default: [] },
    status: {
      type: String,
      enum: HOTEL_STATUSES,
      default: "DRAFT",
      index: true,
    },
    isActive: { type: Boolean, default: true, index: true },
    adminNotes: { type: String, trim: true, select: false, default: "" },
    statusHistory: {
      type: [statusHistorySubSchema],
      select: false,
      default: [],
    },
    seo: {
      title: { type: String, trim: true, default: "" },
      description: { type: String, trim: true, default: "" },
      keywords: { type: [{ type: String, trim: true }], default: [] },
    },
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
    deletedAt: { type: Date, default: null, index: true },
  },
  { timestamps: true }
);

hotelSchema.index({ status: 1, isActive: 1, deletedAt: 1, city: 1 });

export const Hotel = mongoose.model("Hotel", hotelSchema);
