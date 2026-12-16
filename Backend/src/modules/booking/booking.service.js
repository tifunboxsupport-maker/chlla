import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import {
  ActivityLog,
  B2BAccount,
  Booking,
  DriverProfile,
  Hotel,
  Payment,
  Refund,
  RoomInventory,
  RoomType,
  SupplierProfile,
  TourDeparture,
  TourPackage,
  User,
  Vehicle,
  VehicleAvailability,
} from "../../models/index.js";
import { ApiError } from "../../utils/ApiError.js";
import { notificationService } from "../../utils/notifications.js";
import { withOptionalTransaction } from "../../utils/transaction.js";
import {
  expireStaleHolds,
  withVehicleLock,
} from "../availability/availability.service.js";
import { calculateVehicleFareEstimate } from "../pricing/pricing.engine.js";
import {
  releaseCouponRedemption,
  reserveCouponForBooking,
  validateAndCalculateCoupon,
} from "../promotion/promotion.service.js";
import { calculateTourPriceEstimate } from "../tour/tourPricing.engine.js";

const VALID_TRANSITIONS = {
  DRAFT: ["PENDING_CONFIRMATION", "CANCELLED", "EXPIRED"],
  PENDING_CONFIRMATION: [
    "PENDING_PAYMENT",
    "CONFIRMED",
    "CANCELLATION_REQUESTED",
    "REJECTED",
    "CANCELLED",
    "EXPIRED",
  ],
  PENDING_PAYMENT: [
    "CONFIRMED",
    "CANCELLATION_REQUESTED",
    "CANCELLED",
    "EXPIRED",
  ],
  CONFIRMED: [
    "ASSIGNED",
    "DRIVER_ASSIGNED",
    "IN_PROGRESS",
    "CANCELLATION_REQUESTED",
    "CANCELLED",
  ],
  ASSIGNED: [
    "DRIVER_ASSIGNED",
    "IN_PROGRESS",
    "CANCELLATION_REQUESTED",
    "CANCELLED",
  ],
  DRIVER_ASSIGNED: ["IN_PROGRESS", "CANCELLATION_REQUESTED", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED", "CANCELLATION_REQUESTED", "CANCELLED"],
  CANCELLATION_REQUESTED: ["CANCELLED", "CONFIRMED", "REJECTED"],
  COMPLETED: [],
  CANCELLED: [],
  REJECTED: [],
  EXPIRED: [],
};

const pushTimelineEvent = (
  booking,
  { eventType, previousValue = "", newValue = "", note = "", actorUser = null, isInternal = false }
) => {
  booking.timeline = booking.timeline || [];
  booking.timeline.push({
    eventType,
    previousValue: String(previousValue || ""),
    newValue: String(newValue || ""),
    note,
    actorId: actorUser?.id || null,
    actorRole: actorUser?.userType || "SYSTEM",
    isInternal,
    createdAt: new Date(),
  });
};

const HOLD_TTL_MINUTES = Number(process.env.BOOKING_HOLD_TTL_MINUTES || 15);

const generateBookingReference = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `TRV-${datePart}-${randPart}`;
};

const assertTransitionAllowed = (currentStatus, nextStatus, bookingCategory = "VEHICLE_RENTAL") => {
  const allowed = VALID_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(nextStatus)) {
    throw new ApiError(
      400,
      `Invalid booking status transition from ${currentStatus} to ${nextStatus}`
    );
  }
  if (
    bookingCategory === "TOUR_PACKAGE" &&
    ["ASSIGNED", "DRIVER_ASSIGNED"].includes(nextStatus)
  ) {
    throw new ApiError(
      400,
      `Status ${nextStatus} is not applicable to TOUR_PACKAGE bookings`
    );
  }
};

const syncAvailabilityOnStatusChange = async (booking, nextStatus) => {
  if (nextStatus === "CONFIRMED") {
    await VehicleAvailability.updateMany(
      { bookingId: booking._id },
      {
        $set: {
          recordType: "BOOKING",
          status: "CONFIRMED",
          expiresAt: null,
        },
      }
    );
  } else if (["CANCELLED", "REJECTED", "EXPIRED"].includes(nextStatus)) {
    const availStatus =
      nextStatus === "EXPIRED"
        ? "EXPIRED"
        : nextStatus === "REJECTED"
        ? "RELEASED"
        : "CANCELLED";
    await VehicleAvailability.updateMany(
      { bookingId: booking._id },
      { $set: { status: availStatus } }
    );
  }
};

// ==================== CUSTOMER / B2B BOOKING ====================

