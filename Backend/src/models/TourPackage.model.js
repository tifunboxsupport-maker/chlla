import mongoose from "mongoose";

export const TOUR_CLASSIFICATIONS = ["DOMESTIC", "INTERNATIONAL"];
export const TOUR_APPROVAL_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "APPROVED",
  "REJECTED",
];
export const TOUR_PUBLICATION_STATUSES = [
  "UNPUBLISHED",
  "PUBLISHED",
  "SUSPENDED",
];

const itineraryDaySubSchema = new mongoose.Schema(
  {
    dayNumber: { type: Number, required: true, min: 1 },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, default: "", maxlength: 3000 },
    startingLocation: { type: String, trim: true, default: "" },
    endingLocation: { type: String, trim: true, default: "" },
    activities: { type: [{ type: String, trim: true }], default: [] },
    activityItems: {
      type: [
        {
          title: { type: String, trim: true, required: true },
          time: { type: String, trim: true, default: "" },
          description: { type: String, trim: true, default: "" },
          sightseeingId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "SightseeingLocation",
            default: null,
          },
        },
      ],
      default: [],
    },
    sightseeingIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "SightseeingLocation",
      },
    ],
    sightseeingPlaces: { type: [{ type: String, trim: true }], default: [] },
    inclusions: { type: [{ type: String, trim: true }], default: [] },
    exclusions: { type: [{ type: String, trim: true }], default: [] },
    approximateTimings: { type: String, trim: true, default: "" },
    mealsIncluded: { type: [{ type: String, trim: true }], default: [] },
    hotelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hotel",
      default: null,
    },
    accommodationNote: { type: String, trim: true, default: "" },
    vehicleCategoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "VehicleCategory",
      default: null,
    },
    transportNote: { type: String, trim: true, default: "" },
    images: { type: [{ type: String, trim: true }], default: [] },
    specialInstructions: { type: String, trim: true, default: "" },
  },
  { _id: true }
);

