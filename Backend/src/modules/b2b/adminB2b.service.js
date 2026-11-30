import {
  ActivityLog,
  B2BAccount,
  B2BCommission,
  B2BCustomer,
  B2BPaymentLedger,
  B2BPayout,
  B2BPricingRule,
  Booking,
  Vehicle,
} from "../../models/index.js";
import { ApiError } from "../../utils/ApiError.js";
import { addMoney, roundMoney, subtractMoney } from "../../utils/money.js";
import { notifyB2BAgent } from "./b2bWorkspace.service.js";

export const listAdminB2BAgents = async ({
  search,
  verificationStatus,
  accountStatus,
  pricingPlan,
  page = 1,
  limit = 30,
}) => {
  const filter = {};
  if (verificationStatus) filter.verificationStatus = verificationStatus;
  if (accountStatus) filter.accountStatus = accountStatus;
  if (pricingPlan) filter.pricingPlan = pricingPlan;
  if (search) {
    const safe = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [
      { businessName: safe },
      { contactPerson: safe },
      { contactEmail: safe },
      { contactPhone: safe },
      { gstNumber: safe },
    ];
  }

  const skip = (page - 1) * limit;
  const [agents, total] = await Promise.all([
    B2BAccount.find(filter)
      .populate("userId", "fullName email phone accountStatus createdAt")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    B2BAccount.countDocuments(filter),
  ]);

  const agentIds = agents.map((a) => a._id);
  const [bookingStats, commStats] = await Promise.all([
    Booking.aggregate([
      { $match: { b2bAccountId: { $in: agentIds } } },
      {
        $group: {
          _id: "$b2bAccountId",
          totalBookings: { $sum: 1 },
          totalVolume: { $sum: "$fareBreakdown.totalAmount" },
        },
      },
    ]),
    B2BCommission.aggregate([
      { $match: { b2bAccountId: { $in: agentIds } } },
      {
        $group: {
          _id: "$b2bAccountId",
          totalCommission: { $sum: "$commissionAmount" },
        },
      },
    ]),
  ]);

  const bMap = new Map(bookingStats.map((b) => [b._id.toString(), b]));
  const cMap = new Map(commStats.map((c) => [c._id.toString(), c]));

  const enriched = agents.map((a) => {
    const bs = bMap.get(a._id.toString()) || {};
    const cs = cMap.get(a._id.toString()) || {};
    return {
      ...a,
      performance: {
        totalBookings: bs.totalBookings || 0,
        totalVolume: roundMoney(bs.totalVolume || 0),
        totalCommission: roundMoney(cs.totalCommission || 0),
      },
    };
  });

  return {
    agents: enriched,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const updateAdminB2BAgentConfig = async (actorUser, id, payload) => {
  const account = await B2BAccount.findById(id);
  if (!account) throw new ApiError(404, "B2B agent account not found");

  const allowed = [
    "pricingPlan",
    "commissionMethod",
    "commissionConfig",
    "minPayoutAmount",
    "negotiatedPricingEligible",
    "creditFacilityEligible",
    "creditLimit",
    "availableCredit",
    "paymentTerms",
    "permissions",
    "sellingPriceLimits",
    "accountStatus",
    "verificationStatus",
    "adminNotes",
  ];

  const changes = {};
  for (const key of allowed) {
    if (payload[key] !== undefined) {
      account[key] = payload[key];
      changes[key] = payload[key];
    }
  }

  if (payload.verificationStatus === "APPROVED" && !payload.accountStatus) {
    account.accountStatus = "active";
  }
  if (payload.verificationStatus === "SUSPENDED") {
    account.accountStatus = "suspended";
  }
  if (payload.verificationStatus === "INACTIVE") {
    account.accountStatus = "inactive";
  }

  await account.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_B2B_CONFIG_UPDATED",
    entityType: "B2BAccount",
    entityId: account._id.toString(),
    changes,
  });

  return account;
};

export const listB2BPricingRules = async ({ b2bAccountId, productType }) => {
  const filter = {};
  if (b2bAccountId) filter.b2bAccountId = b2bAccountId;
  if (productType) filter.productType = productType;

  const rules = await B2BPricingRule.find(filter)
    .populate("b2bAccountId", "businessName contactPerson")
    .populate("vehicleId", "vehicleName registrationNumber")
    .populate("vehicleCategoryId", "name")
    .populate("tourPackageId", "name")
    .sort({ scope: 1, priority: -1, createdAt: -1 });

  return { rules };
};