export const createBooking = async (actorUser, payload) => {
  const idempotencyKey = payload.idempotencyKey || null;

  if (idempotencyKey) {
    const existing = await Booking.findOne({
      customerId: actorUser.id,
      idempotencyKey,
    });
    if (existing) {
      return { booking: existing, isDuplicate: true };
    }
  }

  let b2bAccount = null;
  let bookingSource = "B2C_WEB";

  if (actorUser.userType === "B2B") {
    b2bAccount = await B2BAccount.findOne({ userId: actorUser.id });
    if (!b2bAccount || b2bAccount.verificationStatus !== "APPROVED") {
      throw new ApiError(
        403,
        "Your B2B account must be APPROVED before creating business bookings"
      );
    }
    bookingSource = "B2B_PORTAL";
  }

  const vehicleCheck = await Vehicle.findOne({
    _id: payload.vehicleId,
    verificationStatus: "VERIFIED",
    operationalStatus: "ACTIVE",
    deletedAt: null,
  }).populate("categoryId", "name isActive");

  if (
    !vehicleCheck ||
    !vehicleCheck.categoryId ||
    vehicleCheck.categoryId.isActive === false
  ) {
    throw new ApiError(404, "Eligible verified active vehicle not found");
  }

  if (payload.passengerCount > vehicleCheck.seatingCapacity) {
    throw new ApiError(
      400,
      `Passenger count (${payload.passengerCount}) exceeds vehicle seating capacity (${vehicleCheck.seatingCapacity})`
    );
  }

  // Server-side fare calculation (Prompt 07)
  const estimate = await calculateVehicleFareEstimate({
    vehicleId: payload.vehicleId,
    serviceType: payload.serviceType,
    operatingMode: payload.operatingMode,
    city: payload.pickupLocation.city,
    estimatedDistanceKm: payload.estimatedDistanceKm,
    startDateTime: payload.startAt,
    endDateTime: payload.endAt,
    packageName: payload.packageName,
    additionalDrivers: payload.additionalDrivers,
    selectedExtras: payload.selectedExtras,
  });

  const booking = await withVehicleLock(payload.vehicleId, async (lockedVehicle) => {
    const now = new Date();
    await expireStaleHolds(payload.vehicleId);

    let couponEval = null;
    if (payload.couponCode) {
      couponEval = await validateAndCalculateCoupon({
        code: payload.couponCode,
        userId: actorUser.id,
        bookingCategory: "VEHICLE_RENTAL",
        vehicleCategoryId: lockedVehicle.categoryId,
        bookingAmount: estimate.breakdown.estimatedTotalPayable,
      });
    }

    const conflict = await VehicleAvailability.findOne({
      vehicleId: payload.vehicleId,
      startAt: { $lt: payload.endAt },
      endAt: { $gt: payload.startAt },
      $or: [
        { recordType: { $in: ["BLOCK", "MAINTENANCE"] }, status: "ACTIVE" },
        { recordType: "BOOKING", status: { $in: ["ACTIVE", "CONFIRMED"] } },
        { recordType: "HOLD", status: "ACTIVE", expiresAt: { $gt: now } },
      ],
    });

    if (conflict) {
      throw new ApiError(
        409,
        "Vehicle is not available for the selected date and time range"
      );
    }

    const bookingReference = generateBookingReference();
    const holdExpiresAt = new Date(now.getTime() + HOLD_TTL_MINUTES * 60 * 1000);

    const createdBooking = await Booking.create({
      bookingReference,
      idempotencyKey,
      customerId: actorUser.id,
      vehicleId: lockedVehicle._id,
      supplierId: lockedVehicle.supplierId,
      b2bAccountId: b2bAccount ? b2bAccount._id : null,
      companyBookingReference: payload.companyBookingReference || "",
      bookingSource,
      bookingType:
        payload.bookingType ||
        (payload.operatingMode === "SELF_DRIVE"
          ? "SELF_DRIVE"
          : payload.serviceType),
      serviceType: payload.serviceType,
      operatingMode: payload.operatingMode,
      pickupLocation: payload.pickupLocation,
      dropLocation: payload.dropLocation || null,
      startAt: payload.startAt,
      endAt: payload.endAt,
      passengerCount: payload.passengerCount,
      luggageCount: payload.luggageCount,
      luggageNotes: payload.luggageNotes,
      contactDetails: payload.contactDetails,
      specialRequests: payload.specialRequests,
      estimatedDistanceKm: payload.estimatedDistanceKm,
      rentalDuration: {
        hours: estimate.tripMetrics.derivedHours,
        days: estimate.tripMetrics.numberOfDays,
      },
      vehicleSnapshot: {
        vehicleName: vehicleCheck.vehicleName,
        brand: vehicleCheck.brand,
        model: vehicleCheck.model,
        registrationNumber: vehicleCheck.registrationNumber,
        vehicleType: vehicleCheck.vehicleType,
        categoryName: vehicleCheck.categoryId.name,
        transmissionType: vehicleCheck.transmissionType,
        fuelType: vehicleCheck.fuelType,
        seatingCapacity: vehicleCheck.seatingCapacity,
        acAvailable: vehicleCheck.acAvailable,
      },
      pricingRuleId: estimate.appliedRule.id,
      fareBreakdown: estimate.breakdown,
      currency: estimate.currency,
      refundableDepositAmount: estimate.breakdown.refundableSecurityDeposit,
      couponSnapshot: couponEval ? couponEval.snapshot : null,
      totalEstimatedPayable: couponEval
        ? couponEval.snapshot.finalPayableAmount
        : estimate.breakdown.estimatedTotalPayable,
      bookingStatus: "PENDING_CONFIRMATION",
      paymentStatus: "UNPAID",
      statusHistory: [
        {
          fromStatus: null,
          toStatus: "PENDING_CONFIRMATION",
          reason: "Booking created by customer",
          changedBy: actorUser.id,
        },
      ],
    });

    const hold = await VehicleAvailability.create({
      vehicleId: lockedVehicle._id,
      supplierId: lockedVehicle.supplierId,
      recordType: "HOLD",
      status: "ACTIVE",
      startAt: payload.startAt,
      endAt: payload.endAt,
      reason: `Booking hold ${bookingReference}`,
      expiresAt: holdExpiresAt,
      holdToken: crypto.randomUUID(),
      bookingId: createdBooking._id,
      createdBy: actorUser.id,
    });

    createdBooking.availabilityHoldId = hold._id;
    await createdBooking.save();

    if (couponEval) {
      await reserveCouponForBooking({
        coupon: couponEval.coupon,
        userId: actorUser.id,
        bookingId: createdBooking._id,
        bookingCategory: "VEHICLE_RENTAL",
        originalAmount: couponEval.snapshot.originalAmount,
        discountAmount: couponEval.snapshot.discountAmount,
        finalAmount: couponEval.snapshot.finalPayableAmount,
      });
    }

    return createdBooking;
  });

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "BOOKING_CREATED",
    entityType: "Booking",
    entityId: booking._id.toString(),
    changes: {
      bookingReference: booking.bookingReference,
      serviceType: booking.serviceType,
      totalEstimatedPayable: booking.totalEstimatedPayable,
    },
  });

  await notificationService.emitBookingEvent({
    userId: actorUser.id,
    event: "BOOKING_REQUEST_RECEIVED",
    title: "Booking Request Received",
    message: `Your booking request ${booking.bookingReference} has been received.`,
    metadata: { bookingId: booking._id.toString(), bookingReference: booking.bookingReference },
  });

  return { booking, isDuplicate: false };
};

export const listCustomerBookings = async (userId, { page = 1, limit = 20, bookingStatus }) => {
  const filter = { customerId: userId };
  if (bookingStatus) filter.bookingStatus = bookingStatus;

  const skip = (page - 1) * limit;
  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate("driverId", "licenceNumber profilePhoto languagesSpoken")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Booking.countDocuments(filter),
  ]);

  return {
    bookings,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const getCustomerBookingById = async (userId, bookingId) => {
  const booking = await Booking.findOne({ _id: bookingId, customerId: userId })
    .populate("driverId", "licenceNumber profilePhoto languagesSpoken userId")
    .lean();
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }

  // Only expose customer-visible timeline events and authorized driver details
  booking.timeline = (booking.timeline || []).filter((ev) => !ev.isInternal);
  if (
    !["CONFIRMED", "ASSIGNED", "DRIVER_ASSIGNED", "IN_PROGRESS", "COMPLETED"].includes(
      booking.bookingStatus
    )
  ) {
    booking.driverId = null;
  }

  return booking;
};

export const cancelCustomerBooking = async (actorUser, bookingId, reason) => {
  const booking = await Booking.findOne({
    _id: bookingId,
    customerId: actorUser.id,
  }).select("+statusHistory");

  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }

  assertTransitionAllowed(booking.bookingStatus, "CANCELLED");

  const prev = booking.bookingStatus;
  booking.bookingStatus = "CANCELLED";
  booking.cancellation = {
    requestedBy: actorUser.id,
    requestedByRole: actorUser.userType,
    reason,
    cancelledAt: new Date(),
    cancellationStatus: "COMPLETED",
    policyReference: "PENDING_CONFIG",
    refundEligibilityNote:
      "Refund eligibility pending cancellation policy & payment evaluation",
  };
  booking.statusHistory.push({
    fromStatus: prev,
    toStatus: "CANCELLED",
    reason,
    changedBy: actorUser.id,
  });
  await booking.save();

  await syncAvailabilityOnStatusChange(booking, "CANCELLED");
  await releaseTourAllocation(booking);
  await releaseCouponRedemption(booking._id);

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "BOOKING_CANCELLED_BY_CUSTOMER",
    entityType: "Booking",
    entityId: booking._id.toString(),
    changes: { from: prev, to: "CANCELLED", reason },
  });

  await notificationService.emitBookingEvent({
    userId: actorUser.id,
    event: "BOOKING_CANCELLED",
    title: "Booking Cancelled",
    message: `Booking ${booking.bookingReference} has been cancelled.`,
    metadata: { bookingId: booking._id.toString() },
  });

  return booking;
};

// ==================== SUPPLIER BOOKINGS ====================

const getSupplierOrThrow = async (userId) => {
  const supplier = await SupplierProfile.findOne({ userId });
  if (!supplier) {
    throw new ApiError(404, "Supplier profile not found");
  }
  return supplier;
};

export const listSupplierBookings = async (
  userId,
  { page = 1, limit = 20, bookingStatus }
) => {
  const supplier = await getSupplierOrThrow(userId);
  const filter = { supplierId: supplier._id };
  if (bookingStatus) filter.bookingStatus = bookingStatus;

  const skip = (page - 1) * limit;
  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate("driverId", "licenceNumber verificationStatus")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Booking.countDocuments(filter),
  ]);

  return {
    bookings,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const getSupplierBookingById = async (userId, bookingId) => {
  const supplier = await getSupplierOrThrow(userId);
  const booking = await Booking.findOne({
    _id: bookingId,
    supplierId: supplier._id,
  }).populate("driverId", "licenceNumber verificationStatus");

  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }
  return booking;
};

