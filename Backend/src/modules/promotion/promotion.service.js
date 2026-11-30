import {
  ActivityLog,
  Booking,
  Coupon,
  CouponRedemption,
  CustomerProfile,
  PromotionalCampaign,
  User,
} from "../../models/index.js";
import { ApiError } from "../../utils/ApiError.js";
import {
  percentageOfMoney,
  roundMoney,
  subtractMoney,
} from "../../utils/money.js";
import { sendFcmToUser } from "../../utils/notifications.js";

// ==================== COUPON VALIDATION & RESERVATION ENGINE ====================

export const validateAndCalculateCoupon = async ({
  code,
  userId,
  bookingCategory = "VEHICLE_RENTAL",
  vehicleCategoryId = null,
  tourPackageId = null,
  bookingAmount,
}) => {
  const normalizedCode = String(code || "").trim().toUpperCase();
  if (!normalizedCode) {
    throw new ApiError(400, "Coupon code is required");
  }

  const coupon = await Coupon.findOne({
    code: normalizedCode,
    isArchived: false,
  }).lean();
  if (!coupon) {
    throw new ApiError(404, "Invalid coupon code");
  }
  if (!coupon.isActive) {
    throw new ApiError(400, "This coupon is currently inactive");
  }

  const now = new Date();
  if (now < new Date(coupon.startDate)) {
    throw new ApiError(400, "This coupon is not active yet");
  }
  if (now > new Date(coupon.expiryDate)) {
    throw new ApiError(400, "This coupon has expired");
  }

  if (
    coupon.totalUsageLimit !== null &&
    coupon.totalUsageLimit !== undefined &&
    coupon.usedCount + coupon.reservedCount >= coupon.totalUsageLimit
  ) {
    throw new ApiError(409, "Coupon global usage limit has been reached");
  }

  if (
    Array.isArray(coupon.restrictedUserIds) &&
    coupon.restrictedUserIds.length > 0 &&
    !coupon.restrictedUserIds.some((id) => id.toString() === String(userId))
  ) {
    throw new ApiError(403, "This coupon is not eligible for your account");
  }

  if (
    Array.isArray(coupon.eligibleBookingTypes) &&
    coupon.eligibleBookingTypes.length > 0 &&
    !coupon.eligibleBookingTypes.includes(bookingCategory)
  ) {
    throw new ApiError(400, `Coupon is not valid for ${bookingCategory} bookings`);
  }

  if (
    bookingCategory === "VEHICLE_RENTAL" &&
    Array.isArray(coupon.eligibleVehicleCategoryIds) &&
    coupon.eligibleVehicleCategoryIds.length > 0 &&
    (!vehicleCategoryId ||
      !coupon.eligibleVehicleCategoryIds.some(
        (id) => id.toString() === String(vehicleCategoryId)
      ))
  ) {
    throw new ApiError(400, "Coupon is not valid for this vehicle category");
  }

  if (
    bookingCategory === "TOUR_PACKAGE" &&
    Array.isArray(coupon.eligibleTourPackageIds) &&
    coupon.eligibleTourPackageIds.length > 0 &&
    (!tourPackageId ||
      !coupon.eligibleTourPackageIds.some(
        (id) => id.toString() === String(tourPackageId)
      ))
  ) {
    throw new ApiError(400, "Coupon is not valid for this tour package");
  }

  const originalAmount = roundMoney(bookingAmount);
  if (originalAmount < Number(coupon.minBookingAmount || 0)) {
    throw new ApiError(
      400,
      `Minimum booking amount of INR ${coupon.minBookingAmount} is required for this coupon`
    );
  }

  const userRedemptions = await CouponRedemption.countDocuments({
    couponId: coupon._id,
    userId,
    status: { $in: ["RESERVED", "CONFIRMED"] },
  });
  if (userRedemptions >= Number(coupon.perUserLimit || 1)) {
    throw new ApiError(400, "You have already reached the usage limit for this coupon");
  }

  if (coupon.firstBookingOnly || coupon.newCustomerOnly || coupon.minCustomerBookings > 0) {
    const priorBookings = await Booking.countDocuments({
      customerId: userId,
      bookingStatus: { $nin: ["CANCELLED", "REJECTED", "EXPIRED"] },
    });
    if ((coupon.firstBookingOnly || coupon.newCustomerOnly) && priorBookings > 0) {
      throw new ApiError(400, "This coupon is valid only on your first booking");
    }
    if (coupon.minCustomerBookings > 0 && priorBookings < coupon.minCustomerBookings) {
      throw new ApiError(
        400,
        `Requires at least ${coupon.minCustomerBookings} completed/active booking(s)`
      );
    }
  }

  let discountAmount = 0;
  if (coupon.discountType === "PERCENTAGE") {
    discountAmount = percentageOfMoney(originalAmount, coupon.discountValue);
    if (
      coupon.maxDiscountAmount !== null &&
      coupon.maxDiscountAmount !== undefined &&
      discountAmount > Number(coupon.maxDiscountAmount)
    ) {
      discountAmount = roundMoney(coupon.maxDiscountAmount);
    }
  } else if (coupon.discountType === "FIXED_AMOUNT") {
    discountAmount = roundMoney(coupon.discountValue);
  } else if (coupon.discountType === "FLAT_PRICE") {
    const flatTarget = roundMoney(coupon.discountValue);
    discountAmount =
      originalAmount > flatTarget ? subtractMoney(originalAmount, flatTarget) : 0;
  }

  if (discountAmount > originalAmount) {
    discountAmount = originalAmount;
  }

  const finalAmount = Math.max(0, subtractMoney(originalAmount, discountAmount));

  return {
    coupon,
    snapshot: {
      couponId: coupon._id,
      code: coupon.code,
      name: coupon.name,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      originalAmount,
      discountAmount,
      finalPayableAmount: finalAmount,
    },
  };
};

