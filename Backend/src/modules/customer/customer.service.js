import crypto from "crypto";
import {
  ActivityLog,
  Booking,
  CustomerProfile,
  Notification,
  Payment,
  Refund,
  Review,
  SupportTicket,
  User,
  WishlistItem,
} from "../../models/index.js";
import { ApiError } from "../../utils/ApiError.js";
import { notificationService } from "../../utils/notifications.js";

const generateTicketNumber = () =>
  `TKT-${Date.now().toString(36).toUpperCase()}-${crypto
    .randomBytes(2)
    .toString("hex")
    .toUpperCase()}`;

export const getCustomerDashboard = async (userId) => {
  const now = new Date();
  const [
    user,
    profile,
    upcomingBookings,
    previousBookings,
    pendingPayments,
    recentTransactions,
    pendingRefunds,
    unreadNotificationsCount,
    recentNotifications,
    openTicketsCount,
    recentTickets,
  ] = await Promise.all([
    User.findById(userId).select("fullName email phone accountStatus createdAt"),
    CustomerProfile.findOne({ userId }).lean(),
    Booking.find({
      customerId: userId,
      bookingStatus: {
        $in: ["PENDING_PAYMENT", "PENDING_CONFIRMATION", "CONFIRMED", "IN_PROGRESS"],
      },
    })
      .sort({ "schedule.pickupDate": 1, createdAt: -1 })
      .limit(5)
      .populate("vehicleId", "brand model images")
      .lean(),
    Booking.find({
      customerId: userId,
      bookingStatus: { $in: ["COMPLETED", "CANCELLED", "REJECTED", "EXPIRED"] },
    })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("vehicleId", "brand model images")
      .lean(),
    Booking.find({
      customerId: userId,
      bookingStatus: { $in: ["PENDING_PAYMENT", "CONFIRMED"] },
      paymentStatus: { $in: ["UNPAID", "PENDING", "PARTIALLY_PAID", "FAILED"] },
    })
      .select("bookingReference bookingType bookingStatus paymentStatus pricingSnapshot paymentSummary schedule")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Payment.find({ customerId: userId })
      .populate("bookingId", "bookingReference bookingType")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Refund.find({
      customerId: userId,
      refundStatus: { $in: ["REQUESTED", "PENDING_APPROVAL", "APPROVED"] },
    })
      .populate("bookingId", "bookingReference")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Notification.countDocuments({ userId, readAt: null }),
    Notification.find({ userId }).sort({ createdAt: -1 }).limit(5).lean(),
    SupportTicket.countDocuments({
      userId,
      status: { $in: ["OPEN", "IN_PROGRESS", "WAITING_FOR_CUSTOMER"] },
    }),
    SupportTicket.find({ userId }).sort({ lastReplyAt: -1 }).limit(5).lean(),
  ]);

  return {
    user,
    profile,
    stats: {
      upcomingCount: upcomingBookings.length,
      previousCount: previousBookings.length,
      pendingPaymentsCount: pendingPayments.length,
      pendingRefundsCount: pendingRefunds.length,
      unreadNotificationsCount,
      openTicketsCount,
      asOf: now,
    },
    upcomingBookings,
    previousBookings,
    pendingPayments,
    recentTransactions,
    pendingRefunds,
    recentNotifications,
    recentTickets,
  };
};

// ==================== NOTIFICATIONS ====================

export const listCustomerNotifications = async (
  userId,
  { page = 1, limit = 20, unreadOnly }
) => {
  const filter = { userId };
  if (unreadOnly === "true" || unreadOnly === true) {
    filter.readAt = null;
  }

  const parsedPage = Math.max(1, Number(page) || 1);
  const parsedLimit = Math.min(50, Math.max(1, Number(limit) || 20));
  const skip = (parsedPage - 1) * parsedLimit;

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parsedLimit)
      .lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ userId, readAt: null }),
  ]);

  return {
    notifications,
    unreadCount,
    pagination: {
      total,
      page: parsedPage,
      limit: parsedLimit,
      totalPages: Math.ceil(total / parsedLimit),
    },
  };
};

export const markNotificationRead = async (userId, notificationId) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, userId },
    { $set: { readAt: new Date() } },
    { new: true }
  );
  if (!notification) {
    throw new ApiError(404, "Notification not found");
  }
  return notification;
};