export const createB2BPricingRule = async (actorUser, payload) => {
  const rule = await B2BPricingRule.create({
    ...payload,
    createdBy: actorUser.id,
  });

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "B2B_PRICING_RULE_CREATED",
    entityType: "B2BPricingRule",
    entityId: rule._id.toString(),
    changes: { name: rule.name, scope: rule.scope, rateType: rule.rateType, rateValue: rule.rateValue },
  });

  return rule;
};

export const updateB2BPricingRule = async (actorUser, id, payload) => {
  const rule = await B2BPricingRule.findByIdAndUpdate(
    id,
    { ...payload, updatedBy: actorUser.id },
    { new: true, runValidators: true }
  );
  if (!rule) throw new ApiError(404, "B2B pricing rule not found");

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "B2B_PRICING_RULE_UPDATED",
    entityType: "B2BPricingRule",
    entityId: rule._id.toString(),
    changes: payload,
  });

  return rule;
};

export const deleteB2BPricingRule = async (actorUser, id) => {
  const rule = await B2BPricingRule.findByIdAndDelete(id);
  if (!rule) throw new ApiError(404, "B2B pricing rule not found");

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "B2B_PRICING_RULE_DELETED",
    entityType: "B2BPricingRule",
    entityId: id,
    changes: { name: rule.name },
  });

  return { deleted: true };
};

export const listAdminB2BBookings = async ({ b2bAccountId, status, page = 1, limit = 30 }) => {
  const filter = { bookingSource: "B2B_PORTAL" };
  if (b2bAccountId) filter.b2bAccountId = b2bAccountId;
  if (status) filter.bookingStatus = status;

  const skip = (page - 1) * limit;
  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate("b2bAccountId", "businessName contactPerson")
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

export const listAdminB2BCommissions = async ({ b2bAccountId, status, page = 1, limit = 30 }) => {
  const filter = {};
  if (b2bAccountId) filter.b2bAccountId = b2bAccountId;
  if (status) filter.status = status;

  const skip = (page - 1) * limit;
  const [commissions, total] = await Promise.all([
    B2BCommission.find(filter)
      .populate("b2bAccountId", "businessName contactPerson")
      .sort({ bookingDate: -1 })
      .skip(skip)
      .limit(limit),
    B2BCommission.countDocuments(filter),
  ]);

  return {
    commissions,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const updateAdminB2BCommissionStatus = async (actorUser, id, { status, reversalReason }) => {
  const commission = await B2BCommission.findById(id);
  if (!commission) throw new ApiError(404, "Commission record not found");

  const prevStatus = commission.status;
  commission.status = status;
  if (status === "APPROVED") commission.approvedAt = new Date();
  if (status === "PAID") commission.paidAt = new Date();
  if (status === "REVERSED" || status === "CANCELLED") {
    commission.reversedAt = new Date();
    commission.reversalReason = reversalReason || "Adjusted by Admin";
  }
  await commission.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "B2B_COMMISSION_STATUS_UPDATED",
    entityType: "B2BCommission",
    entityId: commission._id.toString(),
    changes: { from: prevStatus, to: status, reversalReason },
  });

  if (status === "APPROVED") {
    const acc = await B2BAccount.findById(commission.b2bAccountId).lean();
    if (acc?.userId) {
      await notifyB2BAgent({
        userId: acc.userId,
        event: "B2B_COMMISSION_APPROVED",
        title: `Commission Approved: ${commission.bookingReference}`,
        message: `Your commission of ₹${commission.commissionAmount} for ${commission.bookingReference} is approved.`,
        bookingId: commission.bookingId,
        idempotencyKey: `b2b-comm-approved-${commission._id}`,
      });
    }
  }

  return commission;
};

export const listAdminB2BPayouts = async ({ b2bAccountId, status }) => {
  const filter = {};
  if (b2bAccountId) filter.b2bAccountId = b2bAccountId;
  if (status) filter.status = status;

  const payouts = await B2BPayout.find(filter)
    .populate("b2bAccountId", "businessName contactPerson contactEmail contactPhone walletBalance")
    .sort({ createdAt: -1 });
  return { payouts };
};

export const processAdminB2BPayout = async (
  actorUser,
  id,
  { status, transactionReference = "", adminRemarks = "" }
) => {
  const payout = await B2BPayout.findById(id);
  if (!payout) throw new ApiError(404, "Payout request not found");

  const prevStatus = payout.status;
  payout.status = status;
  payout.processedBy = actorUser.id;
  if (transactionReference) payout.transactionReference = transactionReference;
  if (adminRemarks) payout.adminRemarks = adminRemarks;

  if (status === "APPROVED") {
    payout.approvedAt = new Date();
    await B2BCommission.updateMany(
      { _id: { $in: payout.commissionIds } },
      { $set: { status: "APPROVED", approvedAt: new Date() } }
    );
  } else if (status === "PAID") {
    if (!payout.approvedAt) payout.approvedAt = new Date();
    payout.paidAt = new Date();
    await B2BCommission.updateMany(
      { _id: { $in: payout.commissionIds } },
      { $set: { status: "PAID", paidAt: new Date() } }
    );
  } else if (status === "REJECTED") {
    await B2BCommission.updateMany(
      { _id: { $in: payout.commissionIds } },
      { $set: { payoutId: null } }
    );
    // Refund deducted amount back to agent wallet if not already rejected
    if (prevStatus !== "REJECTED") {
      const account = await B2BAccount.findById(payout.b2bAccountId);
      if (account) {
        account.walletBalance = addMoney(account.walletBalance || 0, payout.amount);
        account.walletTransactions.push({
          type: "CREDIT",
          amount: payout.amount,
          reason: `Payout ${payout.payoutReference} rejected — refunded to wallet${adminRemarks ? `: ${adminRemarks}` : ""}`,
          bookingReference: payout.payoutReference,
        });
        await account.save();
      }
    }
  }

  await payout.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "B2B_PAYOUT_PROCESSED",
    entityType: "B2BPayout",
    entityId: payout._id.toString(),
    changes: { from: prevStatus, to: status, transactionReference },
  });

  const acc = await B2BAccount.findById(payout.b2bAccountId).lean();
  if (acc?.userId) {
    await notifyB2BAgent({
      userId: acc.userId,
      event: `B2B_PAYOUT_${status}`,
      title: `Payout ${status}: ${payout.payoutReference}`,
      message: `Your payout request ${payout.payoutReference} (₹${payout.amount}) is now ${status}.`,
      idempotencyKey: `b2b-payout-${payout._id}-${status}`,
    });
  }

  return payout;
};

