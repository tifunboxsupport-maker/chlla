import crypto from "node:crypto";
import {
  ActivityLog,
  B2BAccount,
  B2BPaymentLedger,
  Booking,
  Payment,
  Refund,
  VehicleAvailability,
  WebhookEvent,
} from "../../models/index.js";
import { ApiError } from "../../utils/ApiError.js";
import { addMoney, roundMoney, subtractMoney, toMinorUnits } from "../../utils/money.js";
import { notificationService } from "../../utils/notifications.js";
import { releaseTourAllocation } from "../booking/booking.service.js";
import {
  confirmCouponRedemption,
  releaseCouponRedemption,
} from "../promotion/promotion.service.js";
import { razorpayGateway } from "./gateways/razorpay.gateway.js";

const generateRef = (prefix) => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `${prefix}-${datePart}-${randPart}`;
};

const confirmBookingAndAvailability = async (booking, actorUserId, payment = null) => {
  const totalPayable = roundMoney(booking.totalEstimatedPayable || 0);
  const paidNow = roundMoney(payment?.amount || totalPayable);
  const nextAmountPaid = Math.min(totalPayable, addMoney(booking.amountPaid || 0, paidNow));
  const nextAmountRemaining = Math.max(0, roundMoney(subtractMoney(totalPayable, nextAmountPaid)));

  booking.amountPaid = nextAmountPaid;
  booking.amountRemaining = nextAmountRemaining;

  if (Array.isArray(booking.installments) && booking.installments.length > 0) {
    if (payment?.payFullRemaining || nextAmountRemaining <= 0) {
      booking.installments.forEach((inst) => {
        if (inst.status !== "PAID") {
          inst.status = "PAID";
          inst.paidAt = new Date();
          inst.paymentId = payment?._id || inst.paymentId;
          inst.transactionRef = payment?.transactionRef || inst.transactionRef;
        }
      });
    } else if (payment?.installmentTermNumber) {
      const target = booking.installments.find(
        (i) => i.termNumber === payment.installmentTermNumber
      );
      if (target) {
        target.status = "PAID";
        target.paidAt = new Date();
        target.paymentId = payment._id;
        target.transactionRef = payment.transactionRef;
      }
    }
  }

  if (["PENDING_CONFIRMATION", "PENDING_PAYMENT"].includes(booking.bookingStatus)) {
    const prevStatus = booking.bookingStatus;
    booking.bookingStatus = "CONFIRMED";
    booking.statusHistory = booking.statusHistory || [];
    booking.statusHistory.push({
      fromStatus: prevStatus,
      toStatus: "CONFIRMED",
      reason:
        nextAmountRemaining > 0
          ? `Term ${payment?.installmentTermNumber || 1} payment captured (${nextAmountPaid}/${totalPayable})`
          : "Payment captured and verified",
      changedBy: actorUserId,
    });
  }

  booking.paymentStatus = nextAmountRemaining <= 0 ? "PAID" : "PARTIALLY_PAID";
  await booking.save();
  await confirmCouponRedemption(booking._id);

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

  // Sync B2BPaymentLedger & restore credit limit when a B2B booking is paid via Razorpay
  if (booking.b2bAccountId) {
    const ledger = await B2BPaymentLedger.findOne({ bookingId: booking._id });
    if (ledger && ledger.platformPaymentStatus !== "PAID") {
      const paidNow = ledger.platformRemainingBalance || ledger.platformPayableAmount;
      ledger.platformPaidAmount = ledger.platformPayableAmount;
      ledger.platformRemainingBalance = 0;
      ledger.platformPaymentStatus = "PAID";
      ledger.transactions.push({
        recordedBy: actorUserId,
        recordedRole: "B2B",
        party: "AGENT_TO_PLATFORM",
        amount: paidNow,
        method: "RAZORPAY",
        reference: booking.bookingReference,
        note: "Paid via Razorpay Checkout",
      });
      await ledger.save();

      if (ledger.creditUsedAmount > 0) {
        const acc = await B2BAccount.findById(booking.b2bAccountId);
        if (acc) {
          acc.availableCredit = Math.min(
            acc.creditLimit || 0,
            addMoney(acc.availableCredit || 0, ledger.creditUsedAmount)
          );
          await acc.save();
        }
      }
    }
  }
};

