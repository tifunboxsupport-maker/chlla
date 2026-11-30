import mongoose from "mongoose";
import { ActivityLog, Booking, Review } from "../../models/index.js";
import { ApiError } from "../../utils/ApiError.js";
import { notificationService } from "../../utils/notifications.js";

// ==================== CUSTOMER REVIEWS ====================

export const getEligibleBookingsForReview = async (userId) => {
  const [completedBookings, existingReviews] = await Promise.all([
    Booking.find({ customerId: userId, bookingStatus: "COMPLETED" })
      .select(
        "bookingReference bookingCategory bookingType vehicleId tourPackageId vehicleSnapshot tourSnapshot startAt endAt"
      )
      .sort({ createdAt: -1 })
      .limit(50)
      .lean(),
    Review.find({ userId }).select("bookingId").lean(),
  ]);

  const reviewedBookingIds = new Set(
    existingReviews.map((r) => r.bookingId.toString())
  );

  const eligibleBookings = completedBookings.filter(
    (b) => !reviewedBookingIds.has(b._id.toString())
  );

  return { eligibleBookings };
};

export const createReview = async (userId, payload) => {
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
      "Reviews can only be submitted after the booking is COMPLETED"
    );
  }

  const isTour = booking.bookingCategory === "TOUR_PACKAGE";
  const expectedTargetType = isTour ? "TOUR_PACKAGE" : "VEHICLE";
  if (payload.targetType !== expectedTargetType) {
    throw new ApiError(
      400,
      `This booking can only be reviewed as ${expectedTargetType}`
    );
  }

  const expectedTargetId = isTour ? booking.tourPackageId : booking.vehicleId;
  if (!expectedTargetId) {
    throw new ApiError(400, "Booking does not have a valid review target");
  }
  if (
    payload.targetId &&
    String(payload.targetId) !== String(expectedTargetId)
  ) {
    throw new ApiError(
      400,
      "Cannot review a vehicle or tour package unrelated to this booking"
    );
  }

  const existing = await Review.findOne({
    userId,
    bookingId: booking._id,
  });
  if (existing) {
    throw new ApiError(409, "You have already submitted a review for this booking");
  }

  const targetTitle = isTour
    ? booking.tourSnapshot?.name || "Tour Package"
    : booking.vehicleSnapshot?.vehicleName || "Vehicle Rental";

  const review = await Review.create({
    userId,
    bookingId: booking._id,
    bookingReference: booking.bookingReference,
    bookingCategory: booking.bookingCategory || "VEHICLE_RENTAL",
    targetType: expectedTargetType,
    targetId: expectedTargetId,
    targetTitle,
    rating: payload.rating,
    categoryRatings: payload.categoryRatings || {},
    title: payload.title || "",
    comment: payload.comment,
    attachments: payload.attachments || [],
    moderationStatus: "PENDING",
  });

  await ActivityLog.create({
    actorUserId: userId,
    action: "CUSTOMER_REVIEW_SUBMITTED",
    entityType: "Review",
    entityId: review._id.toString(),
    changes: {
      bookingReference: booking.bookingReference,
      rating: review.rating,
    },
  });

  await notificationService.emitBookingEvent({
    userId,
    bookingId: booking._id,
    event: "REVIEW_SUBMITTED",
    title: "Review Submitted",
    message: `Thank you! Your review for ${booking.bookingReference} has been received and is pending moderation.`,
    metadata: { reviewId: review._id.toString() },
  });

  return review;
};

export const listMyReviews = async (userId) => {
  const reviews = await Review.find({ userId })
    .populate("bookingId", "bookingReference bookingCategory startAt endAt")
    .sort({ createdAt: -1 })
    .lean();
  return { reviews };
};

