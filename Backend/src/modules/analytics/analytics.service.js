import mongoose from "mongoose";
import {
  ActivityLog,
  Booking,
  Coupon,
  CouponRedemption,
  LeadEnquiry,
  LeadEvent,
  Payment,
  PromotionalCampaign,
  Refund,
  Review,
  SiteSettings,
  TourDeparture,
  TourEnquiry,
  User,
} from "../../models/index.js";
import { ApiError } from "../../utils/ApiError.js";
import {
  generateCsvBuffer,
  generatePdfBuffer,
  generateXlsxBuffer,
} from "../../utils/reportExporter.js";

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

export function resolveDateRange({ preset = "LAST_30_DAYS", startDate, endDate } = {}) {
  const now = new Date();
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
  const endOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

  let start = null;
  let end = endOfDay(now);

  switch (preset) {
    case "TODAY":
      start = startOfDay(now);
      break;
    case "YESTERDAY": {
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      start = startOfDay(y);
      end = endOfDay(y);
      break;
    }
    case "LAST_7_DAYS": {
      const d = new Date(now);
      d.setDate(d.getDate() - 6);
      start = startOfDay(d);
      break;
    }
    case "LAST_30_DAYS": {
      const d = new Date(now);
      d.setDate(d.getDate() - 29);
      start = startOfDay(d);
      break;
    }
    case "THIS_MONTH":
      start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      break;
    case "PREVIOUS_MONTH":
      start = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
      end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
      break;
    case "THIS_YEAR":
      start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      break;
    case "CUSTOM": {
      if (startDate) {
        const s = new Date(startDate);
        if (Number.isNaN(s.getTime())) throw new ApiError(400, "Invalid startDate");
        start = startOfDay(s);
      }
      if (endDate) {
        const e = new Date(endDate);
        if (Number.isNaN(e.getTime())) throw new ApiError(400, "Invalid endDate");
        end = endOfDay(e);
      }
      if (start && end && start > end) {
        throw new ApiError(400, "startDate cannot be after endDate");
      }
      break;
    }
    case "ALL":
    default:
      start = null;
      end = null;
      break;
  }

  const rangeFilter = {};
  if (start || end) {
    rangeFilter.createdAt = {};
    if (start) rangeFilter.createdAt.$gte = start;
    if (end) rangeFilter.createdAt.$lte = end;
  }

  const label =
    start && end
      ? `${start.toISOString().slice(0, 10)} to ${end.toISOString().slice(0, 10)}`
      : preset;

  return { preset, start, end, rangeFilter, label };
}

// ==================== 1. OVERVIEW DASHBOARD ====================