// ==================== ORDER & VERIFICATION ====================

export const createPaymentOrder = async (
  actorUser,
  {
    bookingId,
    paymentPurpose = "FULL_BOOKING",
    installmentTermNumber,
    payFullRemaining = false,
  }
) => {
  const booking = await Booking.findOne({
    _id: bookingId,
    customerId: actorUser.id,
  });

  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }

  const allowedPaymentStatuses =
    booking.bookingSource === "B2B_PORTAL" || booking.paymentStatus === "PARTIALLY_PAID"
      ? ["PENDING_CONFIRMATION", "PENDING_PAYMENT", "CONFIRMED", "ASSIGNED", "IN_PROGRESS"]
      : ["PENDING_CONFIRMATION", "PENDING_PAYMENT"];

  if (!allowedPaymentStatuses.includes(booking.bookingStatus)) {
    throw new ApiError(
      400,
      `Booking in status ${booking.bookingStatus} is not eligible for payment`
    );
  }

  if (booking.paymentStatus === "PAID") {
    throw new ApiError(409, "Booking has already been paid");
  }

  if (booking.availabilityHoldId) {
    const hold = await VehicleAvailability.findById(booking.availabilityHoldId);
    if (hold && hold.recordType === "HOLD" && hold.expiresAt && hold.expiresAt <= new Date()) {
      hold.status = "EXPIRED";
      await hold.save();
      booking.bookingStatus = "EXPIRED";
      await booking.save();
      throw new ApiError(400, "Booking hold has expired. Please create a new booking.");
    }
  }

  if (booking.holdExpiresAt && booking.holdExpiresAt <= new Date()) {
    booking.bookingStatus = "EXPIRED";
    await booking.save();
    await releaseTourAllocation(booking);
    await releaseCouponRedemption(booking._id);
    throw new ApiError(400, "Booking hold has expired. Please create a new booking.");
  }

  const totalPayable = roundMoney(booking.totalEstimatedPayable);
  const remainingAmount =
    booking.amountRemaining > 0
      ? roundMoney(booking.amountRemaining)
      : Math.max(0, roundMoney(subtractMoney(totalPayable, booking.amountPaid || 0)));

  let payableAmount = remainingAmount;
  let resolvedPurpose = paymentPurpose;
  let resolvedTermNumber = null;
  let resolvedPayFullRemaining = Boolean(payFullRemaining);

  if (
    !resolvedPayFullRemaining &&
    booking.paymentPlanMode === "INSTALLMENTS_3" &&
    Array.isArray(booking.installments) &&
    booking.installments.length > 0
  ) {
    const nextPending = booking.installments.find((i) => i.status !== "PAID");
    if (!nextPending) {
      throw new ApiError(409, "All payment terms have already been paid");
    }
    if (installmentTermNumber && installmentTermNumber !== nextPending.termNumber) {
      throw new ApiError(
        400,
        `Please pay Term ${nextPending.termNumber} (${nextPending.label}) next, or choose Pay Full Remaining.`
      );
    }
    payableAmount = Math.min(remainingAmount, roundMoney(nextPending.amount));
    resolvedTermNumber = nextPending.termNumber;
    resolvedPurpose = nextPending.termNumber === 1 ? "PARTIAL_ADVANCE" : "BALANCE";
  } else {
    resolvedPayFullRemaining = true;
    resolvedPurpose = booking.amountPaid > 0 ? "BALANCE" : "FULL_BOOKING";
  }

  if (payableAmount <= 0) {
    throw new ApiError(400, "Invalid payable booking amount");
  }

  // Reuse existing open order if same booking, amount & term
  const existingOpen = await Payment.findOne({
    bookingId: booking._id,
    amount: payableAmount,
    installmentTermNumber: resolvedTermNumber,
    paymentStatus: { $in: ["CREATED", "PENDING"] },
  });

  if (existingOpen) {
    return {
      keyId: razorpayGateway.getPublicKeyId(),
      payment: existingOpen,
      order: {
        id: existingOpen.gatewayOrderId,
        amount: toMinorUnits(existingOpen.amount),
        currency: existingOpen.currency,
      },
      reused: true,
    };
  }

  const transactionRef = generateRef("TXN");
  const amountMinor = toMinorUnits(payableAmount);

  const order = await razorpayGateway.createOrder({
    amountMinor,
    currency: booking.currency || "INR",
    receipt: transactionRef,
    notes: {
      bookingReference: booking.bookingReference,
      bookingId: booking._id.toString(),
    },
  });

  const payment = await Payment.create({
    transactionRef,
    bookingId: booking._id,
    customerId: actorUser.id,
    supplierId: booking.supplierId,
    gateway: "RAZORPAY",
    gatewayOrderId: order.id,
    amount: payableAmount,
    currency: order.currency || booking.currency || "INR",
    paymentStatus: "CREATED",
    paymentPurpose: resolvedPurpose,
    installmentTermNumber: resolvedTermNumber,
    payFullRemaining: resolvedPayFullRemaining,
    gatewayResponse: { orderStatus: order.status },
  });

  if (booking.paymentStatus !== "PARTIALLY_PAID") {
    booking.paymentStatus = "PENDING";
  }
  if (booking.bookingStatus === "PENDING_CONFIRMATION") {
    booking.bookingStatus = "PENDING_PAYMENT";
  }
  await booking.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "PAYMENT_ORDER_CREATED",
    entityType: "Payment",
    entityId: payment._id.toString(),
    changes: {
      transactionRef,
      bookingId: booking._id.toString(),
      amount: payableAmount,
    },
  });

  return {
    keyId: razorpayGateway.getPublicKeyId(),
    payment,
    order: {
      id: order.id,
      amount: order.amount,
      currency: order.currency,
    },
    reused: false,
  };
};