export const updateMyReview = async (userId, id, payload) => {
  const review = await Review.findOne({ _id: id, userId }).select("+editHistory");
  if (!review) {
    throw new ApiError(404, "Review not found");
  }
  if (review.moderationStatus === "REJECTED") {
    throw new ApiError(400, "Rejected reviews cannot be edited");
  }

  review.editHistory.push({
    previousRating: review.rating,
    previousComment: review.comment,
    editedAt: new Date(),
  });
  if (payload.rating !== undefined) review.rating = payload.rating;
  if (payload.title !== undefined) review.title = payload.title;
  if (payload.comment !== undefined) review.comment = payload.comment;
  review.moderationStatus = "PENDING";
  await review.save();

  return review;
};

// ==================== PUBLIC REVIEWS & RATING AGGREGATION ====================

export const getPublicTargetReviews = async (targetType, targetId, { page = 1, limit = 10 } = {}) => {
  const objectTargetId = new mongoose.Types.ObjectId(targetId);
  const matchFilter = {
    targetType,
    targetId: objectTargetId,
    moderationStatus: "APPROVED",
    status: "PUBLISHED",
  };

  const parsedPage = Math.max(1, Number(page) || 1);
  const parsedLimit = Math.min(50, Math.max(1, Number(limit) || 10));
  const skip = (parsedPage - 1) * parsedLimit;

  const [reviews, agg] = await Promise.all([
    Review.find(matchFilter)
      .populate("userId", "fullName")
      .select("userId rating categoryRatings title comment attachments adminResponse createdAt bookingReference")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parsedLimit)
      .lean(),
    Review.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: null,
          totalApproved: { $sum: 1 },
          averageRating: { $avg: "$rating" },
          star5: { $sum: { $cond: [{ $eq: ["$rating", 5] }, 1, 0] } },
          star4: { $sum: { $cond: [{ $eq: ["$rating", 4] }, 1, 0] } },
          star3: { $sum: { $cond: [{ $eq: ["$rating", 3] }, 1, 0] } },
          star2: { $sum: { $cond: [{ $eq: ["$rating", 2] }, 1, 0] } },
          star1: { $sum: { $cond: [{ $eq: ["$rating", 1] }, 1, 0] } },
        },
      },
    ]),
  ]);

  const summary = agg[0] || {
    totalApproved: 0,
    averageRating: 0,
    star5: 0,
    star4: 0,
    star3: 0,
    star2: 0,
    star1: 0,
  };

  return {
    summary: {
      totalApproved: summary.totalApproved,
      averageRating: Number((summary.averageRating || 0).toFixed(2)),
      distribution: {
        5: summary.star5,
        4: summary.star4,
        3: summary.star3,
        2: summary.star2,
        1: summary.star1,
      },
    },
    reviews: reviews.map((r) => ({
      _id: r._id,
      reviewerName: r.userId?.fullName || "Verified Traveler",
      isVerifiedBooking: true,
      rating: r.rating,
      categoryRatings: r.categoryRatings,
      title: r.title,
      comment: r.comment,
      attachments: r.attachments,
      adminResponse: r.adminResponse?.text ? r.adminResponse : null,
      createdAt: r.createdAt,
    })),
  };
};

// ==================== ADMIN MODERATION & RESPONSES ====================

export const listAdminReviews = async ({
  page = 1,
  limit = 20,
  moderationStatus,
  bookingCategory,
  rating,
  search,
}) => {
  const filter = {};
  if (moderationStatus) filter.moderationStatus = moderationStatus;
  if (bookingCategory) filter.bookingCategory = bookingCategory;
  if (rating) filter.rating = Number(rating);
  if (search) {
    const safe = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(safe, "i");
    filter.$or = [
      { bookingReference: regex },
      { targetTitle: regex },
      { title: regex },
      { comment: regex },
    ];
  }

  const parsedPage = Math.max(1, Number(page) || 1);
  const parsedLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (parsedPage - 1) * parsedLimit;

  const [reviews, total] = await Promise.all([
    Review.find(filter)
      .select("+moderationReason +moderationHistory")
      .populate("userId", "fullName email")
      .populate("bookingId", "bookingReference bookingCategory")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parsedLimit)
      .lean(),
    Review.countDocuments(filter),
  ]);

  return {
    reviews,
    pagination: {
      total,
      page: parsedPage,
      limit: parsedLimit,
      totalPages: Math.ceil(total / parsedLimit),
    },
  };
};

