import mongoose from "mongoose";

const b2bCustomerSchema = new mongoose.Schema(
  {
    b2bAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "B2BAccount",
      required: true,
      index: true,
    },
    createdByUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    fullName: {
      type: String,
      required: [true, "Customer full name is required"],
      trim: true,
      maxlength: 120,
    },
    phone: {
      type: String,
      required: [true, "Customer phone number is required"],
      trim: true,
      maxlength: 20,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },
    address: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

b2bCustomerSchema.index({ b2bAccountId: 1, phone: 1 });
b2bCustomerSchema.index({ b2bAccountId: 1, fullName: 1 });

export const B2BCustomer = mongoose.model("B2BCustomer", b2bCustomerSchema);
