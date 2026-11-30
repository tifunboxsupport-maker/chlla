import mongoose from "mongoose";

const addressSubSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, maxlength: 60, default: "Home" },
    addressLine: { type: String, trim: true, required: true, maxlength: 300 },
    city: { type: String, trim: true, maxlength: 100 },
    state: { type: String, trim: true, maxlength: 100 },
    country: { type: String, trim: true, maxlength: 100 },
    postalCode: { type: String, trim: true, maxlength: 20 },
    isDefault: { type: Boolean, default: false },
  },
  { _id: true }
);

const pickupLocationSubSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, maxlength: 60, required: true },
    address: { type: String, trim: true, maxlength: 300, required: true },
    city: { type: String, trim: true, maxlength: 100 },
    lat: { type: Number },
    lng: { type: Number },
  },
  { _id: true }
);

const customerProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    profilePhoto: { type: String, trim: true, default: "" },
    dateOfBirth: { type: Date, default: null },
    gender: {
      type: String,
      enum: ["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"],
      default: "PREFER_NOT_TO_SAY",
    },
    address: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, default: "", index: true },
    state: { type: String, trim: true, default: "" },
    country: { type: String, trim: true, default: "" },
    postalCode: { type: String, trim: true, default: "" },
    emergencyContact: {
      name: { type: String, trim: true, default: "" },
      phone: { type: String, trim: true, default: "" },
      relationship: { type: String, trim: true, default: "" },
    },
    savedPickupLocations: {
      type: [pickupLocationSubSchema],
      default: [],
    },
    savedAddresses: {
      type: [addressSubSchema],
      default: [],
    },
    gstDetails: {
      gstNumber: { type: String, trim: true, uppercase: true, default: "" },
      companyName: { type: String, trim: true, default: "" },
    },
    preferences: {
      preferredLanguage: { type: String, trim: true, default: "en" },
      preferredCurrency: { type: String, trim: true, uppercase: true, default: "INR" },
      marketingOptIn: { type: Boolean, default: false },
      notificationPreferences: {
        pushEnabled: { type: Boolean, default: true },
        emailEnabled: { type: Boolean, default: true },
        smsEnabled: { type: Boolean, default: false },
        whatsappEnabled: { type: Boolean, default: false },
        essentialUpdates: { type: Boolean, default: true },
        promotionalUpdates: { type: Boolean, default: false },
      },
    },
    accountDeletionRequestedAt: { type: Date, default: null },
    accountDeletionReason: { type: String, trim: true, maxlength: 500, default: "" },
  },
  {
    timestamps: true,
  }
);

export const CustomerProfile = mongoose.model(
  "CustomerProfile",
  customerProfileSchema
);