export const supplierUpdateBookingStatus = async (
  actorUser,
  bookingId,
  { status, reason }
) => {
  const supplier = await getSupplierOrThrow(actorUser.id);
  const booking = await Booking.findOne({
    _id: bookingId,
    supplierId: supplier._id,
  }).select("+statusHistory");

  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }

  assertTransitionAllowed(booking.bookingStatus, status);

  const prev = booking.bookingStatus;
  booking.bookingStatus = status;
  if (status === "REJECTED") {
    booking.cancellation = {
      ...booking.cancellation,
      requestedBy: actorUser.id,
      requestedByRole: "SUPPLIER",
      reason: reason || "Rejected by supplier",
      cancelledAt: new Date(),
      cancellationStatus: "COMPLETED",
    };
  }
  booking.statusHistory.push({
    fromStatus: prev,
    toStatus: status,
    reason,
    changedBy: actorUser.id,
  });
  await booking.save();

  await syncAvailabilityOnStatusChange(booking, status);

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "SUPPLIER_BOOKING_STATUS_UPDATED",
    entityType: "Booking",
    entityId: booking._id.toString(),
    changes: { from: prev, to: status, reason },
  });

  const eventMap = {
    CONFIRMED: "BOOKING_CONFIRMED",
    PENDING_PAYMENT: "BOOKING_ACCEPTED",
    REJECTED: "BOOKING_REJECTED",
    COMPLETED: "BOOKING_COMPLETED",
  };
  if (eventMap[status]) {
    await notificationService.emitBookingEvent({
      userId: booking.customerId,
      event: eventMap[status],
      title: `Booking ${status}`,
      message: `Booking ${booking.bookingReference} status updated to ${status}.`,
      metadata: { bookingId: booking._id.toString() },
    });
  }

  return booking;
};

// ==================== ADMIN BOOKINGS ====================

export const listAdminBookings = async ({
  page = 1,
  limit = 20,
  search,
  bookingReference,
  customerId,
  supplierId,
  vehicleId,
  bookingCategory,
  bookingType,
  bookingStatus,
  paymentStatus,
  city,
  fromDate,
  toDate,
  sortBy = "createdAt",
  sortOrder = "desc",
}) => {
  const filter = {};
  if (bookingReference) {
    filter.bookingReference = bookingReference.toUpperCase();
  }
  if (search) {
    const safe = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(safe, "i");
    filter.$or = [
      { bookingReference: regex },
      { "contactDetails.fullName": regex },
      { "contactDetails.email": regex },
      { "contactDetails.phone": regex },
    ];
  }
  if (customerId) filter.customerId = customerId;
  if (supplierId) filter.supplierId = supplierId;
  if (vehicleId) filter.vehicleId = vehicleId;
  if (bookingCategory) filter.bookingCategory = bookingCategory;
  if (bookingType) filter.bookingType = bookingType;
  if (bookingStatus) filter.bookingStatus = bookingStatus;
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  if (city) {
    const cityRegex = new RegExp(city.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$and = [
      ...(filter.$and || []),
      { $or: [{ "pickupLocation.city": cityRegex }, { "dropLocation.city": cityRegex }] },
    ];
  }
  if (fromDate || toDate) {
    filter.startAt = {};
    if (fromDate) filter.startAt.$gte = fromDate;
    if (toDate) filter.startAt.$lte = toDate;
  }

  const sortField = ["createdAt", "startAt", "totalEstimatedPayable"].includes(sortBy)
    ? sortBy
    : "createdAt";
  const sortDir = sortOrder === "asc" ? 1 : -1;

  const skip = (page - 1) * limit;
  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate("customerId", "fullName email phone")
      .populate("supplierId", "businessName brandName")
      .populate("driverId", "licenceNumber verificationStatus")
      .sort({ [sortField]: sortDir })
      .skip(skip)
      .limit(limit),
    Booking.countDocuments(filter),
  ]);

  return {
    bookings,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const getAdminBookingById = async (bookingId) => {
  const booking = await Booking.findById(bookingId)
    .select("+internalNotes +statusHistory")
    .populate("customerId", "fullName email phone userType")
    .populate("supplierId", "businessName brandName contactPerson")
    .populate("driverId", "licenceNumber verificationStatus availabilityStatus")
    .populate("b2bAccountId", "businessName businessType")
    .lean();

  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }

  const payments = await Payment.find({ bookingId: booking._id })
    .sort({ createdAt: -1 })
    .lean();

  return { ...booking, payments };
};

export const adminUpdateBookingStatus = async (
  actorUser,
  bookingId,
  { status, reason }
) => {
  const booking = await Booking.findById(bookingId).select("+statusHistory");
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }
  if (booking.bookingCategory === "TOUR_PACKAGE") {
    throw new ApiError(400, "Vehicle assignment is only applicable to vehicle bookings");
  }

  assertTransitionAllowed(booking.bookingStatus, status, booking.bookingCategory);

  const prev = booking.bookingStatus;
  booking.bookingStatus = status;
  if (["CANCELLED", "REJECTED"].includes(status)) {
    booking.cancellation = {
      requestedBy: actorUser.id,
      requestedByRole: "ADMIN",
      reason: reason || `Marked ${status} by admin`,
      cancelledAt: new Date(),
      cancellationStatus: "COMPLETED",
      policyReference: "PENDING_CONFIG",
      refundEligibilityNote:
        "Refund eligibility pending cancellation policy & payment evaluation",
    };
  }
  booking.statusHistory.push({
    fromStatus: prev,
    toStatus: status,
    reason,
    changedBy: actorUser.id,
  });
  pushTimelineEvent(booking, {
    eventType: "STATUS_CHANGED",
    previousValue: prev,
    newValue: status,
    note: reason || `Status updated by admin to ${status}`,
    actorUser,
    isInternal: false,
  });
  await booking.save();

  await syncAvailabilityOnStatusChange(booking, status);
  if (["CANCELLED", "REJECTED", "EXPIRED"].includes(status)) {
    await releaseTourAllocation(booking);
  }

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_BOOKING_STATUS_UPDATED",
    entityType: "Booking",
    entityId: booking._id.toString(),
    changes: { from: prev, to: status, reason },
  });

  await notificationService.emitBookingEvent({
    userId: booking.customerId,
    event: `BOOKING_${status}`,
    title: `Booking ${status}`,
    message: `Booking ${booking.bookingReference} is now ${status}.`,
    metadata: { bookingId: booking._id.toString() },
  });

  return booking;
};