export const listAdminB2BCustomers = async ({ b2bAccountId, search }) => {
  const filter = {};
  if (b2bAccountId) filter.b2bAccountId = b2bAccountId;
  if (search) {
    const safe = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ fullName: safe }, { phone: safe }, { email: safe }];
  }
  const customers = await B2BCustomer.find(filter)
    .populate("b2bAccountId", "businessName contactPerson")
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  return { customers };
};

export const listAdminB2BPayments = async ({ b2bAccountId, status }) => {
  const filter = {};
  if (b2bAccountId) filter.b2bAccountId = b2bAccountId;
  if (status) filter.platformPaymentStatus = status;

  const payments = await B2BPaymentLedger.find(filter)
    .populate("b2bAccountId", "businessName contactPerson creditFacilityEligible creditLimit availableCredit")
    .populate("bookingId", "bookingStatus bookingCategory contactDetails startAt")
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  return { payments };
};

export const recordAdminPlatformSettlement = async (
  actorUser,
  ledgerId,
  { amount, method = "BANK_TRANSFER", reference = "", note = "" }
) => {
  const ledger = await B2BPaymentLedger.findById(ledgerId);
  if (!ledger) throw new ApiError(404, "B2B payment ledger not found");

  const amt = roundMoney(Number(amount || 0));
  if (!Number.isFinite(amt) || amt <= 0) {
    throw new ApiError(400, "Settlement amount must be positive");
  }

  const nextPaid = addMoney(ledger.platformPaidAmount, amt);
  if (nextPaid > ledger.platformPayableAmount) {
    throw new ApiError(
      400,
      `Settlement exceeds platform payable amount (₹${ledger.platformPayableAmount})`
    );
  }

  ledger.platformPaidAmount = nextPaid;
  ledger.platformRemainingBalance = Math.max(
    0,
    subtractMoney(ledger.platformPayableAmount, nextPaid)
  );
  ledger.platformPaymentStatus =
    ledger.platformRemainingBalance === 0 ? "PAID" : "PARTIALLY_PAID";

  ledger.transactions.push({
    recordedBy: actorUser.id,
    recordedRole: "ADMIN",
    party: "AGENT_TO_PLATFORM",
    amount: amt,
    method,
    reference,
    note: note || "Platform payment verified by Admin",
  });
  await ledger.save();

  const booking = await Booking.findById(ledger.bookingId);
  if (booking) {
    booking.paymentStatus =
      ledger.platformRemainingBalance === 0 ? "PAID" : "PARTIALLY_PAID";
    await booking.save();
  }

  const acc = await B2BAccount.findById(ledger.b2bAccountId);
  if (acc && ledger.creditUsedAmount > 0 && ledger.platformRemainingBalance === 0) {
    acc.availableCredit = Math.min(
      acc.creditLimit || 0,
      addMoney(acc.availableCredit || 0, ledger.creditUsedAmount)
    );
    await acc.save();
  }

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "B2B_PLATFORM_PAYMENT_SETTLED",
    entityType: "B2BPaymentLedger",
    entityId: ledger._id.toString(),
    changes: {
      bookingReference: ledger.bookingReference,
      amount: amt,
      platformPaymentStatus: ledger.platformPaymentStatus,
      reference,
    },
  });

  if (acc?.userId) {
    await notifyB2BAgent({
      userId: acc.userId,
      event: "B2B_PAYMENT_UPDATED",
      title: `Payment Updated: ${ledger.bookingReference}`,
      message: `Platform received ₹${amt} for ${ledger.bookingReference}. Status: ${ledger.platformPaymentStatus}.`,
      bookingId: ledger.bookingId,
      idempotencyKey: `b2b-pay-${ledger._id}-${nextPaid}`,
    });
  }

  return ledger;
};