export const getOverviewAnalytics = async (query) => {
  const { rangeFilter, label } = resolveDateRange(query);
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);

  const bookingFilter = {
    ...rangeFilter,
    ...(query.bookingCategory ? { bookingCategory: query.bookingCategory } : {}),
  };

  const [
    bookingAgg,
    todayBookings,
    monthBookings,
    totalCustomers,
    newCustomers,
    paymentAgg,
    refundAgg,
    leadStats,
    tourEnqStats,
  ] = await Promise.all([
    Booking.aggregate([
      { $match: bookingFilter },
      {
        $group: {
          _id: null,
          totalBookings: { $sum: 1 },
          totalBookingValue: { $sum: "$totalEstimatedPayable" },
          confirmedBookings: {
            $sum: {
              $cond: [
                { $in: ["$bookingStatus", ["CONFIRMED", "ASSIGNED", "DRIVER_ASSIGNED", "IN_PROGRESS"]] },
                1,
                0,
              ],
            },
          },
          pendingBookings: {
            $sum: {
              $cond: [
                { $in: ["$bookingStatus", ["DRAFT", "PENDING_CONFIRMATION", "PENDING_PAYMENT"]] },
                1,
                0,
              ],
            },
          },
          completedBookings: {
            $sum: { $cond: [{ $eq: ["$bookingStatus", "COMPLETED"] }, 1, 0] },
          },
          cancelledBookings: {
            $sum: {
              $cond: [{ $in: ["$bookingStatus", ["CANCELLED", "CANCELLATION_REQUESTED", "REJECTED"]] }, 1, 0],
            },
          },
        },
      },
    ]),
    Booking.countDocuments({ createdAt: { $gte: todayStart } }),
    Booking.countDocuments({ createdAt: { $gte: monthStart } }),
    User.countDocuments({ userType: "CUSTOMER", deletedAt: null }),
    User.countDocuments({ userType: "CUSTOMER", deletedAt: null, ...rangeFilter }),
    Payment.aggregate([
      { $match: rangeFilter },
      {
        $group: {
          _id: null,
          collectedAmount: {
            $sum: {
              $cond: [
                { $in: ["$paymentStatus", ["CAPTURED", "REFUNDED", "PARTIALLY_REFUNDED"]] },
                "$amount",
                0,
              ],
            },
          },
          pendingPaymentAmount: {
            $sum: {
              $cond: [
                { $in: ["$paymentStatus", ["CREATED", "PENDING", "AUTHORIZED"]] },
                "$amount",
                0,
              ],
            },
          },
          successfulPayments: {
            $sum: {
              $cond: [
                { $in: ["$paymentStatus", ["CAPTURED", "REFUNDED", "PARTIALLY_REFUNDED"]] },
                1,
                0,
              ],
            },
          },
          pendingPayments: {
            $sum: {
              $cond: [
                { $in: ["$paymentStatus", ["CREATED", "PENDING", "AUTHORIZED"]] },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
    Refund.aggregate([
      { $match: { ...rangeFilter, refundStatus: "PROCESSED" } },
      { $group: { _id: null, totalRefunded: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
    LeadEnquiry.aggregate([
      { $match: rangeFilter },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          converted: { $sum: { $cond: [{ $eq: ["$status", "CONVERTED"] }, 1, 0] } },
        },
      },
    ]),
    TourEnquiry.aggregate([
      { $match: rangeFilter },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          converted: { $sum: { $cond: [{ $eq: ["$status", "CONVERTED"] }, 1, 0] } },
        },
      },
    ]),
  ]);

  const b = bookingAgg[0] || {};
  const p = paymentAgg[0] || {};
  const r = refundAgg[0] || {};
  const l1 = leadStats[0] || {};
  const l2 = tourEnqStats[0] || {};

  const collectedAmount = round2(p.collectedAmount);
  const refundedAmount = round2(r.totalRefunded);

  return {
    rangeLabel: label,
    bookings: {
      total: b.totalBookings || 0,
      today: todayBookings,
      thisMonth: monthBookings,
      confirmed: b.confirmedBookings || 0,
      pending: b.pendingBookings || 0,
      completed: b.completedBookings || 0,
      cancelled: b.cancelledBookings || 0,
      totalBookingValue: round2(b.totalBookingValue),
    },
    customers: {
      total: totalCustomers,
      newInRange: newCustomers,
    },
    financials: {
      collectedRevenue: collectedAmount,
      pendingPaymentAmount: round2(p.pendingPaymentAmount),
      pendingPaymentsCount: p.pendingPayments || 0,
      successfulPaymentsCount: p.successfulPayments || 0,
      refundedAmount,
      refundsCount: r.count || 0,
      netCollectedAfterRefunds: round2(collectedAmount - refundedAmount),
    },
    enquiries: {
      total: (l1.total || 0) + (l2.total || 0),
      converted: (l1.converted || 0) + (l2.converted || 0),
    },
  };
};

// ==================== 2. FINANCIAL & REVENUE REPORTS ====================

export const getRevenueAnalytics = async (query) => {
  const { rangeFilter, label } = resolveDateRange(query);

  const [
    bookingValueByCategory,
    paymentSummary,
    byMethod,
    byStatus,
    dateWisePayments,
    refundSummary,
    recentRefunds,
  ] = await Promise.all([
    Booking.aggregate([
      { $match: rangeFilter },
      {
        $group: {
          _id: "$bookingCategory",
          bookingCount: { $sum: 1 },
          bookingValue: { $sum: "$totalEstimatedPayable" },
        },
      },
    ]),
    Payment.aggregate([
      { $match: rangeFilter },
      {
        $group: {
          _id: null,
          amountCollected: {
            $sum: {
              $cond: [
                { $in: ["$paymentStatus", ["CAPTURED", "REFUNDED", "PARTIALLY_REFUNDED"]] },
                "$amount",
                0,
              ],
            },
          },
          pendingAmount: {
            $sum: {
              $cond: [
                { $in: ["$paymentStatus", ["CREATED", "PENDING", "AUTHORIZED"]] },
                "$amount",
                0,
              ],
            },
          },
          successfulCount: {
            $sum: {
              $cond: [
                { $in: ["$paymentStatus", ["CAPTURED", "REFUNDED", "PARTIALLY_REFUNDED"]] },
                1,
                0,
              ],
            },
          },
          failedCount: {
            $sum: { $cond: [{ $eq: ["$paymentStatus", "FAILED"] }, 1, 0] },
          },
        },
      },
    ]),
    Payment.aggregate([
      {
        $match: {
          ...rangeFilter,
          paymentStatus: { $in: ["CAPTURED", "REFUNDED", "PARTIALLY_REFUNDED"] },
        },
      },
      {
        $group: {
          _id: { $ifNull: ["$paymentMethod", "unspecified"] },
          count: { $sum: 1 },
          amount: { $sum: "$amount" },
        },
      },
      { $sort: { amount: -1 } },
    ]),
    Payment.aggregate([
      { $match: rangeFilter },
      { $group: { _id: "$paymentStatus", count: { $sum: 1 }, amount: { $sum: "$amount" } } },
    ]),
    Payment.aggregate([
      {
        $match: {
          ...rangeFilter,
          paymentStatus: { $in: ["CAPTURED", "REFUNDED", "PARTIALLY_REFUNDED"] },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          collected: { $sum: "$amount" },
          transactions: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Refund.aggregate([
      { $match: { ...rangeFilter, refundStatus: "PROCESSED" } },
      { $group: { _id: null, totalRefunded: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
    Refund.find(rangeFilter)
      .populate("bookingId", "bookingReference bookingCategory")
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
  ]);

  const catMap = {};
  let totalBookingValue = 0;
  for (const row of bookingValueByCategory) {
    catMap[row._id] = { count: row.bookingCount, bookingValue: round2(row.bookingValue) };
    totalBookingValue += row.bookingValue;
  }

  const pSum = paymentSummary[0] || {};
  const rSum = refundSummary[0] || {};
  const collected = round2(pSum.amountCollected);
  const refunded = round2(rSum.totalRefunded);

  return {
    rangeLabel: label,
    note: "Booking value reflects estimated/billed booking totals; collected amount reflects captured payments; profit is not computed because expense records are not tracked.",
    summary: {
      totalBookingValue: round2(totalBookingValue),
      amountCollected: collected,
      pendingPaymentAmount: round2(pSum.pendingAmount),
      successfulTransactions: pSum.successfulCount || 0,
      failedTransactions: pSum.failedCount || 0,
      refundAmount: refunded,
      netCollectedAfterRefunds: round2(collected - refunded),
    },
    byBookingCategory: {
      vehicleRental: catMap.VEHICLE_RENTAL || { count: 0, bookingValue: 0 },
      tourPackage: catMap.TOUR_PACKAGE || { count: 0, bookingValue: 0 },
    },
    byPaymentMethod: byMethod,
    byPaymentStatus: byStatus,
    dateWiseRevenue: dateWisePayments,
    recentRefunds,
  };
};

// ==================== 3. VEHICLE RENTAL REPORTS ====================

export const getVehicleAnalytics = async (query) => {
  const { rangeFilter, label } = resolveDateRange(query);
  const match = {
    ...rangeFilter,
    bookingCategory: "VEHICLE_RENTAL",
    ...(query.vehicleId ? { vehicleId: new mongoose.Types.ObjectId(query.vehicleId) } : {}),
  };

  const [totals, byTripType, byVehicle, byCategory] = await Promise.all([
    Booking.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalBookings: { $sum: 1 },
          totalBookingValue: { $sum: "$totalEstimatedPayable" },
          completed: { $sum: { $cond: [{ $eq: ["$bookingStatus", "COMPLETED"] }, 1, 0] } },
          cancelled: { $sum: { $cond: [{ $eq: ["$bookingStatus", "CANCELLED"] }, 1, 0] } },
          selfDrive: { $sum: { $cond: [{ $eq: ["$operatingMode", "SELF_DRIVE"] }, 1, 0] } },
          withDriver: { $sum: { $cond: [{ $ne: ["$operatingMode", "SELF_DRIVE"] }, 1, 0] } },
        },
      },
    ]),
    Booking.aggregate([
      { $match: match },
      { $group: { _id: "$bookingType", count: { $sum: 1 }, value: { $sum: "$totalEstimatedPayable" } } },
      { $sort: { count: -1 } },
    ]),
    Booking.aggregate([
      { $match: match },
      {
        $group: {
          _id: "$vehicleId",
          vehicleName: { $first: "$vehicleSnapshot.vehicleName" },
          bookings: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ["$bookingStatus", "COMPLETED"] }, 1, 0] } },
          cancelled: { $sum: { $cond: [{ $eq: ["$bookingStatus", "CANCELLED"] }, 1, 0] } },
          bookingValue: { $sum: "$totalEstimatedPayable" },
        },
      },
      { $sort: { bookings: -1 } },
      { $limit: 20 },
    ]),
    Booking.aggregate([
      { $match: match },
      {
        $lookup: {
          from: "vehicles",
          localField: "vehicleId",
          foreignField: "_id",
          as: "veh",
        },
      },
      { $unwind: { path: "$veh", preserveNullAndEmptyArrays: true } },
      ...(query.categoryId
        ? [{ $match: { "veh.categoryId": new mongoose.Types.ObjectId(query.categoryId) } }]
        : []),
      {
        $lookup: {
          from: "vehiclecategories",
          localField: "veh.categoryId",
          foreignField: "_id",
          as: "cat",
        },
      },
      { $unwind: { path: "$cat", preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: { $ifNull: ["$cat.name", "Uncategorized"] },
          bookings: { $sum: 1 },
          bookingValue: { $sum: "$totalEstimatedPayable" },
        },
      },
      { $sort: { bookings: -1 } },
    ]),
  ]);

  const t = totals[0] || {};
  return {
    rangeLabel: label,
    summary: {
      totalVehicleBookings: t.totalBookings || 0,
      totalBookingValue: round2(t.totalBookingValue),
      completed: t.completed || 0,
      cancelled: t.cancelled || 0,
      selfDrive: t.selfDrive || 0,
      withDriver: t.withDriver || 0,
    },
    byServiceType: byTripType,
    byVehicle,
    byCategory,
  };
};

// ==================== 4. TOUR PACKAGE REPORTS ====================

export const getTourAnalytics = async (query) => {
  const { rangeFilter, label } = resolveDateRange(query);
  const match = { ...rangeFilter, bookingCategory: "TOUR_PACKAGE" };

  const [summaryAgg, popularTours, departureUtilization] = await Promise.all([
    Booking.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalTourBookings: { $sum: 1 },
          totalPassengers: { $sum: { $ifNull: ["$passengerCount", 0] } },
          totalBookingValue: { $sum: "$totalEstimatedPayable" },
          cancelled: { $sum: { $cond: [{ $eq: ["$bookingStatus", "CANCELLED"] }, 1, 0] } },
          roomsAllocated: { $sum: { $ifNull: ["$tourAllocation.roomsAllocated", 0] } },
        },
      },
    ]),
    Booking.aggregate([
      { $match: match },
      {
        $group: {
          _id: "$tourPackageId",
          tourName: { $first: "$tourSnapshot.name" },
          destination: { $first: "$tourSnapshot.destinationCity" },
          bookings: { $sum: 1 },
          passengers: { $sum: { $ifNull: ["$passengerCount", 0] } },
          bookingValue: { $sum: "$totalEstimatedPayable" },
          cancelled: { $sum: { $cond: [{ $eq: ["$bookingStatus", "CANCELLED"] }, 1, 0] } },
        },
      },
      { $sort: { bookings: -1 } },
      { $limit: 20 },
    ]),
    TourDeparture.find({ status: { $ne: "CANCELLED" } })
      .populate("tourPackageId", "title destinationCity")
      .sort({ departureDate: 1 })
      .limit(20)
      .lean(),
  ]);

  const s = summaryAgg[0] || {};
  const total = s.totalTourBookings || 0;
  const cancelled = s.cancelled || 0;

  return {
    rangeLabel: label,
    summary: {
      totalTourBookings: total,
      totalPassengers: s.totalPassengers || 0,
      totalBookingValue: round2(s.totalBookingValue),
      cancellationRatePercent: total > 0 ? round2((cancelled / total) * 100) : 0,
      tourLinkedRoomsAllocated: s.roomsAllocated || 0,
    },
    popularTours,
    departures: departureUtilization.map((d) => ({
      _id: d._id,
      tourTitle: d.tourPackageId?.title || "Tour",
      destinationCity: d.tourPackageId?.destinationCity || "",
      departureDate: d.departureDate,
      totalSeats: d.totalSeats || 0,
      bookedSeats: d.bookedSeats || 0,
      remainingSeats: Math.max(0, (d.totalSeats || 0) - (d.bookedSeats || 0)),
      utilizationPercent:
        d.totalSeats > 0 ? round2(((d.bookedSeats || 0) / d.totalSeats) * 100) : 0,
    })),
  };
};

// ==================== 5. CUSTOMER & ENQUIRY REPORTS ====================

export const getCustomerAnalytics = async (query) => {
  const { rangeFilter, label } = resolveDateRange(query);

  const [totalCustomers, newCustomers, customerAgg, leadByStatus, leadBySource] =
    await Promise.all([
      User.countDocuments({ userType: "CUSTOMER", deletedAt: null }),
      User.countDocuments({ userType: "CUSTOMER", deletedAt: null, ...rangeFilter }),
      Booking.aggregate([
        { $match: rangeFilter },
        {
          $group: {
            _id: "$customerId",
            bookings: { $sum: 1 },
            completed: { $sum: { $cond: [{ $eq: ["$bookingStatus", "COMPLETED"] }, 1, 0] } },
            totalValue: { $sum: "$totalEstimatedPayable" },
          },
        },
        {
          $lookup: {
            from: "users",
            localField: "_id",
            foreignField: "_id",
            as: "user",
          },
        },
        { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            fullName: "$user.fullName",
            bookings: 1,
            completed: 1,
            totalValue: 1,
          },
        },
        { $sort: { totalValue: -1 } },
      ]),
      LeadEnquiry.aggregate([
        { $match: rangeFilter },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      LeadEnquiry.aggregate([
        { $match: rangeFilter },
        { $group: { _id: "$sourcePage", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);

  const repeatCustomers = customerAgg.filter((c) => c.bookings >= 2).length;
  const completedCustomers = customerAgg.filter((c) => c.completed >= 1).length;
  const totalLeads = leadByStatus.reduce((acc, r) => acc + r.count, 0);
  const convertedLeads = leadByStatus.find((r) => r._id === "CONVERTED")?.count || 0;

  return {
    rangeLabel: label,
    summary: {
      totalRegisteredCustomers: totalCustomers,
      newCustomers,
      repeatCustomers,
      customersWithCompletedBookings: completedCustomers,
      totalWebsiteEnquiries: totalLeads,
      convertedEnquiries: convertedLeads,
      enquiryConversionRatePercent:
        totalLeads > 0 ? round2((convertedLeads / totalLeads) * 100) : 0,
    },
    topCustomers: customerAgg.slice(0, 15),
    enquiriesByStatus: leadByStatus,
    enquiriesBySource: leadBySource,
  };
};

// ==================== 6. MARKETING & REVIEWS REPORTS ====================

export const getMarketingAnalytics = async (query) => {
  const { rangeFilter, label } = resolveDateRange(query);

  const [eventAgg, enquiryTypes, couponAgg, campaignsCount, settings] = await Promise.all([
    LeadEvent.aggregate([
      { $match: rangeFilter },
      { $group: { _id: "$eventType", count: { $sum: 1 } } },
    ]),
    LeadEnquiry.aggregate([
      { $match: rangeFilter },
      { $group: { _id: "$enquiryType", count: { $sum: 1 } } },
    ]),
    CouponRedemption.aggregate([
      { $match: rangeFilter },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          totalDiscount: { $sum: "$discountAmount" },
        },
      },
    ]),
    PromotionalCampaign.countDocuments({ status: "ACTIVE" }),
    SiteSettings.findOne({ key: "MAIN" }).select("searchConsole").lean(),
  ]);

  const events = {};
  for (const row of eventAgg) events[row._id] = row.count;

  const enquiries = {};
  for (const row of enquiryTypes) enquiries[row._id] = row.count;

  return {
    rangeLabel: label,
    clickTracking: {
      phoneClicks: events.PHONE_CLICK || 0,
      whatsappClicks: events.WHATSAPP_CLICK || 0,
      contactForms: events.CONTACT_FORM || 0,
      tourEnquiries: events.TOUR_ENQUIRY || 0,
      vehicleEnquiries: events.VEHICLE_ENQUIRY || 0,
    },
    enquiriesByType: enquiries,
    coupons: {
      activeCouponsCount: await Coupon.countDocuments({ isActive: true }),
      redemptions: couponAgg,
      activeCampaignsCount: campaignsCount,
    },
    externalAnalytics: {
      ga4Configured: Boolean(settings?.searchConsole?.ga4MeasurementId),
      gtmConfigured: Boolean(settings?.searchConsole?.gtmContainerId),
      note: "Website impressions and search traffic metrics require live Google Search Console / GA4 API credentials.",
    },
  };
};

export const getReviewAnalytics = async (query) => {
  const { rangeFilter, label } = resolveDateRange(query);

  const [approvedAgg, byTarget, pendingCount, recentApproved] = await Promise.all([
    Review.aggregate([
      { $match: { ...rangeFilter, moderationStatus: "APPROVED" } },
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
    Review.aggregate([
      { $match: { ...rangeFilter, moderationStatus: "APPROVED" } },
      {
        $group: {
          _id: "$targetType",
          count: { $sum: 1 },
          avgRating: { $avg: "$rating" },
        },
      },
    ]),
    Review.countDocuments({ moderationStatus: "PENDING" }),
    Review.find({ moderationStatus: "APPROVED" })
      .populate("userId", "fullName")
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
  ]);

  const a = approvedAgg[0] || {};
  return {
    rangeLabel: label,
    summary: {
      totalApproved: a.totalApproved || 0,
      averageRating: round2(a.averageRating),
      pendingModerationCount: pendingCount,
      distribution: {
        5: a.star5 || 0,
        4: a.star4 || 0,
        3: a.star3 || 0,
        2: a.star2 || 0,
        1: a.star1 || 0,
      },
    },
    byTargetType: byTarget.map((t) => ({
      targetType: t._id,
      count: t.count,
      averageRating: round2(t.avgRating),
    })),
    recentApproved,
  };
};

// ==================== 7. PAGINATED REPORTS & EXPORTS ====================

export const getPaginatedReport = async (reportType, query) => {
  const { rangeFilter } = resolveDateRange(query);
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const skip = (page - 1) * limit;

  if (reportType === "bookings") {
    const filter = {
      ...rangeFilter,
      ...(query.bookingCategory ? { bookingCategory: query.bookingCategory } : {}),
      ...(query.bookingStatus ? { bookingStatus: query.bookingStatus } : {}),
    };
    const [rows, total] = await Promise.all([
      Booking.find(filter)
        .select("bookingReference bookingCategory bookingType bookingStatus paymentStatus totalEstimatedPayable startAt createdAt")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Booking.countDocuments(filter),
    ]);
    return { rows, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  if (reportType === "payments") {
    const filter = {
      ...rangeFilter,
      ...(query.paymentStatus ? { paymentStatus: query.paymentStatus } : {}),
    };
    const [rows, total] = await Promise.all([
      Payment.find(filter)
        .populate("bookingId", "bookingReference")
        .select("transactionRef gatewayOrderId paymentMethod amount currency paymentStatus createdAt")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Payment.countDocuments(filter),
    ]);
    return { rows, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  if (reportType === "refunds") {
    const [rows, total] = await Promise.all([
      Refund.find(rangeFilter)
        .populate("bookingId", "bookingReference")
        .select("refundRef amount currency refundStatus reason createdAt processedAt")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Refund.countDocuments(rangeFilter),
    ]);
    return { rows, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  throw new ApiError(400, "Unsupported report type");
};

export const exportReport = async (actor, query) => {
  const { reportType, format } = query;
  const { rangeFilter, label } = resolveDateRange(query);

  let headers = [];
  let rows = [];
  let totalsRow = [];
  let title = `${reportType.toUpperCase()} REPORT`;

  if (reportType === "bookings" || reportType === "revenue") {
    const docs = await Booking.find(rangeFilter)
      .select("bookingReference bookingCategory bookingType bookingStatus paymentStatus totalEstimatedPayable createdAt")
      .sort({ createdAt: -1 })
      .limit(2000)
      .lean();
    headers = ["Reference", "Category", "Type", "Status", "Payment Status", "Booking Value (INR)", "Created At"];
    rows = docs.map((d) => [
      d.bookingReference,
      d.bookingCategory,
      d.bookingType,
      d.bookingStatus,
      d.paymentStatus,
      round2(d.totalEstimatedPayable),
      new Date(d.createdAt).toISOString().slice(0, 10),
    ]);
    const totalVal = round2(docs.reduce((acc, d) => acc + (d.totalEstimatedPayable || 0), 0));
    totalsRow = ["TOTAL", `${docs.length} bookings`, "", "", "", totalVal, ""];
  } else if (reportType === "payments") {
    const docs = await Payment.find(rangeFilter)
      .populate("bookingId", "bookingReference")
      .sort({ createdAt: -1 })
      .limit(2000)
      .lean();
    headers = ["Transaction Ref", "Booking Ref", "Method", "Status", "Amount (INR)", "Date"];
    rows = docs.map((d) => [
      d.transactionRef,
      d.bookingId?.bookingReference || "",
      d.paymentMethod || "N/A",
      d.paymentStatus,
      round2(d.amount),
      new Date(d.createdAt).toISOString().slice(0, 10),
    ]);
    const totalAmt = round2(docs.reduce((acc, d) => acc + (d.amount || 0), 0));
    totalsRow = ["TOTAL", `${docs.length} txns`, "", "", totalAmt, ""];
  } else if (reportType === "refunds") {
    const docs = await Refund.find(rangeFilter)
      .populate("bookingId", "bookingReference")
      .sort({ createdAt: -1 })
      .limit(2000)
      .lean();
    headers = ["Refund Ref", "Booking Ref", "Status", "Amount (INR)", "Reason", "Date"];
    rows = docs.map((d) => [
      d.refundRef,
      d.bookingId?.bookingReference || "",
      d.refundStatus,
      round2(d.amount),
      d.reason || "",
      new Date(d.createdAt).toISOString().slice(0, 10),
    ]);
    const totalRef = round2(docs.reduce((acc, d) => acc + (d.amount || 0), 0));
    totalsRow = ["TOTAL", `${docs.length} refunds`, "", totalRef, "", ""];
  } else if (reportType === "vehicles") {
    const data = await getVehicleAnalytics(query);
    title = "VEHICLE PERFORMANCE REPORT";
    headers = ["Vehicle", "Bookings", "Completed", "Cancelled", "Booking Value (INR)"];
    rows = data.byVehicle.map((v) => [
      v.vehicleName || String(v._id),
      v.bookings,
      v.completed,
      v.cancelled,
      round2(v.bookingValue),
    ]);
    totalsRow = [
      "TOTAL",
      data.summary.totalVehicleBookings,
      data.summary.completed,
      data.summary.cancelled,
      data.summary.totalBookingValue,
    ];
  } else if (reportType === "tours") {
    const data = await getTourAnalytics(query);
    title = "TOUR PACKAGE PERFORMANCE REPORT";
    headers = ["Tour Package", "Destination", "Bookings", "Passengers", "Cancelled", "Booking Value (INR)"];
    rows = data.popularTours.map((t) => [
      t.tourName || String(t._id),
      t.destination || "",
      t.bookings,
      t.passengers,
      t.cancelled,
      round2(t.bookingValue),
    ]);
    totalsRow = [
      "TOTAL",
      "",
      data.summary.totalTourBookings,
      data.summary.totalPassengers,
      "",
      data.summary.totalBookingValue,
    ];
  } else if (reportType === "customers") {
    const data = await getCustomerAnalytics(query);
    title = "CUSTOMER ANALYTICS REPORT";
    headers = ["Customer Name", "Bookings", "Completed", "Total Value (INR)"];
    rows = data.topCustomers.map((c) => [
      c.fullName || "Customer",
      c.bookings,
      c.completed,
      round2(c.totalValue),
    ]);
    totalsRow = ["TOTAL", `${data.summary.totalRegisteredCustomers} registered`, "", ""];
  } else if (reportType === "enquiries") {
    const docs = await LeadEnquiry.find(rangeFilter).sort({ createdAt: -1 }).limit(2000).lean();
    title = "WEBSITE ENQUIRIES REPORT";
    headers = ["Type", "Source Page", "Name", "Status", "Pickup", "Drop", "Date"];
    rows = docs.map((d) => [
      d.enquiryType,
      d.sourcePage,
      d.fullName,
      d.status,
      d.pickupLocation || "",
      d.dropLocation || "",
      new Date(d.createdAt).toISOString().slice(0, 10),
    ]);
    totalsRow = ["TOTAL", `${docs.length} enquiries`, "", "", "", "", ""];
  }

  await ActivityLog.create({
    actorUserId: actor.id,
    action: "REPORT_EXPORTED",
    entityType: "Report",
    entityId: `${reportType}:${format}`,
    changes: { reportType, format, rangeLabel: label, rowCount: rows.length },
  });

  const meta = { title, rangeLabel: label, totalsRow };
  if (format === "xlsx") {
    return {
      buffer: generateXlsxBuffer(headers, rows, meta),
      mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      filename: `${reportType}-report.xlsx`,
    };
  }
  if (format === "pdf") {
    return {
      buffer: generatePdfBuffer(headers, rows, meta),
      mimeType: "application/pdf",
      filename: `${reportType}-report.pdf`,
    };
  }
  return {
    buffer: generateCsvBuffer(headers, rows, meta),
    mimeType: "text/csv; charset=utf-8",
    filename: `${reportType}-report.csv`,
  };
};