export const adminAssignVehicle = async (
  actorUser,
  bookingId,
  { vehicleId, reason }
) => {
  const booking = await Booking.findById(bookingId).select("+statusHistory");
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }
  if (booking.bookingCategory === "TOUR_PACKAGE") {
    throw new ApiError(400, "Vehicle assignment is only applicable to vehicle bookings");
  }

  const newVehicle = await Vehicle.findOne({
    _id: vehicleId,
    verificationStatus: "VERIFIED",
    operationalStatus: "ACTIVE",
    deletedAt: null,
  });
  if (!newVehicle) {
    throw new ApiError(404, "Eligible verified active vehicle not found");
  }

  await withVehicleLock(vehicleId, async () => {
    const now = new Date();
    await expireStaleHolds(vehicleId);

    const conflict = await VehicleAvailability.findOne({
      vehicleId,
      bookingId: { $ne: booking._id },
      startAt: { $lt: booking.endAt },
      endAt: { $gt: booking.startAt },
      $or: [
        { recordType: { $in: ["BLOCK", "MAINTENANCE"] }, status: "ACTIVE" },
        { recordType: "BOOKING", status: { $in: ["ACTIVE", "CONFIRMED"] } },
        { recordType: "HOLD", status: "ACTIVE", expiresAt: { $gt: now } },
      ],
    });
    if (conflict) {
      throw new ApiError(
        409,
        "Target vehicle is not available for this booking's date range"
      );
    }

    await VehicleAvailability.updateMany(
      { bookingId: booking._id },
      {
        $set: {
          vehicleId: newVehicle._id,
          supplierId: newVehicle.supplierId,
        },
      }
    );
  });

  const prevVehicleId = booking.vehicleId ? booking.vehicleId.toString() : null;
  booking.vehicleId = newVehicle._id;
  booking.supplierId = newVehicle.supplierId;
  if (booking.bookingStatus === "CONFIRMED") {
    booking.statusHistory.push({
      fromStatus: "CONFIRMED",
      toStatus: "ASSIGNED",
      reason: reason || "Vehicle assigned by admin",
      changedBy: actorUser.id,
    });
    booking.bookingStatus = "ASSIGNED";
  }
  pushTimelineEvent(booking, {
    eventType: "VEHICLE_ASSIGNED",
    previousValue: prevVehicleId || "",
    newValue: `${newVehicle.brand} ${newVehicle.model} (${newVehicle.registrationNumber})`,
    note: reason || "Vehicle assigned by admin",
    actorUser,
    isInternal: false,
  });
  await booking.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "BOOKING_VEHICLE_ASSIGNED",
    entityType: "Booking",
    entityId: booking._id.toString(),
    changes: { fromVehicleId: prevVehicleId, toVehicleId: vehicleId, reason },
  });

  await notificationService.emitBookingEvent({
    userId: booking.customerId,
    event: "VEHICLE_ASSIGNED",
    title: "Vehicle Assigned",
    message: `A vehicle has been assigned to booking ${booking.bookingReference}.`,
    metadata: { bookingId: booking._id.toString() },
  });

  return booking;
};

export const adminAssignDriver = async (
  actorUser,
  bookingId,
  { driverId, reason }
) => {
  const booking = await Booking.findById(bookingId).select("+statusHistory");
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }
  if (booking.bookingCategory === "TOUR_PACKAGE") {
    throw new ApiError(400, "Driver assignment is only applicable to vehicle bookings");
  }

  const driver = await DriverProfile.findById(driverId);
  if (!driver || driver.verificationStatus !== "VERIFIED") {
    throw new ApiError(400, "Only VERIFIED drivers can be assigned to bookings");
  }

  const driverConflict = await Booking.findOne({
    _id: { $ne: booking._id },
    driverId: driver._id,
    bookingStatus: {
      $in: ["CONFIRMED", "ASSIGNED", "DRIVER_ASSIGNED", "IN_PROGRESS"],
    },
    startAt: { $lt: booking.endAt },
    endAt: { $gt: booking.startAt },
  }).select("bookingReference");
  if (driverConflict) {
    throw new ApiError(
      409,
      `Driver is already assigned to overlapping booking ${driverConflict.bookingReference}`
    );
  }

  const prevDriverId = booking.driverId ? booking.driverId.toString() : null;
  booking.driverId = driver._id;
  if (["CONFIRMED", "ASSIGNED"].includes(booking.bookingStatus)) {
    const prevStatus = booking.bookingStatus;
    booking.bookingStatus = "DRIVER_ASSIGNED";
    booking.statusHistory.push({
      fromStatus: prevStatus,
      toStatus: "DRIVER_ASSIGNED",
      reason: reason || "Driver assigned by admin",
      changedBy: actorUser.id,
    });
  }
  pushTimelineEvent(booking, {
    eventType: "DRIVER_ASSIGNED",
    previousValue: prevDriverId || "",
    newValue: driver.licenceNumber || driver._id.toString(),
    note: reason || "Driver assigned by admin",
    actorUser,
    isInternal: false,
  });
  await booking.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "BOOKING_DRIVER_ASSIGNED",
    entityType: "Booking",
    entityId: booking._id.toString(),
    changes: { fromDriverId: prevDriverId, toDriverId: driverId, reason },
  });

  await notificationService.emitBookingEvent({
    userId: booking.customerId,
    event: "DRIVER_ASSIGNED",
    title: "Driver Assigned",
    message: `A driver has been assigned to booking ${booking.bookingReference}.`,
    metadata: { bookingId: booking._id.toString() },
  });

  return booking;
};

export const addInternalNote = async (actorUser, bookingId, note) => {
  const booking = await Booking.findById(bookingId).select("+internalNotes");
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }

  booking.internalNotes.push({
    note,
    addedBy: actorUser.id,
    addedAt: new Date(),
  });
  await booking.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "BOOKING_INTERNAL_NOTE_ADDED",
    entityType: "Booking",
    entityId: booking._id.toString(),
    changes: {},
  });

  return booking.internalNotes;
};

export const getBookingHistory = async (bookingId) => {
  const booking = await Booking.findById(bookingId)
    .select("bookingReference bookingStatus statusHistory")
    .populate("statusHistory.changedBy", "fullName email userType");
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }
  return booking;
};

export const getCancellationEstimate = async (customerId, bookingId) => {
  const booking = await Booking.findOne({ _id: bookingId, customerId });
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }

  const cancellableStatuses = [
    "PENDING_CONFIRMATION",
    "PENDING_PAYMENT",
    "CONFIRMED",
  ];
  const isCancellable = cancellableStatuses.includes(booking.bookingStatus);

  const pickupTime = booking.schedule?.pickupDate
    ? new Date(booking.schedule.pickupDate).getTime()
    : null;
  const hoursBeforePickup =
    pickupTime !== null ? (pickupTime - Date.now()) / (1000 * 60 * 60) : null;

  let cancellationFeePercent = 0;
  let policyDescription =
    "Free cancellation up to 48 hours before scheduled start.";

  if (hoursBeforePickup !== null) {
    if (hoursBeforePickup < 0) {
      cancellationFeePercent = 100;
      policyDescription =
        "Trip start time has passed; 100% cancellation charge applies.";
    } else if (hoursBeforePickup < 12) {
      cancellationFeePercent = 50;
      policyDescription =
        "Cancelled within 12 hours of start time: 50% cancellation charge.";
    } else if (hoursBeforePickup < 48) {
      cancellationFeePercent = 25;
      policyDescription =
        "Cancelled between 12 and 48 hours of start time: 25% cancellation charge.";
    }
  }

  const amountPaid = Number(booking.paymentSummary?.amountPaid || 0);
  const totalAmount = Number(booking.pricingSnapshot?.totalEstimatedPayable || 0);
  const feeBasis = amountPaid > 0 ? amountPaid : totalAmount;
  const cancellationFee = Math.round((feeBasis * cancellationFeePercent) / 100);
  const estimatedRefundableAmount = Math.max(0, amountPaid - cancellationFee);

  return {
    bookingId: booking._id,
    bookingReference: booking.bookingReference,
    bookingStatus: booking.bookingStatus,
    isCancellable,
    hoursBeforePickup:
      hoursBeforePickup !== null ? Math.max(0, Math.round(hoursBeforePickup)) : null,
    cancellationFeePercent,
    cancellationFee,
    amountPaid,
    estimatedRefundableAmount,
    currency: booking.pricingSnapshot?.currency || "INR",
    policyDescription,
  };
};

// ==================== TOUR PACKAGE BOOKING ENGINE ====================

const ROOM_CAPACITY = {
  SINGLE: 1,
  TWIN: 2,
  TRIPLE: 3,
  QUAD: 4,
};

const addDaysUtc = (date, days) => {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(0, 0, 0, 0);
  return d;
};