export const reserveCouponForBooking = async ({
  coupon,
  userId,
  bookingId,
  bookingCategory,
  originalAmount,
  discountAmount,
  finalAmount,
}) => {
  const filter = {
    _id: coupon._id,
    isActive: true,
    isArchived: false,
  };
  if (coupon.totalUsageLimit !== null && coupon.totalUsageLimit !== undefined) {
    filter.$expr = {
      $lt: [{ $add: ["$usedCount", "$reservedCount"] }, coupon.totalUsageLimit],
    };
  }

  const updatedCoupon = await Coupon.findOneAndUpdate(
    filter,
    { $inc: { reservedCount: 1 } },
    { new: true }
  );
  if (!updatedCoupon) {
    throw new ApiError(409, "Coupon usage limit reached concurrently");
  }

  const redemption = await CouponRedemption.create({
    couponId: coupon._id,
    couponCode: coupon.code,
    bookingId,
    userId,
    bookingCategory,
    originalAmount,
    discountAmount,
    finalAmount,
    status: "RESERVED",
  });

  return redemption;
};

export const confirmCouponRedemption = async (bookingId) => {
  const redemption = await CouponRedemption.findOneAndUpdate(
    { bookingId, status: "RESERVED" },
    { $set: { status: "CONFIRMED", confirmedAt: new Date() } },
    { new: true }
  );
  if (!redemption) return null;

  await Coupon.updateOne(
    { _id: redemption.couponId, reservedCount: { $gte: 1 } },
    { $inc: { reservedCount: -1, usedCount: 1 } }
  );
  return redemption;
};

export const releaseCouponRedemption = async (bookingId) => {
  const redemption = await CouponRedemption.findOneAndUpdate(
    { bookingId, status: "RESERVED" },
    { $set: { status: "RELEASED", releasedAt: new Date() } },
    { new: true }
  );
  if (!redemption) return null;

  await Coupon.updateOne(
    { _id: redemption.couponId, reservedCount: { $gte: 1 } },
    { $inc: { reservedCount: -1 } }
  );
  return redemption;
};

// ==================== PUBLIC / CUSTOMER PROMOTIONS ====================

