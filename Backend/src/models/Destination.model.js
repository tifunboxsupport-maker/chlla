import mongoose from "mongoose";

export const DESTINATION_TYPES = [
  "CITY",
  "HILL_STATION",
  "BEACH",
  "ADVENTURE",
  "PILGRIMAGE",
  "HISTORICAL",
  "WILDLIFE",
  "INTERNATIONAL",
  "OTHER",
];

const destinationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 150 },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    shortDescription: { type: String, trim: true, default: "", maxlength: 500 },
    description: { type: String, trim: true, default: "", maxlength: 5000 },
    country: { type: String, required: true, trim: true, index: true },
    state: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, default: "", index: true },
    isInternational: { type: Boolean, default: false, index: true },
    destinationType: {
      type: String,
      enum: DESTINATION_TYPES,
      default: "CITY",
      index: true,
    },
    mainImage: { type: String, trim: true, default: "" },
    gallery: {
      type: [
        {
          url: { type: String, trim: true, required: true },
          caption: { type: String, trim: true, default: "" },
        },
      ],
      default: [],
    },
    popularAttractions: { type: [{ type: String, trim: true }], default: [] },
    bestTimeToVisit: { type: String, trim: true, default: "" },
    recommendedDuration: { type: String, trim: true, default: "" },
    weatherInfo: { type: String, trim: true, default: "" },
    localTravelInfo: { type: String, trim: true, default: "" },
    popularActivities: { type: [{ type: String, trim: true }], default: [] },
    travelTips: { type: [{ type: String, trim: true }], default: [] },
    seo: {
      title: { type: String, trim: true, default: "" },
      description: { type: String, trim: true, default: "" },
      keywords: { type: [{ type: String, trim: true }], default: [] },
    },
    isActive: { type: Boolean, default: true, index: true },
    isFeatured: { type: Boolean, default: false, index: true },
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
  },
  { timestamps: true }
);

export const Destination = mongoose.model("Destination", destinationSchema);