export const verifyPayment = async (
  actorUser,
  { razorpay_order_id, razorpay_payment_id, razorpay_signature }
) => {
  const payment = await Payment.findOne({
    gatewayOrderId: razorpay_order_id,
    customerId: actorUser.id,
  });

  if (!payment) {
    throw new ApiError(404, "Payment order not found");
  }

  // Idempotent return if already verified with same payment ID
  if (
    payment.paymentStatus === "CAPTURED" &&
    payment.gatewayPaymentId === razorpay_payment_id
  ) {
    const booking = await Booking.findById(payment.bookingId);
    return { payment, booking, alreadyVerified: true };
  }

  // Prevent replay with a payment ID already used on another record
  const replay = await Payment.findOne({
    gatewayPaymentId: razorpay_payment_id,
    _id: { $ne: payment._id },
  });
  if (replay) {
    throw new ApiError(409, "Payment ID has already been processed");
  }

  const isValid = razorpayGateway.verifyPaymentSignature({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
  });

  if (!isValid) {
    throw new ApiError(400, "Invalid Razorpay payment signature");
  }

  const booking = await Booking.findById(payment.bookingId).select("+statusHistory");
  if (!booking) {
    throw new ApiError(404, "Associated booking not found");
  }

  if (booking.paymentStatus === "PAID") {
    throw new ApiError(409, "Booking is already paid");
  }

  const updatedPayment = await Payment.findOneAndUpdate(
    { _id: payment._id, paymentStatus: { $ne: "CAPTURED" } },
    {
      $set: {
        gatewayPaymentId: razorpay_payment_id,
        paymentStatus: "CAPTURED",
        paidAt: new Date(),
      },
    },
    { new: true }
  );

  if (!updatedPayment) {
    return { payment, booking, alreadyVerified: true };
  }

  await confirmBookingAndAvailability(booking, actorUser.id, updatedPayment);

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "PAYMENT_VERIFIED_AND_CAPTURED",
    entityType: "Payment",
    entityId: updatedPayment._id.toString(),
    changes: {
      transactionRef: updatedPayment.transactionRef,
      gatewayPaymentId: razorpay_payment_id,
      amount: updatedPayment.amount,
    },
  });

  await notificationService.emitBookingEvent({
    userId: actorUser.id,
    event: "BOOKING_CONFIRMED",
    title: "Payment Verified & Booking Confirmed",
    message: `Payment received for booking ${booking.bookingReference}.`,
    metadata: { bookingId: booking._id.toString(), transactionRef: updatedPayment.transactionRef },
  });

  return { payment: updatedPayment, booking, alreadyVerified: false };
};

