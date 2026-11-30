import {
  ActivityLog,
  B2BAccount,
  B2BCommission,
  B2BCustomer,
  B2BPaymentLedger,
  B2BPayout,
  Booking,
} from "../../models/index.js";
import { ApiError } from "../../utils/ApiError.js";
import { addMoney, roundMoney, subtractMoney } from "../../utils/money.js";
import { sendFcmToUser } from "../../utils/notifications.js";
import { buildSimplePdfBuffer } from "../../utils/pdfGenerator.js";

const getApprovedAccount = async (userId) => {
  const account = await B2BAccount.findOne({ userId });
  if (!account) {
    throw new ApiError(404, "B2B agent account not found");
  }
  if (account.verificationStatus !== "APPROVED" || account.accountStatus !== "active") {
    throw new ApiError(403, "B2B account is not active or approved");
  }
  return account;
};

export const notifyB2BAgent = async ({
  userId,
  event,
  title,
  message,
  bookingId = null,
  metadata = {},
  idempotencyKey = null,
}) => {
  try {
    return await sendFcmToUser({
      userId,
      event,
      title,
      message,
      bookingId,
      metadata,
      idempotencyKey,
    });
  } catch {
    return null;
  }
};

export const resolveDateRange = ({ preset = "ALL", startDate, endDate } = {}) => {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  switch (String(preset || "ALL").toUpperCase()) {
    case "TODAY":
      return { from: startOfToday, to: now };
    case "LAST_7_DAYS": {
      const from = new Date(startOfToday);
      from.setDate(from.getDate() - 6);
      return { from, to: now };
    }
    case "LAST_30_DAYS": {
      const from = new Date(startOfToday);
      from.setDate(from.getDate() - 29);
      return { from, to: now };
    }
    case "THIS_MONTH":
      return { from: new Date(now.getFullYear(), now.getMonth(), 1), to: now };
    case "CUSTOM": {
      const from = startDate ? new Date(startDate) : null;
      const to = endDate ? new Date(`${String(endDate).slice(0, 10)}T23:59:59.999Z`) : null;
      return {
        from: from && !Number.isNaN(from.getTime()) ? from : null,
        to: to && !Number.isNaN(to.getTime()) ? to : null,
      };
    }
    default:
      return { from: null, to: null };
  }
};