export const markAllNotificationsRead = async (userId) => {
  const result = await Notification.updateMany(
    { userId, readAt: null },
    { $set: { readAt: new Date() } }
  );
  return { modifiedCount: result.modifiedCount };
};

// ==================== SUPPORT TICKETS ====================

export const createSupportTicket = async (userId, payload) => {
  if (payload.bookingId) {
    const booking = await Booking.findOne({
      _id: payload.bookingId,
      customerId: userId,
    }).select("_id");
    if (!booking) {
      throw new ApiError(404, "Referenced booking not found");
    }
  }

  const ticket = await SupportTicket.create({
    ticketNumber: generateTicketNumber(),
    userId,
    bookingId: payload.bookingId || null,
    category: payload.category || "GENERAL",
    priority: payload.priority || "MEDIUM",
    subject: payload.subject,
    description: payload.description,
    attachments: payload.attachments || [],
    messages: [
      {
        senderId: userId,
        senderType: "CUSTOMER",
        message: payload.description,
        attachments: payload.attachments || [],
      },
    ],
    lastReplyAt: new Date(),
  });

  await ActivityLog.create({
    actorUserId: userId,
    action: "SUPPORT_TICKET_CREATED",
    entityType: "SupportTicket",
    entityId: ticket._id.toString(),
    changes: { ticketNumber: ticket.ticketNumber, category: ticket.category },
  });

  await notificationService.emitBookingEvent({
    userId,
    bookingId: payload.bookingId || null,
    event: "SUPPORT_TICKET_CREATED",
    title: `Support Ticket ${ticket.ticketNumber} Received`,
    message: `We have received your support request: ${ticket.subject}`,
    metadata: { ticketId: ticket._id.toString(), ticketNumber: ticket.ticketNumber },
  });

  return ticket;
};

export const listCustomerSupportTickets = async (
  userId,
  { page = 1, limit = 20, status }
) => {
  const filter = { userId };
  if (status) filter.status = status;

  const parsedPage = Math.max(1, Number(page) || 1);
  const parsedLimit = Math.min(50, Math.max(1, Number(limit) || 20));
  const skip = (parsedPage - 1) * parsedLimit;

  const [tickets, total] = await Promise.all([
    SupportTicket.find(filter)
      .populate("bookingId", "bookingReference bookingStatus")
      .sort({ lastReplyAt: -1 })
      .skip(skip)
      .limit(parsedLimit)
      .lean(),
    SupportTicket.countDocuments(filter),
  ]);

  return {
    tickets,
    pagination: {
      total,
      page: parsedPage,
      limit: parsedLimit,
      totalPages: Math.ceil(total / parsedLimit),
    },
  };
};

export const getCustomerSupportTicketById = async (userId, ticketId) => {
  const ticket = await SupportTicket.findOne({ _id: ticketId, userId })
    .populate("bookingId", "bookingReference bookingStatus bookingType")
    .populate("messages.senderId", "fullName userType");
  if (!ticket) {
    throw new ApiError(404, "Support ticket not found");
  }
  return ticket;
};

export const replyCustomerSupportTicket = async (userId, ticketId, payload) => {
  const ticket = await SupportTicket.findOne({ _id: ticketId, userId });
  if (!ticket) {
    throw new ApiError(404, "Support ticket not found");
  }
  if (ticket.status === "CLOSED") {
    throw new ApiError(400, "Cannot reply to a closed support ticket");
  }

  ticket.messages.push({
    senderId: userId,
    senderType: "CUSTOMER",
    message: payload.message,
    attachments: payload.attachments || [],
  });
  if (ticket.status === "WAITING_FOR_CUSTOMER" || ticket.status === "RESOLVED") {
    ticket.status = "OPEN";
  }
  ticket.lastReplyAt = new Date();
  await ticket.save();

  return ticket;
};

// ==================== REVIEWS & RATINGS ====================

export const listCustomerReviews = async (userId) => {
  const [reviews, completedBookings] = await Promise.all([
    Review.find({ userId })
      .populate("bookingId", "bookingReference bookingType schedule")
      .sort({ createdAt: -1 })
      .lean(),
    Booking.find({ customerId: userId, bookingStatus: "COMPLETED" })
      .select("bookingReference bookingType vehicleId tourPackageId schedule")
      .populate("vehicleId", "brand model")
      .sort({ createdAt: -1 })
      .limit(25)
      .lean(),
  ]);

  return { reviews, completedBookings };
};