const tourPackageSchema = new mongoose.Schema(
  {
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SupplierProfile",
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 200 },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    shortDescription: { type: String, trim: true, default: "", maxlength: 500 },
    description: { type: String, trim: true, default: "", maxlength: 5000 },
    destinationIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Destination",
        index: true,
      },
    ],
    classification: {
      type: String,
      enum: TOUR_CLASSIFICATIONS,
      required: true,
      default: "DOMESTIC",
      index: true,
    },
    startingLocation: { type: String, trim: true, required: true },
    endingLocation: { type: String, trim: true, required: true },
    durationDays: { type: Number, required: true, min: 1 },
    durationNights: { type: Number, required: true, min: 0 },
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
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TourCategory",
      required: true,
      index: true,
    },
    highlights: { type: [{ type: String, trim: true }], default: [] },
    inclusions: { type: [{ type: String, trim: true }], default: [] },
    exclusions: { type: [{ type: String, trim: true }], default: [] },
    importantInfo: { type: [{ type: String, trim: true }], default: [] },
    termsAndConditions: { type: String, trim: true, default: "" },
    cancellationPolicy: { type: String, trim: true, default: "" },
    bookingInstructions: { type: String, trim: true, default: "" },

    // Platform inventory links (or clearly marked external service info)
    linkedHotels: {
      type: [
        {
          hotelId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Hotel",
            default: null,
          },
          roomTypeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "RoomType",
            default: null,
          },
          destinationName: { type: String, trim: true, default: "" },
          startDay: { type: Number, min: 1, default: 1 },
          endDay: { type: Number, min: 1, default: 2 },
          nights: { type: Number, min: 1, default: 1 },
          roomQuantity: { type: Number, min: 1, default: 1 },
          maxOccupancy: { type: Number, min: 1, default: 2 },
          bedConfiguration: { type: String, trim: true, default: "" },
          mealPlan: {
            type: String,
            enum: ["ROOM_ONLY", "BREAKFAST", "HALF_BOARD", "FULL_BOARD"],
            default: "BREAKFAST",
          },
          additionalPersonCharge: { type: Number, min: 0, default: 0 },
          isOptionalUpgrade: { type: Boolean, default: false },
          upgradePrice: { type: Number, min: 0, default: 0 },
          isExternal: { type: Boolean, default: false },
          externalHotelName: { type: String, trim: true, default: "" },
          instructions: { type: String, trim: true, default: "" },
        },
      ],
      default: [],
    },
    linkedTransport: {
      type: [
        {
          vehicleId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Vehicle",
            default: null,
          },
          vehicleCategoryId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "VehicleCategory",
            default: null,
          },
          pickupLocation: { type: String, trim: true, default: "" },
          dropLocation: { type: String, trim: true, default: "" },
          serviceDescription: { type: String, trim: true, default: "" },
          isOptionalUpgrade: { type: Boolean, default: false },
          upgradePrice: { type: Number, min: 0, default: 0 },
          externalTransportName: { type: String, trim: true, default: "" },
        },
      ],
      default: [],
    },

    itinerary: { type: [itineraryDaySubSchema], default: [] },

    accommodationOptions: {
      type: [
        {
          accommodationCategoryId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "AccommodationCategory",
            required: true,
          },
          roomCategoryIds: [
            {
              type: mongoose.Schema.Types.ObjectId,
              ref: "RoomCategory",
            },
          ],
          defaultRoomCategoryId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "RoomCategory",
            default: null,
          },
          additionalPrice: { type: Number, min: 0, default: 0 },
          pricingUnit: {
            type: String,
            enum: ["PER_PERSON", "PER_ROOM", "PER_VEHICLE", "PER_DAY", "PER_BOOKING"],
            default: "PER_BOOKING",
          },
          isDefault: { type: Boolean, default: false },
          isEnabled: { type: Boolean, default: true },
          notes: { type: String, trim: true, default: "" },
        },
      ],
      default: [],
    },
    roomCategoryOverrides: {
      type: [
        {
          roomCategoryId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "RoomCategory",
            required: true,
          },
          additionalPrice: { type: Number, min: 0, default: 0 },
          pricingUnit: {
            type: String,
            enum: ["PER_PERSON", "PER_ROOM", "PER_VEHICLE", "PER_DAY", "PER_BOOKING"],
            default: "PER_BOOKING",
          },
          isEnabled: { type: Boolean, default: true },
        },
      ],
      default: [],
    },

    approvalStatus: {
      type: String,
      enum: TOUR_APPROVAL_STATUSES,
      default: "DRAFT",
      index: true,
    },
    publicationStatus: {
      type: String,
      enum: TOUR_PUBLICATION_STATUSES,
      default: "UNPUBLISHED",
      index: true,
    },
    isFeatured: { type: Boolean, default: false, index: true },
    seo: {
      title: { type: String, trim: true, default: "" },
      description: { type: String, trim: true, default: "" },
      keywords: { type: [{ type: String, trim: true }], default: [] },
    },
    adminRemarks: { type: String, trim: true, select: false, default: "" },
    statusHistory: {
      type: [
        {
          fromStatus: { type: String, trim: true },
          toStatus: { type: String, trim: true, required: true },
          remarks: { type: String, trim: true, default: "" },
          changedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
          },
          changedAt: { type: Date, default: Date.now },
        },
      ],
      select: false,
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    deletedAt: { type: Date, default: null, index: true },
    b2bCommissionConfig: {
      commissionType: {
        type: String,
        enum: ["PERCENTAGE", "FLAT"],
        default: "PERCENTAGE",
      },
      commissionValue: { type: Number, min: 0, default: 0 },
    },
  },
  { timestamps: true }
);

tourPackageSchema.index({
  approvalStatus: 1,
  publicationStatus: 1,
  deletedAt: 1,
  classification: 1,
});

export const TourPackage = mongoose.model("TourPackage", tourPackageSchema);
