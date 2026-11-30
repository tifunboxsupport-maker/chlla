import mongoose from "mongoose";

export const ROOM_MEAL_PLANS = [
  "ROOM_ONLY",
  "BREAKFAST",
  "HALF_BOARD",
  "FULL_BOARD",
  "ALL_INCLUSIVE",
];

const mealPlanOptionSubSchema = new mongoose.Schema(
  {
    plan: { type: String, enum: ROOM_MEAL_PLANS, required: true },
    pricePerNight: { type: Number, min: 0, required: true },
  },
  { _id: false }
);

const roomTypeSchema = new mongoose.Schema(
  {
    hotelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hotel",
      required: true,
      index: true,
    },
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SupplierProfile",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, "Room type name is required"],
      trim: true,
      maxlength: 150,
    },
    description: { type: String, trim: true, default: "", maxlength: 2000 },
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
    maxAdults: { type: Number, required: true, min: 1, max: 20 },
    maxChildren: { type: Number, min: 0, max: 20, default: 0 },
    bedType: { type: String, trim: true, default: "Queen" },
    bedCount: { type: Number, min: 1, default: 1 },
    roomSizeSqFt: { type: Number, min: 0, default: 0 },
    facilities: { type: [{ type: String, trim: true }], default: [] },
    mealPlans: { type: [mealPlanOptionSubSchema], default: [] },
    smokingAllowed: { type: Boolean, default: false },
    basePricePerNight: { type: Number, required: true, min: 0 },
    extraAdultCharge: { type: Number, min: 0, default: 0 },
    extraChildCharge: { type: Number, min: 0, default: 0 },
    extraBedAvailable: { type: Boolean, default: false },
    extraBedCharge: { type: Number, min: 0, default: 0 },
    defaultTotalRooms: { type: Number, min: 0, default: 0 },
    cancellationPolicy: { type: String, trim: true, default: "" },
    taxConfig: {
      gstEnabled: { type: Boolean, default: false },
      gstPercentage: { type: Number, min: 0, max: 100, default: 0 },
    },
    additionalFeePerNight: { type: Number, min: 0, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
    deletedAt: { type: Date, default: null, index: true },
  },
  { timestamps: true }
);

export const RoomType = mongoose.model("RoomType", roomTypeSchema);