export const getB2BEnhancedDashboard = async (userId, query = {}) => {
  const account = await getApprovedAccount(userId);
  const { from, to } = resolveDateRange(query);

  const dateFilter = {};
  if (from || to) {
    dateFilter.createdAt = {};
    if (from) dateFilter.createdAt.$gte = from;
    if (to) dateFilter.createdAt.$lte = to;
  }

  const bookingFilter = { b2bAccountId: account._id, ...dateFilter };
  const commissionFilter = { b2bAccountId: account._id, ...dateFilter };

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  const [bookings, commissions, todaysBookings, upcomingTrips] = await Promise.all([
    Booking.find(bookingFilter)
      .sort({ createdAt: -1 })
      .select(
        "bookingReference bookingCategory bookingType bookingStatus paymentStatus contactDetails startAt endAt createdAt fareBreakdown b2bSnapshot vehicleSnapshot tourSnapshot"
      )
      .lean(),
    B2BCommission.find(commissionFilter).sort({ bookingDate: -1 }).lean(),
    Booking.countDocuments({
      b2bAccountId: account._id,
      createdAt: { $gte: startOfToday, $lte: endOfToday },
    }),
    Booking.countDocuments({
      b2bAccountId: account._id,
      startAt: { $gte: now },
      bookingStatus: { $in: ["CONFIRMED", "ASSIGNED", "DRIVER_ASSIGNED", "PENDING_PAYMENT"] },
    }),
  ]);

  let completedBookings = 0;
  let cancelledBookings = 0;
  let confirmedBookings = 0;
  let pendingBookings = 0;
  let totalBookingValue = 0;
  let totalB2BPurchaseCost = 0;
  let totalCustomerSellingValue = 0;
  let grossAgentMargin = 0;

  for (const b of bookings) {
    if (b.bookingStatus === "COMPLETED") completedBookings += 1;
    if (b.bookingStatus === "CANCELLED") cancelledBookings += 1;
    if (["CONFIRMED", "ASSIGNED", "DRIVER_ASSIGNED", "IN_PROGRESS", "COMPLETED"].includes(b.bookingStatus)) {
      confirmedBookings += 1;
    }
    if (["PENDING_PAYMENT", "PAYMENT_INITIATED"].includes(b.bookingStatus)) {
      pendingBookings += 1;
    }
    if (b.bookingStatus !== "CANCELLED") {
      const publicVal = Number(b.b2bSnapshot?.publicPrice ?? b.fareBreakdown?.totalAmount ?? 0);
      const b2bCost = Number(b.b2bSnapshot?.b2bPurchasePrice ?? b.fareBreakdown?.totalAmount ?? 0);
      const sellingVal = Number(b.b2bSnapshot?.customerSellingPrice ?? publicVal);
      totalBookingValue = addMoney(totalBookingValue, publicVal);
      totalB2BPurchaseCost = addMoney(totalB2BPurchaseCost, b2bCost);
      totalCustomerSellingValue = addMoney(totalCustomerSellingValue, sellingVal);
      grossAgentMargin = addMoney(
        grossAgentMargin,
        Math.max(0, subtractMoney(sellingVal, b2bCost))
      );
    }
  }

  let commissionEarned = 0;
  let commissionPending = 0;
  let commissionPaid = 0;

  for (const c of commissions) {
    if (c.status === "PENDING") {
      commissionPending = addMoney(commissionPending, c.commissionAmount);
    } else if (["EARNED", "APPROVED"].includes(c.status)) {
      commissionEarned = addMoney(commissionEarned, c.commissionAmount);
    } else if (c.status === "PAID") {
      commissionEarned = addMoney(commissionEarned, c.commissionAmount);
      commissionPaid = addMoney(commissionPaid, c.commissionAmount);
    }
  }

  return {
    account: {
      id: account._id,
      businessName: account.businessName,
      pricingPlan: account.pricingPlan,
      commissionMethod: account.commissionMethod,
      creditFacilityEligible: account.creditFacilityEligible,
      creditLimit: account.creditLimit,
      availableCredit: account.availableCredit,
      walletBalance: account.walletBalance || 0,
      walletTransactions: (account.walletTransactions || []).slice(-10).reverse(),
      permissions: account.permissions,
    },
    dateRange: { preset: query.preset || "ALL", from, to },
    metrics: {
      totalBookings: bookings.length,
      todaysBookings,
      upcomingTrips,
      confirmedBookings,
      pendingBookings,
      completedBookings,
      cancelledBookings,
      totalBookingValue,
      totalB2BPurchaseCost,
      totalCustomerSellingValue,
      grossAgentMargin,
      commissionEarned,
      commissionPending,
      commissionPaid,
    },
    recentBookings: bookings.slice(0, 6),
    recentCommissions: commissions.slice(0, 6),
  };
};

// -------------------- Agent Customer CRM --------------------

export const listB2BCustomers = async (userId, query = {}) => {
  const account = await getApprovedAccount(userId);
  const filter = { b2bAccountId: account._id, isActive: true };
  if (query.search) {
    const regex = new RegExp(String(query.search).trim(), "i");
    filter.$or = [{ fullName: regex }, { phone: regex }, { email: regex }];
  }
  const customers = await B2BCustomer.find(filter).sort({ updatedAt: -1 }).lean();
  return { customers };
};

export const createB2BCustomer = async (userId, input) => {
  const account = await getApprovedAccount(userId);
  const customer = await B2BCustomer.create({
    b2bAccountId: account._id,
    createdByUserId: userId,
    fullName: input.fullName,
    phone: input.phone,
    email: input.email || "",
    address: input.address || "",
    notes: input.notes || "",
  });
  return { customer };
};

export const updateB2BCustomer = async (userId, customerId, input) => {
  const account = await getApprovedAccount(userId);
  const customer = await B2BCustomer.findOne({
    _id: customerId,
    b2bAccountId: account._id,
  });
  if (!customer) {
    throw new ApiError(404, "Customer record not found");
  }
  if (input.fullName !== undefined) customer.fullName = input.fullName;
  if (input.phone !== undefined) customer.phone = input.phone;
  if (input.email !== undefined) customer.email = input.email;
  if (input.address !== undefined) customer.address = input.address;
  if (input.notes !== undefined) customer.notes = input.notes;
  await customer.save();
  return { customer };
};