export const getAdminB2BReports = async ({ b2bAccountId } = {}) => {
  const match = b2bAccountId ? { b2bAccountId } : {};
  const [bookings, commissions, payouts, auditLogs] = await Promise.all([
    Booking.find({ b2bAccountId: { $ne: null }, ...match }).lean(),
    B2BCommission.find(match).lean(),
    B2BPayout.find(match).lean(),
    ActivityLog.find({
      action: { $regex: /^B2B_/ },
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean(),
  ]);

  let totalB2BVolume = 0;
  let totalPublicVolume = 0;
  for (const b of bookings) {
    if (b.bookingStatus === "CANCELLED") continue;
    totalB2BVolume = addMoney(
      totalB2BVolume,
      b.b2bSnapshot?.b2bPurchasePrice ?? b.totalEstimatedPayable ?? 0
    );
    totalPublicVolume = addMoney(
      totalPublicVolume,
      b.b2bSnapshot?.publicPrice ?? b.totalEstimatedPayable ?? 0
    );
  }

  const totalCommissions = commissions.reduce(
    (sum, c) => addMoney(sum, c.commissionAmount),
    0
  );
  const totalPayoutsPaid = payouts
    .filter((p) => p.status === "PAID")
    .reduce((sum, p) => addMoney(sum, p.amount), 0);

  return {
    summary: {
      totalBookings: bookings.length,
      totalB2BVolume,
      totalPublicVolume,
      totalCommissions,
      totalPayoutsPaid,
    },
    auditLogs,
  };
};

export const sendAdminB2BAnnouncement = async (
  actorUser,
  { b2bAccountId, title, message }
) => {
  const filter = { verificationStatus: "APPROVED", accountStatus: "active" };
  if (b2bAccountId) filter._id = b2bAccountId;
  const accounts = await B2BAccount.find(filter).lean();

  let sentCount = 0;
  for (const acc of accounts) {
    if (acc.userId) {
      await notifyB2BAgent({
        userId: acc.userId,
        event: "B2B_ADMIN_ANNOUNCEMENT",
        title,
        message,
        idempotencyKey: `b2b-announce-${acc._id}-${Date.now()}`,
      });
      sentCount += 1;
    }
  }

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "B2B_ANNOUNCEMENT_SENT",
    entityType: "B2BAccount",
    entityId: b2bAccountId || "ALL",
    changes: { title, sentCount },
  });

  return { sentCount };
};

export const updateVehicleB2BCommission = async (
  actorUser,
  vehicleId,
  { commissionType = "PERCENTAGE", commissionValue = 0 }
) => {
  const vehicle = await Vehicle.findById(vehicleId);
  if (!vehicle) throw new ApiError(404, "Vehicle not found");

  vehicle.b2bCommissionConfig = {
    commissionType: commissionType === "FLAT" ? "FLAT" : "PERCENTAGE",
    commissionValue: Math.max(0, Number(commissionValue || 0)),
  };
  await vehicle.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "B2B_VEHICLE_COMMISSION_UPDATED",
    entityType: "Vehicle",
    entityId: vehicle._id.toString(),
    changes: vehicle.b2bCommissionConfig,
  });

  return vehicle;
};