export const getAdminReviewById = async (id) => {
  const review = await Review.findById(id)
    .select("+moderationReason +moderationHistory +editHistory")
    .populate("userId", "fullName email phone")
    .populate("bookingId", "bookingReference bookingCategory startAt endAt")
    .lean();
  if (!review) throw new ApiError(404, "Review not found");
  return review;
};

export const moderateReview = async (
  actorUser,
  id,
  { moderationStatus, reason = "" }
) => {
  const review = await Review.findById(id).select(
    "+moderationReason +moderationHistory"
  );
  if (!review) throw new ApiError(404, "Review not found");

  const prevStatus = review.moderationStatus;
  review.moderationStatus = moderationStatus;
  review.moderationReason = reason;
  review.status = moderationStatus === "HIDDEN" ? "HIDDEN" : "PUBLISHED";
  review.moderationHistory.push({
    fromStatus: prevStatus,
    toStatus: moderationStatus,
    reason,
    moderatedBy: actorUser.id,
    moderatedAt: new Date(),
  });
  await review.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_REVIEW_MODERATED",
    entityType: "Review",
    entityId: review._id.toString(),
    changes: { fromStatus: prevStatus, toStatus: moderationStatus, reason },
  });

  if (["APPROVED", "REJECTED"].includes(moderationStatus)) {
    await notificationService.emitBookingEvent({
      userId: review.userId,
      bookingId: review.bookingId,
      event: `REVIEW_${moderationStatus}`,
      title: `Your review was ${moderationStatus.toLowerCase()}`,
      message:
        moderationStatus === "APPROVED"
          ? `Your review for ${review.targetTitle || review.bookingReference} is now published.`
          : `Your review for ${review.targetTitle || review.bookingReference} could not be published.`,
      metadata: { reviewId: review._id.toString() },
    });
  }

  return review;
};

export const respondToReview = async (actorUser, id, { text }) => {
  const review = await Review.findById(id);
  if (!review) throw new ApiError(404, "Review not found");
  if (review.moderationStatus !== "APPROVED") {
    throw new ApiError(400, "Official admin responses can only be published on APPROVED reviews");
  }

  const isEdit = Boolean(review.adminResponse?.respondedAt);
  review.adminResponse = {
    text,
    respondedBy: actorUser.id,
    respondedAt: review.adminResponse?.respondedAt || new Date(),
    editedAt: isEdit ? new Date() : null,
  };
  await review.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_REVIEW_RESPONDED",
    entityType: "Review",
    entityId: review._id.toString(),
    changes: { isEdit },
  });

  await notificationService.emitBookingEvent({
    userId: review.userId,
    bookingId: review.bookingId,
    event: "REVIEW_ADMIN_RESPONSE",
    title: "Official response to your review",
    message: `Our team responded to your review for ${review.targetTitle || review.bookingReference}.`,
    metadata: { reviewId: review._id.toString() },
  });

  return review;
};

export const getReviewStats = async () => {
  const [total, pending, approved, rejected, hidden, flagged, avgAgg] =
    await Promise.all([
      Review.countDocuments(),
      Review.countDocuments({ moderationStatus: "PENDING" }),
      Review.countDocuments({ moderationStatus: "APPROVED" }),
      Review.countDocuments({ moderationStatus: "REJECTED" }),
      Review.countDocuments({ moderationStatus: "HIDDEN" }),
      Review.countDocuments({ moderationStatus: "FLAGGED" }),
      Review.aggregate([
        { $match: { moderationStatus: "APPROVED" } },
        { $group: { _id: null, avg: { $avg: "$rating" } } },
      ]),
    ]);

  return {
    total,
    pending,
    approved,
    rejected,
    hidden,
    flagged,
    averageApprovedRating: Number((avgAgg[0]?.avg || 0).toFixed(2)),
  };
};