export const reportPaymentFailure = async (
  actorUser,
  { razorpay_order_id, razorpay_payment_id, failureReason }
) => {
  const payment = await Payment.findOne({
    gatewayOrderId: razorpay_order_id,
    customerId: actorUser.id,
  });

  if (!payment) {
    throw new ApiError(404, "Payment order not found");
  }

  if (payment.paymentStatus === "CAPTURED") {
    return payment;
  }

  payment.paymentStatus = "FAILED";
  if (razorpay_payment_id) payment.gatewayPaymentId = razorpay_payment_id;
  payment.failureReason = failureReason;
  await payment.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "PAYMENT_FAILED",
    entityType: "Payment",
    entityId: payment._id.toString(),
    changes: { failureReason },
  });

  return payment;
};

export const getBookingPayments = async (actorUser, bookingId) => {
  const booking = await Booking.findOne({
    _id: bookingId,
    customerId: actorUser.id,
  });
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }

  return Payment.find({ bookingId: booking._id }).sort({ createdAt: -1 });
};

// ==================== WEBHOOKS ====================

export const handleRazorpayWebhook = async ({
  rawBody,
  signature,
  eventIdHeader,
  payload,
}) => {
  const isValid = razorpayGateway.verifyWebhookSignature(rawBody, signature);
  if (!isValid) {
    throw new ApiError(400, "Invalid Razorpay webhook signature");
  }

  const eventType = payload?.event || "unknown";
  const entity =
    payload?.payload?.payment?.entity ||
    payload?.payload?.refund?.entity ||
    {};
  const eventId =
    eventIdHeader ||
    crypto.createHash("sha256").update(rawBody).digest("hex");

  const existingEvent = await WebhookEvent.findOne({ eventId });
  if (existingEvent) {
    return { duplicate: true, eventId, eventType };
  }

  let status = "PROCESSED";

  if (eventType === "payment.authorized" && entity.order_id) {
    await Payment.updateOne(
      {
        gatewayOrderId: entity.order_id,
        paymentStatus: { $in: ["CREATED", "PENDING"] },
      },
      {
        $set: {
          paymentStatus: "AUTHORIZED",
          gatewayPaymentId: entity.id || null,
          paymentMethod: entity.method || "",
        },
      }
    );
  } else if (eventType === "payment.captured" && entity.order_id) {
    const capturedPayment = await Payment.findOneAndUpdate(
      { gatewayOrderId: entity.order_id, paymentStatus: { $ne: "CAPTURED" } },
      {
        $set: {
          paymentStatus: "CAPTURED",
          gatewayPaymentId: entity.id || null,
          paymentMethod: entity.method || "",
          paidAt: new Date(),
        },
      },
      { new: true }
    );
    if (capturedPayment) {
      const booking = await Booking.findById(capturedPayment.bookingId).select("+statusHistory");
      if (booking && booking.paymentStatus !== "PAID") {
        await confirmBookingAndAvailability(booking, capturedPayment.customerId, capturedPayment);
      }
    }
  } else if (eventType === "payment.failed" && entity.order_id) {
    await Payment.updateOne(
      {
        gatewayOrderId: entity.order_id,
        paymentStatus: { $in: ["CREATED", "PENDING", "AUTHORIZED"] },
      },
      {
        $set: {
          paymentStatus: "FAILED",
          gatewayPaymentId: entity.id || null,
          failureReason:
            entity.error_description || entity.error_reason || "Payment failed",
        },
      }
    );
  } else if (
    ["refund.created", "refund.processed", "refund.failed"].includes(eventType) &&
    entity.id
  ) {
    const refund = await Refund.findOne({ gatewayRefundId: entity.id });
    if (refund) {
      if (eventType === "refund.processed" && refund.refundStatus !== "PROCESSED") {
        refund.refundStatus = "PROCESSED";
        refund.processedAt = new Date();
        await refund.save();
      } else if (eventType === "refund.failed") {
        refund.refundStatus = "FAILED";
        refund.failureDetails = "Gateway reported refund failure";
        await refund.save();
      }
    } else {
      status = "IGNORED";
    }
  } else {
    status = "IGNORED";
  }

  await WebhookEvent.create({
    gateway: "RAZORPAY",
    eventId,
    eventType,
    entityId: entity.id || entity.order_id || "",
    status,
  });

  return { duplicate: false, eventId, eventType, status };
};

