import mongoose from "mongoose";

export const TICKET_CATEGORIES = [
  "BOOKING",
  "PAYMENT",
  "REFUND",
  "CANCELLATION",
  "VEHICLE",
  "DRIVER",
  "TOUR",
  "ACCOMMODATION",
  "TECHNICAL",
  "ACCOUNT",
  "GENERAL",
  "OTHER",
];

export const TICKET_STATUSES = [
  "OPEN",
  "ASSIGNED",
  "IN_PROGRESS",
  "WAITING_FOR_CUSTOMER",
  "RESOLVED",
  "CLOSED",
];

export const TICKET_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"];

const attachmentSchema = new mongoose.Schema(
  {
    fileName: { type: String, trim: true, required: true, maxlength: 200 },
    fileUrl: { type: String, trim: true, required: true, maxlength: 1000 },
    mimeType: { type: String, trim: true, maxlength: 100, default: "" },
  },
  { _id: false }
);

const ticketMessageSchema = new mongoose.Schema(
  {
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    senderType: {
      type: String,
      enum: ["CUSTOMER", "ADMIN", "SYSTEM"],
      required: true,
    },
    message: { type: String, trim: true, required: true, maxlength: 4000 },
    attachments: { type: [attachmentSchema], default: [] },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const supportTicketSchema = new mongoose.Schema(
  {
    ticketNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      default: null,
      index: true,
    },
    category: {
      type: String,
      enum: TICKET_CATEGORIES,
      default: "GENERAL",
      index: true,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000,
    },
    status: {
      type: String,
      enum: TICKET_STATUSES,
      default: "OPEN",
      index: true,
    },
    priority: {
      type: String,
      enum: TICKET_PRIORITIES,
      default: "MEDIUM",
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    attachments: {
      type: [attachmentSchema],
      default: [],
    },
    messages: {
      type: [ticketMessageSchema],
      default: [],
    },
    internalNotes: {
      type: [
        {
          note: { type: String, trim: true, required: true, maxlength: 2000 },
          addedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
          },
          addedAt: { type: Date, default: Date.now },
        },
      ],
      select: false,
      default: [],
    },
    lastReplyAt: {
      type: Date,
      default: Date.now,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    closedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

export const SupportTicket = mongoose.model(
  "SupportTicket",
  supportTicketSchema
);