export const releaseTourAllocation = async (booking) => {
  if (booking.bookingCategory !== "TOUR_PACKAGE") return;
  if (booking.inventoryReleasedAt) return;

  // Atomic guard to ensure capacity/inventory is never released twice
  const claimed = await Booking.findOneAndUpdate(
    { _id: booking._id, inventoryReleasedAt: null },
    { $set: { inventoryReleasedAt: new Date() } },
    { new: true }
  );
  if (!claimed) return;

  const totalTravellers = Number(booking.travellers?.totalTravellers || 0);
  if (booking.tourDepartureId && totalTravellers > 0) {
    const dep = await TourDeparture.findByIdAndUpdate(
      booking.tourDepartureId,
      {
        $inc: {
          bookedCount: -totalTravellers,
          remainingCapacity: totalTravellers,
        },
      },
      { new: true }
    );
    if (dep) {
      if (dep.bookedCount < 0) dep.bookedCount = 0;
      if (dep.remainingCapacity > dep.maxGroupCapacity) {
        dep.remainingCapacity = dep.maxGroupCapacity;
      }
      if (dep.status === "FULL" && dep.remainingCapacity > 0) {
        dep.status = dep.remainingCapacity <= 4 ? "LIMITED" : "OPEN";
      }
      await dep.save();
    }
  }

  const hotels = booking.accommodationAllocation?.hotels || [];
  const roomsReserved = Number(booking.accommodationAllocation?.roomsReserved || 0);
  if (roomsReserved > 0) {
    for (const h of hotels) {
      if (h.inventoryReserved && h.roomTypeId && Array.isArray(h.reservedDates)) {
        for (const dt of h.reservedDates) {
          await RoomInventory.updateOne(
            { roomTypeId: h.roomTypeId, date: new Date(dt), bookedRooms: { $gte: roomsReserved } },
            { $inc: { bookedRooms: -roomsReserved, availableRooms: roomsReserved } }
          );
        }
      }
    }
  }
};

export const estimateTourBooking = async (payload) => {
  let travelDate = payload.travelDate;
  if (payload.tourDepartureId) {
    const departure = await TourDeparture.findOne({
      _id: payload.tourDepartureId,
      tourPackageId: payload.tourPackageId,
    }).lean();
    if (!departure) {
      throw new ApiError(404, "Tour departure not found");
    }
    travelDate = departure.departureDate;
  }
  if (!travelDate) {
    throw new ApiError(400, "Either tourDepartureId or travelDate is required");
  }

  return calculateTourPriceEstimate({
    ...payload,
    travelDate,
  });
};

