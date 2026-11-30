import mongoose from "mongoose";

export const FAQ_CATEGORIES = [
  "GENERAL",
  "TAXI",
  "AIRPORT",
  "OUTSTATION",
  "TOUR_PACKAGE",
  "TEMPO_TRAVELLER",
];

const faqItemSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true, maxlength: 300 },
    answer: { type: String, required: true, trim: true, maxlength: 2500 },
    category: {
      type: String,
      enum: FAQ_CATEGORIES,
      default: "GENERAL",
      index: true,
    },
    pageSlug: { type: String, trim: true, default: "home", index: true },
    displayOrder: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: true, index: true },
    includeInSchema: { type: Boolean, default: true },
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

export const FaqItem = mongoose.model("FaqItem", faqItemSchema);
