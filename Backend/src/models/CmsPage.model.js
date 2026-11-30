import mongoose from "mongoose";

export const CMS_PAGE_TYPES = [
  "HOME",
  "SERVICE",
  "DESTINATION",
  "POLICY",
  "CONTACT",
  "ABOUT",
  "CUSTOM",
];

export const CMS_PAGE_STATUSES = [
  "DRAFT",
  "PUBLISHED",
  "SCHEDULED",
  "UNPUBLISHED",
];

const contentSectionSchema = new mongoose.Schema(
  {
    heading: { type: String, trim: true, default: "", maxlength: 200 },
    body: { type: String, trim: true, default: "", maxlength: 10000 },
    imageUrl: { type: String, trim: true, default: "" },
    imageAlt: { type: String, trim: true, default: "", maxlength: 200 },
  },
  { _id: false }
);

const faqSubSchema = new mongoose.Schema(
  {
    question: { type: String, trim: true, required: true, maxlength: 300 },
    answer: { type: String, trim: true, required: true, maxlength: 2000 },
  },
  { _id: false }
);

const linkSubSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, required: true, maxlength: 120 },
    to: { type: String, trim: true, required: true, maxlength: 200 },
  },
  { _id: false }
);

const cmsPageSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    pageType: {
      type: String,
      enum: CMS_PAGE_TYPES,
      default: "SERVICE",
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    h1: { type: String, trim: true, default: "", maxlength: 220 },
    subtitle: { type: String, trim: true, default: "", maxlength: 500 },
    heroImage: { type: String, trim: true, default: "" },
    heroImageAlt: { type: String, trim: true, default: "", maxlength: 200 },
    contentSections: { type: [contentSectionSchema], default: [] },
    highlights: { type: [{ type: String, trim: true }], default: [] },
    vehicleCategories: { type: [{ type: String, trim: true }], default: [] },
    routeInfo: {
      origin: { type: String, trim: true, default: "" },
      destination: { type: String, trim: true, default: "" },
      distanceNote: { type: String, trim: true, default: "" },
      travelTimeNote: { type: String, trim: true, default: "" },
    },
    faqs: { type: [faqSubSchema], default: [] },
    internalLinks: { type: [linkSubSchema], default: [] },
    targetKeywords: { type: [{ type: String, trim: true }], default: [] },
    seo: {
      title: { type: String, trim: true, default: "", maxlength: 160 },
      description: { type: String, trim: true, default: "", maxlength: 320 },
      canonicalUrl: { type: String, trim: true, default: "" },
      ogImage: { type: String, trim: true, default: "" },
      noIndex: { type: Boolean, default: false },
    },
    status: {
      type: String,
      enum: CMS_PAGE_STATUSES,
      default: "DRAFT",
      index: true,
    },
    scheduledPublishAt: { type: Date, default: null },
    publishedAt: { type: Date, default: null },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

export const CmsPage = mongoose.model("CmsPage", cmsPageSchema);