export const createTourBooking = async (actorUser, payload) => {
  const idempotencyKey = payload.idempotencyKey || null;
  if (idempotencyKey) {
    const existing = await Booking.findOne({
      customerId: actorUser.id,
      idempotencyKey,
    });
    if (existing) {
      return { booking: existing, isDuplicate: true };
    }
  }

  const tour = await TourPackage.findOne({
    _id: payload.tourPackageId,
    approvalStatus: "APPROVED",
    publicationStatus: "PUBLISHED",
    deletedAt: null,
  });
  if (!tour) {
    throw new ApiError(404, "Approved published tour package not found");
  }

  const departure = await TourDeparture.findOne({
    _id: payload.tourDepartureId,
    tourPackageId: tour._id,
  });
  if (!departure) {
    throw new ApiError(404, "Tour departure not found");
  }

  const now = new Date();
  if (!["OPEN", "LIMITED"].includes(departure.status)) {
    throw new ApiError(400, `Departure is currently ${departure.status}`);
  }
  if (departure.bookingCutoffDate && new Date(departure.bookingCutoffDate) < now) {
    throw new ApiError(400, "Booking cutoff date for this departure has passed");
  }

  const totalTravellers = payload.adults + payload.children + payload.infants;
  const payingTravellers = payload.adults + payload.children;

  const estimate = await calculateTourPriceEstimate({
    tourPackageId: tour._id.toString(),
    travelDate: departure.departureDate,
    adults: payload.adults,
    children: payload.children,
    infants: payload.infants,
    roomSharingOption: payload.roomSharingOption,
    selectedHotelUpgradeIndex: payload.selectedHotelUpgradeIndex,
    selectedTransportUpgradeIndex: payload.selectedTransportUpgradeIndex,
    selectedActivityCodes: payload.selectedActivityCodes,
    selectedAccommodationCategoryId: payload.selectedAccommodationCategoryId,
    selectedRoomCategoryId: payload.selectedRoomCategoryId,
    selectedAddons: payload.selectedAddons,
  });

  const roomCap = ROOM_CAPACITY[payload.roomSharingOption] || 2;
  const roomsNeeded = Math.max(1, Math.ceil(payingTravellers / roomCap));

  let tourCouponEval = null;
  if (payload.couponCode) {
    tourCouponEval = await validateAndCalculateCoupon({
      code: payload.couponCode,
      userId: actorUser.id,
      bookingCategory: "TOUR_PACKAGE",
      tourPackageId: tour._id,
      bookingAmount: estimate.breakdown.finalEstimatedAmount,
    });
  }

  const booking = await withOptionalTransaction(async (session) => {
    const opts = session ? { session } : {};

    // Atomic departure capacity reservation
    const updatedDep = await TourDeparture.findOneAndUpdate(
      {
        _id: departure._id,
        status: { $in: ["OPEN", "LIMITED"] },
        remainingCapacity: { $gte: totalTravellers },
      },
      {
        $inc: {
          bookedCount: totalTravellers,
          remainingCapacity: -totalTravellers,
        },
      },
      { new: true, ...opts }
    );

    if (!updatedDep) {
      throw new ApiError(
        409,
        "Insufficient seats remaining on the selected tour departure"
      );
    }

    if (updatedDep.remainingCapacity === 0) {
      updatedDep.status = "FULL";
      await updatedDep.save(opts);
    } else if (updatedDep.remainingCapacity <= 4 && updatedDep.status === "OPEN") {
      updatedDep.status = "LIMITED";
      await updatedDep.save(opts);
    }

    // Reserve hotel room inventory for tour-linked platform hotels
    const allocatedHotels = [];
    const linkedHotels = tour.linkedHotels || [];
    let nightCursor = 0;

    for (let idx = 0; idx < linkedHotels.length; idx += 1) {
      const lh = linkedHotels[idx];
      if (lh.isOptionalUpgrade && idx !== payload.selectedHotelUpgradeIndex) {
        continue;
      }

      if (!lh.hotelId || !lh.roomTypeId) {
        allocatedHotels.push({
          hotelId: null,
          hotelName: lh.externalHotelName || "External Partner Accommodation",
          roomTypeId: null,
          roomTypeName: "Standard Package Room",
          nights: lh.nights || 1,
          isExternal: true,
          externalHotelName: lh.externalHotelName || "External Partner Accommodation",
          inventoryReserved: false,
          reservedDates: [],
        });
        nightCursor += lh.nights || 1;
        continue;
      }

      const [hotelDoc, roomDoc] = await Promise.all([
        Hotel.findById(lh.hotelId).select("name").lean(),
        RoomType.findById(lh.roomTypeId).select("name mealPlan").lean(),
      ]);

      const reservedDates = [];
      for (let n = 0; n < (lh.nights || 1); n += 1) {
        const stayDate = addDaysUtc(departure.departureDate, nightCursor + n);
        const invExists = await RoomInventory.findOne({
          roomTypeId: lh.roomTypeId,
          date: stayDate,
        }).session(session || null);

        if (invExists) {
          const updatedInv = await RoomInventory.findOneAndUpdate(
            {
              roomTypeId: lh.roomTypeId,
              date: stayDate,
              availableRooms: { $gte: roomsNeeded },
            },
            {
              $inc: {
                bookedRooms: roomsNeeded,
                availableRooms: -roomsNeeded,
              },
            },
            { new: true, ...opts }
          );
          if (!updatedInv) {
            throw new ApiError(
              409,
              `Insufficient room inventory at ${hotelDoc?.name || "tour hotel"} for ${stayDate.toISOString().slice(0, 10)}`
            );
          }
          reservedDates.push(stayDate);
        }
      }

      allocatedHotels.push({
        hotelId: lh.hotelId,
        hotelName: hotelDoc?.name || "Tour Hotel",
        roomTypeId: lh.roomTypeId,
        roomTypeName: roomDoc?.name || "Standard Room",
        mealPlan: roomDoc?.mealPlan || "",
        nights: lh.nights || 1,
        isExternal: false,
        inventoryReserved: reservedDates.length > 0,
        reservedDates,
      });
      nightCursor += lh.nights || 1;
    }

    const bookingReference = generateBookingReference();
    const holdExpiresAt = new Date(now.getTime() + HOLD_TTL_MINUTES * 60 * 1000);

    const finalPayableAmount = tourCouponEval
      ? tourCouponEval.snapshot.finalPayableAmount
      : estimate.breakdown.finalEstimatedAmount;
    const paymentPlanMode = payload.paymentPlanMode === "INSTALLMENTS_3" ? "INSTALLMENTS_3" : "FULL";
    const installments =
      paymentPlanMode === "INSTALLMENTS_3"
        ? (() => {
            const term1 = Math.round(finalPayableAmount * 0.4 * 100) / 100;
            const term2 = Math.round(finalPayableAmount * 0.3 * 100) / 100;
            const term3 = Math.max(0, Math.round((finalPayableAmount - term1 - term2) * 100) / 100);
            return [
              {
                termNumber: 1,
                code: "TERM_1_BOOKING",
                label: "1st Term — On Going (Booking)",
                stageNote: "Pay now to confirm your booking",
                percentage: 40,
                amount: term1,
                status: "PENDING",
              },
              {
                termNumber: 2,
                code: "TERM_2_ARRIVAL",
                label: "2nd Term — On Arriving",
                stageNote: "Due on tour arrival / start date",
                percentage: 30,
                amount: term2,
                status: "PENDING",
              },
              {
                termNumber: 3,
                code: "TERM_3_PRE_END",
                label: "3rd Term — Before Trip End",
                stageNote: "Due before trip completion",
                percentage: 30,
                amount: term3,
                status: "PENDING",
              },
            ];
          })()
        : [
            {
              termNumber: 1,
              code: "FULL_BOOKING",
              label: "One-Time Full Payment",
              stageNote: "100% payable to confirm booking",
              percentage: 100,
              amount: finalPayableAmount,
              status: "PENDING",
            },
          ];

    const [created] = await Booking.create(
      [
        {
          bookingReference,
          idempotencyKey,
          customerId: actorUser.id,
          supplierId: tour.supplierId,
          bookingCategory: "TOUR_PACKAGE",
          bookingSource: actorUser.userType === "B2B" ? "B2B_PORTAL" : "B2C_WEB",
          bookingType: "TOUR_PACKAGE",
          serviceType: "TOUR_PACKAGE",
          operatingMode: "GUIDED_TOUR",
          tourPackageId: tour._id,
          tourDepartureId: departure._id,
          pickupLocation: {
            city: tour.startingLocation,
            address: tour.startingLocation,
          },
          dropLocation: {
            city: tour.endingLocation,
            address: tour.endingLocation,
          },
          startAt: departure.departureDate,
          endAt: departure.returnDate,
          passengerCount: totalTravellers,
          contactDetails: payload.contactDetails,
          specialRequests: payload.specialRequests || "",
          tourSnapshot: {
            name: tour.name,
            slug: tour.slug,
            classification: tour.classification,
            durationDays: tour.durationDays,
            durationNights: tour.durationNights,
            startingLocation: tour.startingLocation,
            endingLocation: tour.endingLocation,
          },
          travellers: {
            adults: payload.adults,
            children: payload.children,
            infants: payload.infants,
            totalTravellers,
            details: payload.travellerDetails || [],
          },
          accommodationAllocation: {
            roomSharingOption: payload.roomSharingOption,
            roomsReserved: estimate.selectedAccommodationDetail?.roomsNeeded || roomsNeeded,
            hotels: allocatedHotels,
            selectedAccommodationDetail: estimate.selectedAccommodationDetail || null,
          },
          tourOptions: {
            selectedHotelUpgradeIndex: payload.selectedHotelUpgradeIndex ?? null,
            selectedTransportUpgradeIndex: payload.selectedTransportUpgradeIndex ?? null,
            selectedActivityCodes: payload.selectedActivityCodes || [],
            selectedAccommodationCategoryId: payload.selectedAccommodationCategoryId || null,
            selectedRoomCategoryId: payload.selectedRoomCategoryId || null,
            selectedAccommodationDetail: estimate.selectedAccommodationDetail || null,
            selectedAddons: estimate.selectedAddonsDetails || [],
            sightseeingSnapshot: (tour.itinerary || []).map((d) => ({
              dayNumber: d.dayNumber,
              title: d.title,
              sightseeingPlaces: d.sightseeingPlaces || [],
            })),
          },
          fareBreakdown: estimate.breakdown,
          currency: estimate.currency || "INR",
          couponSnapshot: tourCouponEval ? tourCouponEval.snapshot : null,
          totalEstimatedPayable: finalPayableAmount,
          paymentPlanMode,
          amountPaid: 0,
          amountRemaining: finalPayableAmount,
          installments,
          bookingStatus: "PENDING_PAYMENT",
          paymentStatus: "UNPAID",
          holdExpiresAt,
          statusHistory: [
            {
              fromStatus: "",
              toStatus: "PENDING_PAYMENT",
              reason: "Tour booking created; awaiting payment verification",
              changedBy: actorUser.id,
            },
          ],
        },
      ],
      opts
    );

    if (tourCouponEval) {
      await reserveCouponForBooking({
        coupon: tourCouponEval.coupon,
        userId: actorUser.id,
        bookingId: created._id,
        bookingCategory: "TOUR_PACKAGE",
        originalAmount: tourCouponEval.snapshot.originalAmount,
        discountAmount: tourCouponEval.snapshot.discountAmount,
        finalAmount: tourCouponEval.snapshot.finalPayableAmount,
      });
    }

    return created;
  });

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "TOUR_BOOKING_CREATED",
    entityType: "Booking",
    entityId: booking._id.toString(),
    changes: {
      bookingReference: booking.bookingReference,
      tourPackageId: tour._id.toString(),
      tourDepartureId: departure._id.toString(),
      totalEstimatedPayable: booking.totalEstimatedPayable,
    },
  });

  await notificationService.emitBookingEvent({
    userId: actorUser.id,
    event: "BOOKING_REQUEST_RECEIVED",
    title: "Tour Booking Created",
    message: `Your tour booking ${booking.bookingReference} is awaiting payment.`,
    metadata: { bookingId: booking._id.toString(), bookingReference: booking.bookingReference },
  });

  return { booking, isDuplicate: false };
};