// ==================== REFUNDS ====================

export const requestRefund = async (actorUser, bookingId, { amount, reason }) => {
  const booking = await Booking.findOne({
    _id: bookingId,
    customerId: actorUser.id,
  });
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }

  const payment = await Payment.findOne({
    bookingId: booking._id,
    paymentStatus: { $in: ["CAPTURED", "PARTIALLY_REFUNDED"] },
  });
  if (!payment) {
    throw new ApiError(400, "No captured payment found for this booking");
  }

  const pendingRefunds = await Refund.find({
    paymentId: payment._id,
    refundStatus: {
      $in: ["REQUESTED", "PENDING_APPROVAL", "APPROVED", "PROCESSING"],
    },
  });
  const pendingTotal = pendingRefunds.reduce(
    (sum, r) => addMoney(sum, r.amount),
    0
  );

  const availableForRefund = subtractMoney(
    subtractMoney(payment.amount, payment.refundedAmount),
    pendingTotal
  );

  if (availableForRefund <= 0) {
    throw new ApiError(400, "No refundable balance remaining on this payment");
  }

  const requestedAmount = amount ? roundMoney(amount) : availableForRefund;
  if (requestedAmount > availableForRefund) {
    throw new ApiError(
      400,
      `Requested refund (${requestedAmount}) exceeds remaining refundable balance (${availableForRefund})`
    );
  }

  const refund = await Refund.create({
    refundRef: generateRef("RFD"),
    paymentId: payment._id,
    bookingId: booking._id,
    customerId: actorUser.id,
    amount: requestedAmount,
    currency: payment.currency,
    reason,
    refundStatus: "REQUESTED",
    requestedBy: actorUser.id,
  });

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "REFUND_REQUESTED",
    entityType: "Refund",
    entityId: refund._id.toString(),
    changes: {
      refundRef: refund.refundRef,
      amount: requestedAmount,
      bookingId: booking._id.toString(),
    },
  });

  return refund;
};

export const getRefundById = async (actorUser, refundId) => {
  const refund = await Refund.findById(refundId)
    .populate("paymentId", "transactionRef gatewayOrderId gatewayPaymentId amount")
    .populate("bookingId", "bookingReference bookingStatus");
  if (!refund) {
    throw new ApiError(404, "Refund not found");
  }

  const isFinanceAdmin =
    actorUser.roles.includes("SUPER_ADMIN") ||
    actorUser.permissions.includes("payments.read") ||
    actorUser.permissions.includes("refunds.manage");

  if (!isFinanceAdmin && refund.customerId.toString() !== actorUser.id) {
    throw new ApiError(404, "Refund not found");
  }

  return refund;
};