export const createCustomerReview = async (userId, payload) => {
  const booking = await Booking.findOne({
    _id: payload.bookingId,
    customerId: userId,
  });
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }
  if (booking.bookingStatus !== "COMPLETED") {
    throw new ApiError(
      400,
      "Reviews can only be submitted for completed bookings"
    );
  }

  const isTour = booking.bookingCategory === "TOUR_PACKAGE";
  const expectedTargetType = isTour ? "TOUR_PACKAGE" : "VEHICLE";
  const expectedTargetId = isTour ? booking.tourPackageId : booking.vehicleId;
  if (payload.targetType !== expectedTargetType) {
    throw new ApiError(400, `Booking can only be reviewed as ${expectedTargetType}`);
  }
  if (
    expectedTargetId &&
    payload.targetId &&
    String(payload.targetId) !== String(expectedTargetId)
  ) {
    throw new ApiError(400, "Cannot review a target unrelated to this booking");
  }

  const existing = await Review.findOne({
    userId,
    bookingId: payload.bookingId,
  });
  if (existing) {
    throw new ApiError(
      409,
      "You have already reviewed this booking"
    );
  }

  const review = await Review.create({
    userId,
    bookingId: payload.bookingId,
    bookingReference: booking.bookingReference,
    bookingCategory: booking.bookingCategory || "VEHICLE_RENTAL",
    targetType: expectedTargetType,
    targetId: expectedTargetId || payload.targetId,
    targetTitle: payload.targetTitle || "",
    rating: payload.rating,
    title: payload.title || "",
    comment: payload.comment,
    moderationStatus: "PENDING",
  });

  return review;
};

export const updateCustomerReview = async (userId, reviewId, payload) => {
  const review = await Review.findOneAndUpdate(
    { _id: reviewId, userId },
    {
      $set: {
        ...(payload.rating !== undefined && { rating: payload.rating }),
        ...(payload.title !== undefined && { title: payload.title }),
        ...(payload.comment !== undefined && { comment: payload.comment }),
        moderationStatus: "PENDING",
        editedAt: new Date(),
      },
    },
    { new: true, runValidators: true }
  );
  if (!review) {
    throw new ApiError(404, "Review not found");
  }
  return review;
};

export const deleteCustomerReview = async (userId, reviewId) => {
  const review = await Review.findOneAndDelete({ _id: reviewId, userId });
  if (!review) {
    throw new ApiError(404, "Review not found");
  }
  return { deletedId: reviewId };
};

// ==================== WISHLIST / SAVED ITEMS ====================

export const listCustomerWishlist = async (userId) => {
  const items = await WishlistItem.find({ userId })
    .sort({ createdAt: -1 })
    .lean();
  return items;
};

export const addWishlistItem = async (userId, payload) => {
  const item = await WishlistItem.findOneAndUpdate(
    {
      userId,
      itemType: payload.itemType,
      itemId: payload.itemId,
    },
    {
      $set: {
        title: payload.title || "",
        subtitle: payload.subtitle || "",
        imageUrl: payload.imageUrl || "",
      },
    },
    { new: true, upsert: true, runValidators: true }
  );
  return item;
};

export const removeWishlistItem = async (userId, wishlistId) => {
  const item = await WishlistItem.findOneAndDelete({
    _id: wishlistId,
    userId,
  });
  if (!item) {
    throw new ApiError(404, "Saved item not found");
  }
  return { deletedId: wishlistId };
};

// ==================== ACCOUNT DELETION REQUEST ====================

export const requestAccountDeletion = async (userId, { password, reason }) => {
  const user = await User.findById(userId).select("+passwordHash");
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const isValid = await user.comparePassword(password);
  if (!isValid) {
    throw new ApiError(401, "Invalid password");
  }

  const profile = await CustomerProfile.findOneAndUpdate(
    { userId },
    {
      $set: {
        accountDeletionRequestedAt: new Date(),
        accountDeletionReason: reason || "Customer requested account deletion",
      },
    },
    { new: true, upsert: true }
  );

  await ActivityLog.create({
    actorUserId: userId,
    action: "CUSTOMER_ACCOUNT_DELETION_REQUESTED",
    entityType: "User",
    entityId: userId.toString(),
    changes: { reason: reason || "" },
  });

  return {
    requestedAt: profile.accountDeletionRequestedAt,
    message:
      "Your account deletion request has been logged for security review.",
  };
};