export const getB2BCustomerDetails = async (userId, customerId) => {
  const account = await getApprovedAccount(userId);
  const customer = await B2BCustomer.findOne({
    _id: customerId,
    b2bAccountId: account._id,
  }).lean();
  if (!customer) {
    throw new ApiError(404, "Customer record not found");
  }

  const bookings = await Booking.find({
    b2bAccountId: account._id,
    $or: [
      { b2bCustomerId: customer._id },
      { "contactDetails.phone": customer.phone },
    ],
  })
    .sort({ startAt: -1 })
    .select(
      "bookingReference bookingCategory bookingType bookingStatus paymentStatus startAt endAt pickupLocation dropLocation fareBreakdown b2bSnapshot"
    )
    .lean();

  const now = new Date();
  const upcomingTrips = bookings.filter(
    (b) => b.startAt && new Date(b.startAt) >= now && b.bookingStatus !== "CANCELLED"
  );

  return { customer, bookings, upcomingTrips };
};

// -------------------- Agent Payment Tracking --------------------

export const listB2BPayments = async (userId, query = {}) => {
  const account = await getApprovedAccount(userId);
  const filter = { b2bAccountId: account._id };
  if (query.status) filter.platformPaymentStatus = query.status;

  const ledgers = await B2BPaymentLedger.find(filter)
    .populate("bookingId", "bookingStatus bookingCategory contactDetails startAt")
    .sort({ createdAt: -1 })
    .lean();

  const summary = ledgers.reduce(
    (acc, row) => ({
      totalCustomerSelling: addMoney(acc.totalCustomerSelling, row.customerSellingAmount),
      totalCustomerCollected: addMoney(acc.totalCustomerCollected, row.customerCollectedAmount),
      totalCustomerBalance: addMoney(acc.totalCustomerBalance, row.customerRemainingBalance),
      totalPlatformPayable: addMoney(acc.totalPlatformPayable, row.platformPayableAmount),
      totalPlatformPaid: addMoney(acc.totalPlatformPaid, row.platformPaidAmount),
      totalPlatformBalance: addMoney(acc.totalPlatformBalance, row.platformRemainingBalance),
    }),
    {
      totalCustomerSelling: 0,
      totalCustomerCollected: 0,
      totalCustomerBalance: 0,
      totalPlatformPayable: 0,
      totalPlatformPaid: 0,
      totalPlatformBalance: 0,
    }
  );

  return { payments: ledgers, summary };
};

export const recordAgentCustomerCollection = async (userId, bookingId, input) => {
  const account = await getApprovedAccount(userId);
  const ledger = await B2BPaymentLedger.findOne({
    bookingId,
    b2bAccountId: account._id,
  });
  if (!ledger) {
    throw new ApiError(404, "Payment ledger not found for this booking");
  }

  const amount = roundMoney(Number(input.amount || 0));
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new ApiError(400, "Collection amount must be greater than zero");
  }

  const newCollected = addMoney(ledger.customerCollectedAmount, amount);
  if (newCollected > ledger.customerSellingAmount) {
    throw new ApiError(
      400,
      `Collected amount cannot exceed customer selling price (₹${ledger.customerSellingAmount})`
    );
  }

  ledger.customerCollectedAmount = newCollected;
  ledger.customerRemainingBalance = Math.max(
    0,
    subtractMoney(ledger.customerSellingAmount, newCollected)
  );
  ledger.transactions.push({
    recordedBy: userId,
    recordedRole: "B2B",
    party: "CUSTOMER_TO_AGENT",
    amount,
    method: input.method || "CASH",
    reference: input.reference || "",
    note: input.note || "Customer payment collected by agent",
  });
  await ledger.save();

  await ActivityLog.create({
    actorUserId: userId,
    action: "B2B_CUSTOMER_COLLECTION_RECORDED",
    entityType: "B2BPaymentLedger",
    entityId: ledger._id.toString(),
    changes: {
      bookingReference: ledger.bookingReference,
      amount,
      customerCollectedAmount: ledger.customerCollectedAmount,
    },
  });

  return { payment: ledger };
};

// -------------------- Booking Assistance --------------------

export const requestBookingAssistance = async (userId, bookingId, message) => {
  const account = await getApprovedAccount(userId);
  const booking = await Booking.findOne({ _id: bookingId, b2bAccountId: account._id });
  if (!booking) {
    throw new ApiError(404, "B2B booking not found");
  }

  booking.timeline.push({
    eventType: "B2B_ASSISTANCE_REQUESTED",
    newValue: booking.bookingStatus,
    note: `Agent assistance request: ${message}`,
    actorId: userId,
    actorRole: "B2B",
  });
  await booking.save();

  await ActivityLog.create({
    actorUserId: userId,
    action: "B2B_BOOKING_ASSISTANCE_REQUESTED",
    entityType: "Booking",
    entityId: booking._id.toString(),
    changes: { bookingReference: booking.bookingReference, message },
  });

  return { bookingReference: booking.bookingReference, status: "REQUESTED" };
};