export const approveRefund = async (actorUser, refundId, remarks) => {
  const refund = await Refund.findById(refundId);
  if (!refund) throw new ApiError(404, "Refund not found");

  if (!["REQUESTED", "PENDING_APPROVAL"].includes(refund.refundStatus)) {
    throw new ApiError(
      400,
      `Cannot approve refund from status ${refund.refundStatus}`
    );
  }

  refund.refundStatus = "APPROVED";
  refund.approvedBy = actorUser.id;
  if (remarks) refund.adminRemarks = remarks;
  await refund.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "REFUND_APPROVED",
    entityType: "Refund",
    entityId: refund._id.toString(),
    changes: { remarks },
  });

  return refund;
};

export const rejectRefund = async (actorUser, refundId, remarks) => {
  const refund = await Refund.findById(refundId);
  if (!refund) throw new ApiError(404, "Refund not found");

  if (!["REQUESTED", "PENDING_APPROVAL", "APPROVED"].includes(refund.refundStatus)) {
    throw new ApiError(
      400,
      `Cannot reject refund from status ${refund.refundStatus}`
    );
  }

  refund.refundStatus = "REJECTED";
  if (remarks) refund.adminRemarks = remarks;
  await refund.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "REFUND_REJECTED",
    entityType: "Refund",
    entityId: refund._id.toString(),
    changes: { remarks },
  });

  return refund;
};

export const processRefund = async (actorUser, refundId, remarks) => {
  const refund = await Refund.findById(refundId);
  if (!refund) throw new ApiError(404, "Refund not found");

  if (refund.refundStatus !== "APPROVED") {
    throw new ApiError(400, "Refund must be APPROVED before processing");
  }

  const payment = await Payment.findById(refund.paymentId);
  if (!payment || !payment.gatewayPaymentId) {
    throw new ApiError(400, "Associated captured gateway payment not found");
  }

  const remaining = subtractMoney(payment.amount, payment.refundedAmount);
  if (refund.amount > remaining) {
    throw new ApiError(400, "Refund amount exceeds remaining captured balance");
  }

  refund.refundStatus = "PROCESSING";
  await refund.save();

  try {
    const gatewayRefund = await razorpayGateway.createRefund({
      paymentId: payment.gatewayPaymentId,
      amountMinor: toMinorUnits(refund.amount),
      notes: {
        refundRef: refund.refundRef,
        reason: refund.reason,
      },
    });

    refund.gatewayRefundId = gatewayRefund.id;
    refund.refundStatus = "PROCESSED";
    refund.processedAt = new Date();
    if (remarks) refund.adminRemarks = remarks;
    await refund.save();

    payment.refundedAmount = addMoney(payment.refundedAmount, refund.amount);
    payment.paymentStatus =
      payment.refundedAmount >= payment.amount
        ? "REFUNDED"
        : "PARTIALLY_REFUNDED";
    await payment.save();

    if (payment.paymentStatus === "REFUNDED") {
      await Booking.updateOne(
        { _id: payment.bookingId },
        { $set: { paymentStatus: "REFUNDED" } }
      );
    }

    await ActivityLog.create({
      actorUserId: actorUser.id,
      action: "REFUND_PROCESSED",
      entityType: "Refund",
      entityId: refund._id.toString(),
      changes: {
        gatewayRefundId: gatewayRefund.id,
        amount: refund.amount,
        paymentStatus: payment.paymentStatus,
      },
    });

    return refund;
  } catch (err) {
    refund.refundStatus = "FAILED";
    refund.failureDetails = err.message || "Gateway refund failed";
    await refund.save();

    await ActivityLog.create({
      actorUserId: actorUser.id,
      action: "REFUND_FAILED",
      entityType: "Refund",
      entityId: refund._id.toString(),
      changes: { error: refund.failureDetails },
    });

    throw new ApiError(502, `Refund processing failed: ${refund.failureDetails}`);
  }
};

