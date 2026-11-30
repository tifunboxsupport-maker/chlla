import mongoose from "mongoose";

export const B2B_BUSINESS_TYPES = [
  "TRAVEL_AGENCY",
  "CORPORATE",
  "TOUR_OPERATOR_RESELLER",
  "OTHER_BUSINESS",
];

export const B2B_VERIFICATION_STATUSES = [
  "PENDING",
  "PENDING_APPROVAL",
  "UNDER_REVIEW",
  "APPROVED",
  "REJECTED",
  "SUSPENDED",
  "INACTIVE",
];

export const B2B_PRICING_PLANS = [
  "STANDARD",
  "SILVER",
  "GOLD",
  "PLATINUM",
  "CUSTOM",
];

export const B2B_COMMISSION_METHODS = ["FIXED", "MARGIN"];

const b2bDocumentSubSchema = new mongoose.Schema(
  {
    docType: { type: String, trim: true, required: true },
    fileUrl: { type: String, trim: true, required: true },
    fileName: { type: String, trim: true, default: "" },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const verificationHistorySubSchema = new mongoose.Schema(
  {
    fromStatus: { type: String, trim: true },
    toStatus: { type: String, trim: true, required: true },
    remarks: { type: String, trim: true, default: "" },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const b2bAccountSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    businessName: {
      type: String,
      required: [true, "Business name is required"],
      trim: true,
      maxlength: 200,
    },
    businessType: {
      type: String,
      enum: B2B_BUSINESS_TYPES,
      required: [true, "Business type is required"],
      index: true,
    },
    contactPerson: { type: String, trim: true, required: true, maxlength: 120 },
    contactEmail: { type: String, trim: true, lowercase: true, default: "" },
    contactPhone: { type: String, trim: true, default: "" },
    registeredAddress: { type: String, trim: true, default: "" },
    gstNumber: { type: String, trim: true, uppercase: true, default: "", index: true },
    panNumber: { type: String, trim: true, uppercase: true, default: "" },
    businessDocuments: {
      type: [b2bDocumentSubSchema],
      default: [],
    },
    verificationStatus: {
      type: String,
      enum: B2B_VERIFICATION_STATUSES,
      default: "PENDING",
      index: true,
    },
    accountManagerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    negotiatedPricingEligible: { type: Boolean, default: false },
    creditFacilityEligible: { type: Boolean, default: false },
    creditLimit: { type: Number, min: 0, default: 0 },
    availableCredit: { type: Number, min: 0, default: 0 },
    paymentTerms: {
      type: String,
      enum: ["PREPAID", "NET_7", "NET_15", "NET_30"],
      default: "PREPAID",
    },
    permissions: {
      canSetSellingPrice: { type: Boolean, default: true },
      canUseNegotiatedRates: { type: Boolean, default: true },
      canRequestCredit: { type: Boolean, default: false },
      canRequestPayout: { type: Boolean, default: true },
      canBookWithoutFullPayment: { type: Boolean, default: false },
    },
    sellingPriceLimits: {
      minMarkupPercent: { type: Number, min: 0, default: 0 },
      maxMarkupPercent: { type: Number, min: 0, default: 100 },
    },
    pricingPlan: {
      type: String,
      enum: B2B_PRICING_PLANS,
      default: "STANDARD",
      index: true,
    },
    commissionMethod: {
      type: String,
      enum: B2B_COMMISSION_METHODS,
      default: "FIXED",
    },
    pricingPlan: {
      type: String,
      enum: B2B_PRICING_PLANS,
      default: "STANDARD",
      index: true,
    },
    commissionMethod: {
      type: String,
      enum: B2B_COMMISSION_METHODS,
      default: "FIXED",
    },
    commissionConfig: {
      commissionType: {
        type: String,
        enum: ["PERCENTAGE", "FLAT"],
        default: "PERCENTAGE",
      },
      commissionValue: { type: Number, min: 0, default: 0 },
    },
    minPayoutAmount: { type: Number, min: 0, default: 1000 },
    walletBalance: { type: Number, min: 0, default: 0 },
    walletTransactions: {
      type: [
        {
          type: { type: String, enum: ["CREDIT", "DEBIT"], required: true },
          amount: { type: Number, min: 0, required: true },
          reason: { type: String, trim: true, default: "" },
          bookingId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Booking",
            default: null,
          },
          bookingReference: { type: String, trim: true, default: "" },
          createdAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    bankDetails: {
      type: {
        accountHolderName: { type: String, trim: true, default: "" },
        accountNumber: { type: String, trim: true, default: "" },
        ifscCode: { type: String, trim: true, uppercase: true, default: "" },
        bankName: { type: String, trim: true, default: "" },
        branchName: { type: String, trim: true, default: "" },
        upiId: { type: String, trim: true, default: "" },
      },
      select: false,
      default: {},
    },
    accountStatus: {
      type: String,
      enum: ["active", "inactive", "suspended"],
      default: "active",
      index: true,
    },
    verificationHistory: {
      type: [verificationHistorySubSchema],
      default: [],
    },
    adminNotes: { type: String, trim: true, default: "" },
  },
  {
    timestamps: true,
  }
);

export const B2BAccount = mongoose.model("B2BAccount", b2bAccountSchema);