// -------------------- PDF Documents --------------------

export const generateB2BBookingDocument = async (userId, bookingId, docType = "CONFIRMATION") => {
  const account = await getApprovedAccount(userId);
  const booking = await Booking.findOne({ _id: bookingId, b2bAccountId: account._id }).lean();
  if (!booking) {
    throw new ApiError(404, "B2B booking not found");
  }

  const normalizedType = String(docType || "CONFIRMATION").toUpperCase();
  if (!["CONFIRMATION", "QUOTATION", "INVOICE"].includes(normalizedType)) {
    throw new ApiError(400, "Invalid document type");
  }

  const ledger = await B2BPaymentLedger.findOne({ bookingId: booking._id }).lean();
  const snap = booking.b2bSnapshot || {};

  let docHeading = "BOOKING CONFIRMATION";
  if (normalizedType === "QUOTATION") {
    docHeading = "AGENT QUOTATION";
  } else if (normalizedType === "INVOICE") {
    const hasGst = Boolean(account.gstNumber);
    docHeading = hasGst
      ? "PLATFORM STATEMENT / INVOICE"
      : "PLATFORM RECEIPT (NON-TAX STATEMENT)";
  }

  const productDesc =
    booking.bookingCategory === "VEHICLE_RENTAL"
      ? `${booking.vehicleSnapshot?.vehicleName || "Vehicle"} (${booking.bookingType})`
      : `${booking.tourSnapshot?.name || "Tour Package"} (${booking.tourSnapshot?.durationDays || 1}D)`;

  const lines = [
    { text: `Document Type: ${docHeading}`, size: 11, bold: true },
    `Booking Reference: ${booking.bookingReference}    Status: ${booking.bookingStatus}`,
    `Issued Date: ${new Date().toISOString().slice(0, 10)}`,
    "",
    { text: "Platform Details:", size: 10, bold: true },
    "Challa Brothers Tour & Travels | Varanasi, Uttar Pradesh | +91 79912 73003",
    "",
    { text: "B2B Agent Details:", size: 10, bold: true },
    `Agency: ${account.businessName} | Contact: ${account.contactPerson} (${account.contactPhone})`,
    `GSTIN: ${account.gstNumber || "Not Provided"} | Plan: ${account.pricingPlan}`,
    "",
    { text: "Customer & Travel Details:", size: 10, bold: true },
    `Customer: ${booking.contactDetails?.fullName || ""} | Phone: ${booking.contactDetails?.phone || ""}`,
    `Product: ${productDesc}`,
    `Travel Start: ${booking.startAt ? new Date(booking.startAt).toISOString().slice(0, 10) : "-"} | End: ${booking.endAt ? new Date(booking.endAt).toISOString().slice(0, 10) : "-"}`,
    `Route: ${booking.pickupLocation?.city || "-"} -> ${booking.dropLocation?.city || "-"}`,
    "",
    { text: "Price Breakdown (INR):", size: 10, bold: true },
    `Public Reference Price: INR ${snap.publicPrice ?? booking.fareBreakdown?.totalAmount ?? 0}`,
    `B2B Purchase Base: INR ${snap.b2bPurchaseBase ?? 0} | Taxes: INR ${snap.taxAmount ?? 0}`,
    `Platform Payable Amount: INR ${snap.finalPayableAmount ?? booking.totalEstimatedPayable ?? 0}`,
    `Agent Customer Selling Price: INR ${snap.customerSellingPrice ?? 0}`,
    `Platform Payment Status: ${ledger?.platformPaymentStatus || booking.paymentStatus}`,
    "",
    { text: "Terms & Conditions:", size: 9, bold: true },
    "1. Subject to Challa Brothers Varanasi B2B partner terms & cancellation policy.",
    "2. Customer collections by agent do not constitute platform settlement until verified.",
  ];

  const buffer = buildSimplePdfBuffer({
    title: "Challa Brothers Tour & Travels",
    subtitle: `${docHeading} - ${booking.bookingReference}`,
    lines,
  });

  return {
    filename: `${normalizedType.toLowerCase()}-${booking.bookingReference}.pdf`,
    buffer,
  };
};

// -------------------- Business Reports & CSV --------------------