export const getBookingInvoice = async (userId, bookingId) => {
  const booking = await Booking.findOne({ _id: bookingId, customerId: userId }).lean();
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }

  const payments = await Payment.find({ bookingId: booking._id })
    .select("transactionRef gateway paymentStatus amount currency method paidAt createdAt")
    .sort({ createdAt: -1 })
    .lean();

  return {
    invoiceNumber: `INV-${booking.bookingReference}`,
    issuedAt: booking.createdAt,
    bookingReference: booking.bookingReference,
    bookingCategory: booking.bookingCategory || "VEHICLE_RENTAL",
    bookingType: booking.bookingType,
    bookingStatus: booking.bookingStatus,
    paymentStatus: booking.paymentStatus,
    customer: booking.contactDetails,
    travelPeriod: {
      startAt: booking.startAt,
      endAt: booking.endAt,
    },
    serviceSummary:
      booking.bookingCategory === "TOUR_PACKAGE"
        ? {
            title: booking.tourSnapshot?.name,
            duration: `${booking.tourSnapshot?.durationDays || 1}D / ${booking.tourSnapshot?.durationNights || 0}N`,
            travellers: booking.travellers,
            accommodation: booking.accommodationAllocation,
          }
        : {
            title: booking.vehicleSnapshot?.vehicleName,
            serviceType: booking.serviceType,
            operatingMode: booking.operatingMode,
            pickupLocation: booking.pickupLocation,
            dropLocation: booking.dropLocation,
          },
    fareBreakdown: booking.fareBreakdown,
    currency: booking.currency || "INR",
    totalPayable: booking.totalEstimatedPayable,
    payments,
  };
};

export const adminExtendHold = async (
  actorUser,
  bookingId,
  { extraMinutes = 15, reason = "Extended by admin" }
) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }
  if (!["PENDING_PAYMENT", "PENDING_CONFIRMATION"].includes(booking.bookingStatus)) {
    throw new ApiError(
      400,
      `Cannot extend hold for booking in status ${booking.bookingStatus}`
    );
  }

  const baseTime =
    booking.holdExpiresAt && booking.holdExpiresAt > new Date()
      ? new Date(booking.holdExpiresAt)
      : new Date();
  const nextExpiry = new Date(baseTime.getTime() + extraMinutes * 60 * 1000);
  const prevExpiry = booking.holdExpiresAt
    ? new Date(booking.holdExpiresAt).toISOString()
    : "";

  booking.holdExpiresAt = nextExpiry;
  pushTimelineEvent(booking, {
    eventType: "HOLD_EXTENDED",
    previousValue: prevExpiry,
    newValue: nextExpiry.toISOString(),
    note: `${reason} (+${extraMinutes} mins)`,
    actorUser,
    isInternal: true,
  });
  await booking.save();

  if (booking.availabilityHoldId) {
    await VehicleAvailability.updateOne(
      { _id: booking.availabilityHoldId, recordType: "HOLD" },
      { $set: { expiresAt: nextExpiry } }
    );
  }

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "BOOKING_HOLD_EXTENDED",
    entityType: "Booking",
    entityId: booking._id.toString(),
    changes: { extraMinutes, nextExpiry, reason },
  });

  return booking;
};

export const expireStaleBookingHolds = async (actorUser = null) => {
  const now = new Date();
  const stale = await Booking.find({
    bookingStatus: { $in: ["PENDING_PAYMENT", "PENDING_CONFIRMATION"] },
    holdExpiresAt: { $ne: null, $lte: now },
  }).select("+statusHistory");

  let expiredCount = 0;
  for (const booking of stale) {
    const prev = booking.bookingStatus;
    booking.bookingStatus = "EXPIRED";
    booking.statusHistory.push({
      fromStatus: prev,
      toStatus: "EXPIRED",
      reason: "Booking hold expired automatically",
      changedBy: actorUser?.id || booking.customerId,
    });
    pushTimelineEvent(booking, {
      eventType: "HOLD_EXPIRED",
      previousValue: prev,
      newValue: "EXPIRED",
      note: "Booking hold expired automatically",
      actorUser,
      isInternal: false,
    });
    await booking.save();
    await syncAvailabilityOnStatusChange(booking, "EXPIRED");
    await releaseTourAllocation(booking);
    await releaseCouponRedemption(booking._id);
    expiredCount += 1;
  }

  return { expiredCount };
};

// ==================== FLEET COMPATIBILITY, CALENDAR & DRIVER ADMIN ====================

export const getEligibleAssignments = async (bookingId) => {
  const booking = await Booking.findById(bookingId).lean();
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }
  if (booking.bookingCategory === "TOUR_PACKAGE") {
    return { eligibleDrivers: [], eligibleVehicles: [], isTourBooking: true };
  }

  const [drivers, vehicles, conflictingBookings, conflictingAvail] = await Promise.all([
    DriverProfile.find({
      verificationStatus: "VERIFIED",
      availabilityStatus: { $ne: "INACTIVE" },
      licenceExpiryDate: { $gt: booking.endAt || new Date() },
    })
      .populate("userId", "fullName email phone")
      .lean(),
    Vehicle.find({
      verificationStatus: "VERIFIED",
      operationalStatus: "ACTIVE",
      deletedAt: null,
    })
      .populate("categoryId", "name")
      .lean(),
    Booking.find({
      _id: { $ne: booking._id },
      bookingStatus: {
        $in: ["CONFIRMED", "ASSIGNED", "DRIVER_ASSIGNED", "IN_PROGRESS"],
      },
      startAt: { $lt: booking.endAt },
      endAt: { $gt: booking.startAt },
    })
      .select("driverId vehicleId bookingReference")
      .lean(),
    VehicleAvailability.find({
      bookingId: { $ne: booking._id },
      status: { $in: ["CONFIRMED", "BLOCKED", "MAINTENANCE"] },
      startAt: { $lt: booking.endAt },
      endAt: { $gt: booking.startAt },
    })
      .select("vehicleId")
      .lean(),
  ]);

  const busyDriverIds = new Set(
    conflictingBookings.filter((b) => b.driverId).map((b) => b.driverId.toString())
  );
  const busyVehicleIds = new Set([
    ...conflictingBookings.filter((b) => b.vehicleId).map((b) => b.vehicleId.toString()),
    ...conflictingAvail.filter((a) => a.vehicleId).map((a) => a.vehicleId.toString()),
  ]);

  return {
    isTourBooking: false,
    eligibleDrivers: drivers.map((d) => ({
      ...d,
      hasConflict: busyDriverIds.has(d._id.toString()),
    })),
    eligibleVehicles: vehicles.map((v) => ({
      ...v,
      hasConflict: busyVehicleIds.has(v._id.toString()),
    })),
  };
};

export const adminUnassignDriver = async (actorUser, bookingId, { reason = "" } = {}) => {
  const booking = await Booking.findById(bookingId).select("+statusHistory");
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }
  if (["IN_PROGRESS", "COMPLETED", "CANCELLED"].includes(booking.bookingStatus)) {
    throw new ApiError(400, `Cannot unassign driver in status ${booking.bookingStatus}`);
  }
  if (!booking.driverId) {
    throw new ApiError(400, "No driver is currently assigned to this booking");
  }

  const prevDriverId = booking.driverId.toString();
  booking.driverId = null;
  if (booking.bookingStatus === "DRIVER_ASSIGNED") {
    booking.bookingStatus = booking.vehicleId ? "ASSIGNED" : "CONFIRMED";
    booking.statusHistory.push({
      fromStatus: "DRIVER_ASSIGNED",
      toStatus: booking.bookingStatus,
      reason: reason || "Driver unassigned by admin",
      changedBy: actorUser.id,
    });
  }
  pushTimelineEvent(booking, {
    eventType: "DRIVER_UNASSIGNED",
    previousValue: prevDriverId,
    newValue: "UNASSIGNED",
    note: reason || "Driver unassigned by admin",
    actorUser,
    isInternal: true,
  });
  await booking.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "BOOKING_DRIVER_UNASSIGNED",
    entityType: "Booking",
    entityId: booking._id.toString(),
    changes: { prevDriverId, reason },
  });

  return booking;
};

