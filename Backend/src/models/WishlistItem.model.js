import mongoose from "mongoose";

export const WISHLIST_ITEM_TYPES = [
  "VEHICLE",
  "HOTEL",
  "DESTINATION",
  "TOUR_PACKAGE",
];

const wishlistItemSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    itemType: {
      type: String,
      enum: WISHLIST_ITEM_TYPES,
      required: true,
      index: true,
    },
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    title: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },
    subtitle: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },
    imageUrl: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
  },
  { timestamps: true }
);

wishlistItemSchema.index(
  { userId: 1, itemType: 1, itemId: 1 },
  { unique: true }
);

export const WishlistItem = mongoose.model("WishlistItem", wishlistItemSchema);