export const getB2BBusinessReports = async (userId, query = {}) => {
  const account = await getApprovedAccount(userId);
  const { from, to } = resolveDateRange(query);

  const dateFilter = {};
  if (from || to) {
    dateFilter.createdAt = {};
    if (from) dateFilter.createdAt.$gte = from;
    if (to) dateFilter.createdAt.$lte = to;
  }

  const [bookings, commissions, payouts] = await Promise.all([
    Booking.find({ b2bAccountId: account._id, ...dateFilter }).lean(),
    B2BCommission.find({ b2bAccountId: account._id, ...dateFilter }).lean(),
    B2BPayout.find({ b2bAccountId: account._id, ...dateFilter }).sort({ createdAt: -1 }).lean(),
  ]);

  let totalB2BPurchaseCost = 0;
  let totalCustomerSellingValue = 0;
  let grossMargin = 0;
  const vehicleCategoryMap = new Map();
  const tourMap = new Map();

  for (const b of bookings) {
    if (b.bookingStatus === "CANCELLED") continue;
    const b2bCost = Number(b.b2bSnapshot?.b2bPurchasePrice ?? b.totalEstimatedPayable ?? 0);
    const selling = Number(b.b2bSnapshot?.customerSellingPrice ?? b2bCost);
    totalB2BPurchaseCost = addMoney(totalB2BPurchaseCost, b2bCost);
    totalCustomerSellingValue = addMoney(totalCustomerSellingValue, selling);
    grossMargin = addMoney(grossMargin, Math.max(0, subtractMoney(selling, b2bCost)));

    if (b.bookingCategory === "VEHICLE_RENTAL") {
      const cat = b.vehicleSnapshot?.categoryName || b.bookingType || "Vehicle";
      const cur = vehicleCategoryMap.get(cat) || { name: cat, count: 0, revenue: 0 };
      cur.count += 1;
      cur.revenue = addMoney(cur.revenue, selling);
      vehicleCategoryMap.set(cat, cur);
    } else if (b.bookingCategory === "TOUR_PACKAGE") {
      const tName = b.tourSnapshot?.name || "Tour Package";
      const cur = tourMap.get(tName) || { name: tName, count: 0, revenue: 0 };
      cur.count += 1;
      cur.revenue = addMoney(cur.revenue, selling);
      tourMap.set(tName, cur);
    }
  }

  let commissionEarned = 0;
  let pendingCommission = 0;
  for (const c of commissions) {
    if (c.status === "PENDING") pendingCommission = addMoney(pendingCommission, c.commissionAmount);
    if (["EARNED", "APPROVED", "PAID"].includes(c.status)) {
      commissionEarned = addMoney(commissionEarned, c.commissionAmount);
    }
  }

  return {
    dateRange: { preset: query.preset || "ALL", from, to },
    summary: {
      totalBookings: bookings.length,
      activeBookings: bookings.filter((b) => b.bookingStatus !== "CANCELLED").length,
      cancelledBookings: bookings.filter((b) => b.bookingStatus === "CANCELLED").length,
      revenueGenerated: totalCustomerSellingValue,
      b2bPurchaseCosts: totalB2BPurchaseCost,
      customerSellingValue: totalCustomerSellingValue,
      grossMargin,
      commissionEarned,
      pendingCommission,
    },
    payoutHistory: payouts,
    topVehicleCategories: Array.from(vehicleCategoryMap.values()).sort((a, b) => b.count - a.count),
    topTourPackages: Array.from(tourMap.values()).sort((a, b) => b.count - a.count),
    rows: bookings.map((b) => ({
      bookingReference: b.bookingReference,
      date: b.createdAt,
      category: b.bookingCategory,
      customerName: b.contactDetails?.fullName || "",
      status: b.bookingStatus,
      b2bPurchasePrice: b.b2bSnapshot?.b2bPurchasePrice ?? b.totalEstimatedPayable ?? 0,
      customerSellingPrice: b.b2bSnapshot?.customerSellingPrice ?? 0,
      commissionAmount: b.b2bSnapshot?.commissionAmount ?? 0,
    })),
  };
};

export const exportB2BReportsCsv = async (userId, query = {}) => {
  const report = await getB2BBusinessReports(userId, query);
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const headers = [
    "Booking Reference",
    "Date",
    "Category",
    "Customer",
    "Status",
    "B2B Purchase Price",
    "Customer Selling Price",
    "Commission Amount",
  ];
  const csvLines = [
    headers.map(esc).join(","),
    ...report.rows.map((r) =>
      [
        r.bookingReference,
        r.date ? new Date(r.date).toISOString().slice(0, 10) : "",
        r.category,
        r.customerName,
        r.status,
        r.b2bPurchasePrice,
        r.customerSellingPrice,
        r.commissionAmount,
      ]
        .map(esc)
        .join(",")
    ),
  ];
  return csvLines.join("\n");
};