export const getFleetExpiryAlerts = async (daysAhead = 30) => {
  const now = new Date();
  const threshold = new Date(now.getTime() + daysAhead * 24 * 60 * 60 * 1000);

  const [drivers, vehicles] = await Promise.all([
    DriverProfile.find({
      licenceExpiryDate: { $lte: threshold },
    })
      .populate("userId", "fullName phone email")
      .select("licenceNumber licenceExpiryDate verificationStatus userId")
      .lean(),
    Vehicle.find({
      deletedAt: null,
      "documents.expiryDate": { $lte: threshold },
    })
      .select("brand model registrationNumber documents operationalStatus")
      .lean(),
  ]);

  const driverAlerts = drivers.map((d) => ({
    driverId: d._id,
    driverName: d.userId?.fullName || "Driver",
    phone: d.userId?.phone || "",
    licenceNumber: d.licenceNumber,
    expiryDate: d.licenceExpiryDate,
    isExpired: new Date(d.licenceExpiryDate) < now,
  }));

  const vehicleAlerts = [];
  for (const v of vehicles) {
    for (const doc of v.documents || []) {
      if (doc.expiryDate && new Date(doc.expiryDate) <= threshold) {
        vehicleAlerts.push({
          vehicleId: v._id,
          vehicleName: `${v.brand} ${v.model}`,
          registrationNumber: v.registrationNumber,
          docType: doc.docType,
          expiryDate: doc.expiryDate,
          isExpired: new Date(doc.expiryDate) < now,
        });
      }
    }
  }

  return { driverAlerts, vehicleAlerts };
};

export const getFleetAvailabilityCalendar = async ({
  startDate,
  endDate,
  driverId,
  vehicleId,
}) => {
  const start = startDate ? new Date(startDate) : new Date();
  const end = endDate
    ? new Date(endDate)
    : new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);

  const bookingFilter = {
    bookingCategory: { $ne: "TOUR_PACKAGE" },
    bookingStatus: {
      $in: ["CONFIRMED", "ASSIGNED", "DRIVER_ASSIGNED", "IN_PROGRESS", "PENDING_PAYMENT"],
    },
    startAt: { $lte: end },
    endAt: { $gte: start },
  };
  if (driverId) bookingFilter.driverId = driverId;
  if (vehicleId) bookingFilter.vehicleId = vehicleId;

  const availFilter = {
    startAt: { $lte: end },
    endAt: { $gte: start },
    status: { $in: ["CONFIRMED", "BLOCKED", "MAINTENANCE", "HOLD"] },
  };
  if (vehicleId) availFilter.vehicleId = vehicleId;

  const [bookings, vehicleBlocks, drivers, vehicles] = await Promise.all([
    Booking.find(bookingFilter)
      .select("bookingReference bookingStatus startAt endAt vehicleId driverId vehicleSnapshot contactDetails")
      .populate("driverId", "licenceNumber userId")
      .sort({ startAt: 1 })
      .lean(),
    VehicleAvailability.find(availFilter)
      .populate("vehicleId", "brand model registrationNumber")
      .sort({ startAt: 1 })
      .lean(),
    DriverProfile.find()
      .populate("userId", "fullName phone")
      .select("licenceNumber verificationStatus availabilityStatus userId")
      .limit(100)
      .lean(),
    Vehicle.find({ deletedAt: null })
      .select("brand model registrationNumber operationalStatus verificationStatus")
      .limit(100)
      .lean(),
  ]);

  return {
    range: { startAt: start, endAt: end },
    bookings,
    vehicleBlocks,
    drivers,
    vehicles,
  };
};

export const adminCreateDriver = async (actorUser, payload) => {
  const existingUser = await User.findOne({
    $or: [{ email: payload.email.toLowerCase() }, { phone: payload.phone }],
  });
  if (existingUser) {
    throw new ApiError(409, "A user with this email or phone already exists");
  }

  const existingLicence = await DriverProfile.findOne({
    licenceNumber: payload.licenceNumber.toUpperCase(),
  });
  if (existingLicence) {
    throw new ApiError(409, "A driver with this licence number already exists");
  }

  const passwordHash = await bcrypt.hash(
    payload.password || crypto.randomBytes(12).toString("hex"),
    10
  );

  const user = await User.create({
    fullName: payload.fullName,
    email: payload.email.toLowerCase(),
    phone: payload.phone,
    passwordHash,
    userType: "DRIVER",
    accountStatus: "active",
  });

  const driver = await DriverProfile.create({
    userId: user._id,
    address: payload.address || "",
    licenceNumber: payload.licenceNumber.toUpperCase(),
    licenceIssuingState: payload.licenceIssuingState || "",
    licenceIssueDate: payload.licenceIssueDate ? new Date(payload.licenceIssueDate) : null,
    licenceExpiryDate: new Date(payload.licenceExpiryDate),
    experienceYears: Number(payload.experienceYears || 0),
    languagesSpoken: payload.languagesSpoken || [],
    driverCategories: payload.driverCategories || [],
    emergencyContact: payload.emergencyContact || {},
    supplierId: payload.supplierId || null,
    verificationStatus: payload.verifyImmediately ? "VERIFIED" : "PENDING_VERIFICATION",
    availabilityStatus: payload.verifyImmediately ? "AVAILABLE" : "INACTIVE",
    internalNotes: payload.internalNotes || "",
  });

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_DRIVER_CREATED",
    entityType: "DriverProfile",
    entityId: driver._id.toString(),
    changes: { fullName: user.fullName, licenceNumber: driver.licenceNumber },
  });

  return driver;
};

export const getAdminBookingStats = async () => {
  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setUTCHours(0, 0, 0, 0);

  const [
    totalBookings,
    todayBookings,
    upcomingBookings,
    pendingConfirmations,
    pendingPayments,
    confirmedBookings,
    activeTrips,
    completedBookings,
    cancelledBookings,
    refundRequests,
    vehicleBookings,
    tourBookings,
  ] = await Promise.all([
    Booking.countDocuments(),
    Booking.countDocuments({ createdAt: { $gte: startOfToday } }),
    Booking.countDocuments({
      startAt: { $gte: now },
      bookingStatus: { $in: ["CONFIRMED", "ASSIGNED", "DRIVER_ASSIGNED"] },
    }),
    Booking.countDocuments({ bookingStatus: "PENDING_CONFIRMATION" }),
    Booking.countDocuments({ bookingStatus: "PENDING_PAYMENT" }),
    Booking.countDocuments({ bookingStatus: "CONFIRMED" }),
    Booking.countDocuments({ bookingStatus: "IN_PROGRESS" }),
    Booking.countDocuments({ bookingStatus: "COMPLETED" }),
    Booking.countDocuments({ bookingStatus: "CANCELLED" }),
    Refund.countDocuments({ refundStatus: { $in: ["REQUESTED", "PENDING_APPROVAL"] } }),
    Booking.countDocuments({ bookingCategory: { $ne: "TOUR_PACKAGE" } }),
    Booking.countDocuments({ bookingCategory: "TOUR_PACKAGE" }),
  ]);

  return {
    totalBookings,
    todayBookings,
    upcomingBookings,
    pendingConfirmations,
    pendingPayments,
    confirmedBookings,
    activeTrips,
    completedBookings,
    cancelledBookings,
    refundRequests,
    vehicleBookings,
    tourBookings,
  };
};

export const resendBookingNotification = async (actorUser, bookingId) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw new ApiError(404, "Booking not found");

  const notif = await notificationService.emitBookingEvent({
    userId: booking.customerId,
    bookingId: booking._id,
    event: `BOOKING_${booking.bookingStatus}`,
    title: `Booking Update — ${booking.bookingReference}`,
    message: `Your booking ${booking.bookingReference} is currently ${booking.bookingStatus.replaceAll("_", " ")}.`,
    metadata: { bookingId: booking._id.toString(), bookingReference: booking.bookingReference },
  });

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_BOOKING_NOTIFICATION_RESENT",
    entityType: "Booking",
    entityId: booking._id.toString(),
    changes: { status: booking.bookingStatus },
  });

  return notif;
};