export const listPublicPromotions = async () => {
  const now = new Date();
  const [campaigns, coupons] = await Promise.all([
    PromotionalCampaign.find({
      status: "ACTIVE",
      startDate: { $lte: now },
      endDate: { $gte: now },
    })
      .populate("couponId", "code name discountType discountValue maxDiscountAmount minBookingAmount expiryDate")
      .sort({ createdAt: -1 })
      .lean(),
    Coupon.find({
      isActive: true,
      isArchived: false,
      startDate: { $lte: now },
      expiryDate: { $gte: now },
      restrictedUserIds: { $size: 0 },
    })
      .select("code name description discountType discountValue maxDiscountAmount minBookingAmount eligibleBookingTypes expiryDate firstBookingOnly")
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
  ]);

  return { campaigns, coupons };
};

export const listEligiblePromotions = async (userId, { bookingCategory } = {}) => {
  const now = new Date();
  const filter = {
    isActive: true,
    isArchived: false,
    startDate: { $lte: now },
    expiryDate: { $gte: now },
    $or: [
      { restrictedUserIds: { $size: 0 } },
      { restrictedUserIds: userId },
    ],
  };
  if (bookingCategory) {
    filter.$and = [
      {
        $or: [
          { eligibleBookingTypes: { $size: 0 } },
          { eligibleBookingTypes: bookingCategory },
        ],
      },
    ];
  }

  const coupons = await Coupon.find(filter)
    .select("code name description discountType discountValue maxDiscountAmount minBookingAmount eligibleBookingTypes expiryDate firstBookingOnly")
    .sort({ createdAt: -1 })
    .lean();

  return { coupons };
};

// ==================== ADMIN COUPONS, CAMPAIGNS & STATS ====================

export const listAdminCoupons = async ({ search, isActive } = {}) => {
  const filter = { isArchived: false };
  if (isActive !== undefined) filter.isActive = isActive === "true" || isActive === true;
  if (search) {
    const safe = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(safe, "i");
    filter.$or = [{ code: regex }, { name: regex }];
  }
  const coupons = await Coupon.find(filter).sort({ createdAt: -1 }).lean();
  return { coupons };
};

export const createCoupon = async (actorUser, payload) => {
  if (new Date(payload.expiryDate) <= new Date(payload.startDate)) {
    throw new ApiError(400, "Expiry date must be after start date");
  }
  const code = payload.code.trim().toUpperCase();
  const existing = await Coupon.findOne({ code });
  if (existing) {
    throw new ApiError(409, `Coupon code ${code} already exists`);
  }

  const coupon = await Coupon.create({
    ...payload,
    code,
    createdBy: actorUser.id,
  });

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_COUPON_CREATED",
    entityType: "Coupon",
    entityId: coupon._id.toString(),
    changes: { code: coupon.code, discountType: coupon.discountType },
  });

  return coupon;
};

export const updateCoupon = async (actorUser, id, payload) => {
  if (payload.code) {
    payload.code = payload.code.trim().toUpperCase();
  }
  const coupon = await Coupon.findByIdAndUpdate(
    id,
    { $set: payload },
    { new: true, runValidators: true }
  );
  if (!coupon) throw new ApiError(404, "Coupon not found");

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_COUPON_UPDATED",
    entityType: "Coupon",
    entityId: coupon._id.toString(),
    changes: payload,
  });

  return coupon;
};

export const deleteOrArchiveCoupon = async (actorUser, id) => {
  const coupon = await Coupon.findById(id);
  if (!coupon) throw new ApiError(404, "Coupon not found");

  if (coupon.usedCount > 0 || coupon.reservedCount > 0) {
    coupon.isArchived = true;
    coupon.isActive = false;
    await coupon.save();
  } else {
    await Coupon.deleteOne({ _id: id });
  }

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_COUPON_REMOVED",
    entityType: "Coupon",
    entityId: id,
    changes: { code: coupon.code, archived: coupon.isArchived },
  });

  return { removed: true, archived: coupon.isArchived };
};

