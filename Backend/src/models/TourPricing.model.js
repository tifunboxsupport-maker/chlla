import mongoose from "mongoose";

const tourPricingSchema = new mongoose.Schema(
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
    currency: { type: String, uppercase: true, default: "INR" },
    pricingTier: {
      type: String,
      enum: ["BASE", "WEEKEND", "SEASONAL", "HOLIDAY", "DATE_SPECIFIC"],
      default: "BASE",
      index: true,
    },
    effectiveFrom: { type: Date, default: null },
    effectiveTo: { type: Date, default: null },
    applicableDays: { type: [{ type: Number, min: 0, max: 6 }], default: [] },
    adultPrice: { type: Number, required: true, min: 0 },
    childPrice: { type: Number, min: 0, default: 0 },
    infantPrice: { type: Number, min: 0, default: 0 },
    singlePersonPrice: { type: Number, min: 0, default: null },
    couplePrice: { type: Number, min: 0, default: null },
    groupPricePerPerson: { type: Number, min: 0, default: null },
    minGroupSizeForDiscount: { type: Number, min: 2, default: 6 },
    roomSharingOptions: {
      type: [
        {
          option: {
            type: String,
            enum: ["SINGLE", "TWIN", "TRIPLE", "QUAD"],
            required: true,
          },
          supplementPerPerson: { type: Number, min: 0, default: 0 },
        },
      ],
      default: [],
    },
    optionalActivities: {
      type: [
        {
          code: { type: String, trim: true, uppercase: true, required: true },
          name: { type: String, trim: true, required: true },
          pricePerPerson: { type: Number, min: 0, required: true },
        },
      ],
      default: [],
    },
    additionalFeePerPerson: { type: Number, min: 0, default: 0 },
    taxConfig: {
      gstEnabled: { type: Boolean, default: false },
      gstPercentage: { type: Number, min: 0, max: 100, default: 0 },
    },
    isActive: { type: Boolean, default: true, index: true },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

export const TourPricing = mongoose.model("TourPricing", tourPricingSchema);
