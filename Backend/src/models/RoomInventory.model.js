import mongoose from "mongoose";

const roomInventorySchema = new mongoose.Schema(
  {
    hotelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hotel",
      required: true,
      index: true,
    },
    roomTypeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RoomType",
      required: true,
      index: true,
    },
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SupplierProfile",
      required: true,
      index: true,
    },
    date: {
      type: Date,
      required: true,
      index: true,
    },
    totalRooms: { type: Number, required: true, min: 0 },
    bookedRooms: { type: Number, min: 0, default: 0 },
    blockedRooms: { type: Number, min: 0, default: 0 },
    availableRooms: { type: Number, required: true, min: 0 },
    priceOverride: { type: Number, min: 0, default: null },
    pricingTier: {
      type: String,
      enum: ["BASE", "WEEKEND", "SEASONAL", "HOLIDAY"],
      default: "BASE",
    },
    minStayNights: { type: Number, min: 1, default: 1 },
    maxStayNights: { type: Number, min: 1, default: 30 },
    closedToArrival: { type: Boolean, default: false },
    closedToDeparture: { type: Boolean, default: false },
    blockReason: { type: String, trim: true, default: "" },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

roomInventorySchema.index({ roomTypeId: 1, date: 1 }, { unique: true });

export const RoomInventory = mongoose.model(
  "RoomInventory",
  roomInventorySchema
);