export const getCouponRedemptions = async (couponId) => {
  const redemptions = await CouponRedemption.find({ couponId })
    .populate("userId", "fullName email")
    .populate("bookingId", "bookingReference bookingStatus totalEstimatedPayable")
    .sort({ createdAt: -1 })
    .lean();
  return { redemptions };
};

export const listAdminCampaigns = async () => {
  const campaigns = await PromotionalCampaign.find()
    .populate("couponId", "code name discountType discountValue")
    .sort({ createdAt: -1 })
    .lean();
  return { campaigns };
};

export const createCampaign = async (actorUser, payload) => {
  if (new Date(payload.endDate) <= new Date(payload.startDate)) {
    throw new ApiError(400, "Campaign end date must be after start date");
  }
  const campaign = await PromotionalCampaign.create({
    ...payload,
    createdBy: actorUser.id,
  });

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_CAMPAIGN_CREATED",
    entityType: "PromotionalCampaign",
    entityId: campaign._id.toString(),
    changes: { name: campaign.name, status: campaign.status },
  });

  return campaign;
};

export const updateCampaign = async (actorUser, id, payload) => {
  const campaign = await PromotionalCampaign.findByIdAndUpdate(
    id,
    { $set: payload },
    { new: true, runValidators: true }
  );
  if (!campaign) throw new ApiError(404, "Promotional campaign not found");

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_CAMPAIGN_UPDATED",
    entityType: "PromotionalCampaign",
    entityId: campaign._id.toString(),
    changes: payload,
  });

  return campaign;
};

export const broadcastCampaignOffer = async (actorUser, campaignId) => {
  const campaign = await PromotionalCampaign.findById(campaignId).populate("couponId").lean();
  if (!campaign) throw new ApiError(404, "Campaign not found");

  const consented = await CustomerProfile.find({
    "preferences.notificationPreferences.promotionalUpdates": true,
  })
    .select("userId")
    .limit(500)
    .lean();

  let sentCount = 0;
  for (const prof of consented) {
    await sendFcmToUser({
      userId: prof.userId,
      event: "PROMOTIONAL_CAMPAIGN",
      title: campaign.name,
      message: campaign.couponId
        ? `${campaign.description || campaign.name} Use code ${campaign.couponId.code}!`
        : campaign.description || campaign.name,
      isPromotional: true,
    });
    sentCount += 1;
  }

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_CAMPAIGN_BROADCAST",
    entityType: "PromotionalCampaign",
    entityId: campaignId,
    changes: { recipientCount: sentCount },
  });

  return { recipientCount: sentCount };
};

export const getPromotionStats = async () => {
  const now = new Date();
  const [
    totalCoupons,
    activeCoupons,
    expiredCoupons,
    totalCampaigns,
    activeCampaigns,
    redemptionAgg,
    topCoupons,
  ] = await Promise.all([
    Coupon.countDocuments({ isArchived: false }),
    Coupon.countDocuments({
      isArchived: false,
      isActive: true,
      startDate: { $lte: now },
      expiryDate: { $gte: now },
    }),
    Coupon.countDocuments({
      isArchived: false,
      expiryDate: { $lt: now },
    }),
    PromotionalCampaign.countDocuments(),
    PromotionalCampaign.countDocuments({ status: "ACTIVE" }),
    CouponRedemption.aggregate([
      { $match: { status: { $in: ["RESERVED", "CONFIRMED"] } } },
      {
        $group: {
          _id: null,
          totalRedemptions: { $sum: 1 },
          totalDiscountGiven: { $sum: "$discountAmount" },
        },
      },
    ]),
    Coupon.find({ isArchived: false })
      .sort({ usedCount: -1 })
      .limit(5)
      .select("code name usedCount reservedCount discountType discountValue")
      .lean(),
  ]);

  return {
    totalCoupons,
    activeCoupons,
    expiredCoupons,
    totalCampaigns,
    activeCampaigns,
    totalRedemptions: redemptionAgg[0]?.totalRedemptions || 0,
    totalDiscountGiven: roundMoney(redemptionAgg[0]?.totalDiscountGiven || 0),
    topCoupons,
  };
};