// ==================== ADMIN LISTING ====================

export const listAdminPayments = async ({
  page = 1,
  limit = 20,
  transactionRef,
  bookingId,
  customerId,
  paymentStatus,
  fromDate,
  toDate,
}) => {
  const filter = {};
  if (transactionRef) filter.transactionRef = transactionRef.toUpperCase();
  if (bookingId) filter.bookingId = bookingId;
  if (customerId) filter.customerId = customerId;
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  if (fromDate || toDate) {
    filter.createdAt = {};
    if (fromDate) filter.createdAt.$gte = fromDate;
    if (toDate) filter.createdAt.$lte = toDate;
  }

  const skip = (page - 1) * limit;
  const [payments, total] = await Promise.all([
    Payment.find(filter)
      .populate("bookingId", "bookingReference bookingStatus")
      .populate("customerId", "fullName email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Payment.countDocuments(filter),
  ]);

  return {
    payments,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const getAdminPaymentById = async (id) => {
  const payment = await Payment.findById(id)
    .select("+gatewayResponse")
    .populate("bookingId", "bookingReference bookingStatus totalEstimatedPayable")
    .populate("customerId", "fullName email phone");
  if (!payment) throw new ApiError(404, "Payment not found");

  const refunds = await Refund.find({ paymentId: payment._id }).sort({
    createdAt: -1,
  });

  return { payment, refunds };
};

export const listAdminRefunds = async ({
  page = 1,
  limit = 20,
  refundStatus,
  bookingId,
  customerId,
}) => {
  const filter = {};
  if (refundStatus) filter.refundStatus = refundStatus;
  if (bookingId) filter.bookingId = bookingId;
  if (customerId) filter.customerId = customerId;

  const skip = (page - 1) * limit;
  const [refunds, total] = await Promise.all([
    Refund.find(filter)
      .populate("bookingId", "bookingReference")
      .populate("customerId", "fullName email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Refund.countDocuments(filter),
  ]);

  return {
    refunds,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const listCustomerPayments = async (
  customerId,
  { page = 1, limit = 20, status }
) => {
  const filter = { customerId };
  if (status) filter.paymentStatus = status;

  const parsedPage = Math.max(1, Number(page) || 1);
  const parsedLimit = Math.min(50, Math.max(1, Number(limit) || 20));
  const skip = (parsedPage - 1) * parsedLimit;

  const [payments, total] = await Promise.all([
    Payment.find(filter)
      .populate("bookingId", "bookingReference bookingType bookingStatus")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parsedLimit),
    Payment.countDocuments(filter),
  ]);

  return {
    payments,
    pagination: {
      total,
      page: parsedPage,
      limit: parsedLimit,
      totalPages: Math.ceil(total / parsedLimit),
    },
  };
};

export const listCustomerRefunds = async (
  customerId,
  { page = 1, limit = 20, refundStatus }
) => {
  const filter = { customerId };
  if (refundStatus) filter.refundStatus = refundStatus;

  const parsedPage = Math.max(1, Number(page) || 1);
  const parsedLimit = Math.min(50, Math.max(1, Number(limit) || 20));
  const skip = (parsedPage - 1) * parsedLimit;

  const [refunds, total] = await Promise.all([
    Refund.find(filter)
      .populate("bookingId", "bookingReference bookingStatus")
      .populate("paymentId", "transactionRef amount currency")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parsedLimit),
    Refund.countDocuments(filter),
  ]);

  return {
    refunds,
    pagination: {
      total,
      page: parsedPage,
      limit: parsedLimit,
      totalPages: Math.ceil(total / parsedLimit),
    },
  };
};
