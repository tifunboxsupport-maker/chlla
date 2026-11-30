import { isFirebaseConfigured } from "../../config/firebaseAdmin.js";
import {
  ActivityLog,
  CustomerProfile,
  DeviceToken,
  Notification,
  NotificationTemplate,
  User,
} from "../../models/index.js";
import { ApiError } from "../../utils/ApiError.js";
import {
  renderTemplateString,
  sendFcmToUser,
} from "../../utils/notifications.js";

const DEFAULT_TEMPLATES = [
  {
    name: "Booking Confirmation",
    eventKey: "BOOKING_CONFIRMED",
    channel: "PUSH",
    subject: "Booking Confirmed — {{bookingReference}}",
    body: "Hi {{customerName}}, your {{bookingType}} booking {{bookingReference}} is confirmed!",
    variables: ["customerName", "bookingType", "bookingReference"],
  },
  {
    name: "Payment Confirmation",
    eventKey: "PAYMENT_SUCCESS",
    channel: "PUSH",
    subject: "Payment Received — {{bookingReference}}",
    body: "Hi {{customerName}}, payment of {{paymentAmount}} for booking {{bookingReference}} was successful.",
    variables: ["customerName", "paymentAmount", "bookingReference"],
  },
  {
    name: "Payment Failure",
    eventKey: "PAYMENT_FAILED",
    channel: "PUSH",
    subject: "Payment Failed — {{bookingReference}}",
    body: "Hi {{customerName}}, your payment for {{bookingReference}} did not complete. Please retry in My Bookings.",
    variables: ["customerName", "bookingReference"],
  },
  {
    name: "Driver Assignment",
    eventKey: "DRIVER_ASSIGNED",
    channel: "PUSH",
    subject: "Driver Assigned — {{bookingReference}}",
    body: "Driver {{driverName}} has been assigned to your booking {{bookingReference}} ({{vehicleDetails}}).",
    variables: ["driverName", "bookingReference", "vehicleDetails"],
  },
  {
    name: "Pickup Reminder",
    eventKey: "PICKUP_REMINDER",
    channel: "PUSH",
    subject: "Upcoming Pickup Reminder — {{bookingReference}}",
    body: "Reminder: Your pickup from {{pickupLocation}} for {{bookingReference}} is scheduled soon.",
    variables: ["pickupLocation", "bookingReference"],
  },
  {
    name: "Tour Booking Confirmation",
    eventKey: "TOUR_BOOKING_CONFIRMED",
    channel: "PUSH",
    subject: "Tour Confirmed — {{tourName}}",
    body: "Hi {{customerName}}, your tour {{tourName}} ({{bookingReference}}) departing {{departureDate}} is confirmed!",
    variables: ["customerName", "tourName", "bookingReference", "departureDate"],
  },
  {
    name: "Tour Departure Reminder",
    eventKey: "TOUR_DEPARTURE_REMINDER",
    channel: "PUSH",
    subject: "Tour Departure Reminder — {{tourName}}",
    body: "Get ready! Your tour {{tourName}} ({{bookingReference}}) departs on {{departureDate}}.",
    variables: ["tourName", "bookingReference", "departureDate"],
  },
  {
    name: "Accommodation Confirmation",
    eventKey: "ACCOMMODATION_CONFIRMED",
    channel: "PUSH",
    subject: "Tour Accommodation Confirmed — {{bookingReference}}",
    body: "Hotel accommodation for your tour booking {{bookingReference}} has been allocated.",
    variables: ["bookingReference"],
  },
  {
    name: "Cancellation Confirmation",
    eventKey: "BOOKING_CANCELLED",
    channel: "PUSH",
    subject: "Booking Cancelled — {{bookingReference}}",
    body: "Hi {{customerName}}, your booking {{bookingReference}} has been cancelled.",
    variables: ["customerName", "bookingReference"],
  },
  {
    name: "Refund Updates",
    eventKey: "REFUND_UPDATED",
    channel: "PUSH",
    subject: "Refund Update — {{bookingReference}}",
    body: "Refund status for booking {{bookingReference}} has been updated. Check Payments & Refunds for details.",
    variables: ["bookingReference"],
  },
  {
    name: "General Announcement",
    eventKey: "GENERAL_ANNOUNCEMENT",
    channel: "PUSH",
    subject: "Platform Update",
    body: "{{message}}",
    variables: ["message"],
  },
];

export const seedNotificationTemplates = async () => {
  for (const tpl of DEFAULT_TEMPLATES) {
    await NotificationTemplate.updateOne(
      { eventKey: tpl.eventKey },
      { $setOnInsert: tpl },
      { upsert: true }
    );
  }
};

// ==================== CUSTOMER ENDPOINTS ====================

export const listUserNotifications = async (
  userId,
  { page = 1, limit = 20, unreadOnly, channel }
) => {
  const filter = { userId };
  if (unreadOnly === "true" || unreadOnly === true) filter.readAt = null;
  if (channel) filter.channel = channel;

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

export const markNotificationRead = async (userId, id) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: id, userId },
    { $set: { readAt: new Date() } },
    { new: true }
  );
  if (!notification) throw new ApiError(404, "Notification not found");
  return notification;
};

export const markAllNotificationsRead = async (userId) => {
  const result = await Notification.updateMany(
    { userId, readAt: null },
    { $set: { readAt: new Date() } }
  );
  return { modifiedCount: result.modifiedCount };
};

export const getNotificationPreferences = async (userId) => {
  let profile = await CustomerProfile.findOne({ userId })
    .select("preferences.notificationPreferences")
    .lean();
  if (!profile) {
    profile = await CustomerProfile.create({ userId });
  }
  const prefs = profile.preferences?.notificationPreferences || {
    pushEnabled: true,
    emailEnabled: true,
    smsEnabled: false,
    whatsappEnabled: false,
    essentialUpdates: true,
    promotionalUpdates: false,
  };
  const activeDevicesCount = await DeviceToken.countDocuments({
    userId,
    isActive: true,
  });
  return { preferences: prefs, activeDevicesCount };
};

export const updateNotificationPreferences = async (userId, payload) => {
  const updateFields = {};
  for (const [k, v] of Object.entries(payload)) {
    updateFields[`preferences.notificationPreferences.${k}`] = v;
  }
  const profile = await CustomerProfile.findOneAndUpdate(
    { userId },
    { $set: updateFields },
    { new: true, upsert: true }
  ).select("preferences.notificationPreferences");

  return {
    preferences: profile.preferences?.notificationPreferences || payload,
  };
};

export const registerFcmToken = async (
  userId,
  { token, platform = "WEB", deviceLabel = "" },
  userAgent = ""
) => {
  const record = await DeviceToken.findOneAndUpdate(
    { token },
    {
      $set: {
        userId,
        platform,
        deviceLabel,
        userAgent: userAgent.slice(0, 400),
        isActive: true,
        lastUsedAt: new Date(),
      },
    },
    { new: true, upsert: true }
  );
  return record;
};

export const unregisterFcmToken = async (userId, token) => {
  await DeviceToken.updateOne(
    { userId, token },
    { $set: { isActive: false } }
  );
  return { removed: true };
};

// ==================== ADMIN COMMUNICATION CENTER ====================

export const listAdminNotifications = async ({
  page = 1,
  limit = 25,
  event,
  channel,
  deliveryStatus,
  search,
  fromDate,
  toDate,
}) => {
  const filter = {};
  if (event) filter.event = event;
  if (channel) filter.channel = channel;
  if (deliveryStatus) filter.deliveryStatus = deliveryStatus;
  if (fromDate || toDate) {
    filter.createdAt = {};
    if (fromDate) filter.createdAt.$gte = new Date(fromDate);
    if (toDate) filter.createdAt.$lte = new Date(toDate);
  }
  if (search) {
    const safe = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(safe, "i");
    filter.$or = [{ title: regex }, { message: regex }, { event: regex }];
  }

  const parsedPage = Math.max(1, Number(page) || 1);
  const parsedLimit = Math.min(100, Math.max(1, Number(limit) || 25));
  const skip = (parsedPage - 1) * parsedLimit;

  const [notifications, total] = await Promise.all([
    Notification.find(filter)
      .populate("userId", "fullName email phone")
      .populate("bookingId", "bookingReference")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parsedLimit)
      .lean(),
    Notification.countDocuments(filter),
  ]);

  return {
    notifications,
    pagination: {
      total,
      page: parsedPage,
      limit: parsedLimit,
      totalPages: Math.ceil(total / parsedLimit),
    },
  };
};

export const sendIndividualNotification = async (actorUser, payload) => {
  const user = await User.findById(payload.userId).select("_id fullName email");
  if (!user) throw new ApiError(404, "Recipient user not found");

  if (payload.isPromotional) {
    const prof = await CustomerProfile.findOne({ userId: user._id })
      .select("preferences.notificationPreferences.promotionalUpdates")
      .lean();
    if (!prof?.preferences?.notificationPreferences?.promotionalUpdates) {
      throw new ApiError(
        400,
        "Recipient has not opted in to promotional communications"
      );
    }
  }

  let title = payload.title || "Notification";
  let message = payload.message || "";
  let subject = payload.subject || "";
  let event = payload.event || "ADMIN_NOTIFICATION";
  let templateKey = "";

  if (payload.templateId) {
    const tpl = await NotificationTemplate.findById(payload.templateId).lean();
    if (!tpl || !tpl.isActive) {
      throw new ApiError(404, "Active notification template not found");
    }
    const vars = { customerName: user.fullName, ...(payload.variables || {}) };
    title = renderTemplateString(tpl.subject || tpl.name, vars);
    subject = renderTemplateString(tpl.subject, vars);
    message = renderTemplateString(tpl.body, vars);
    event = tpl.eventKey;
    templateKey = tpl.eventKey;
  }

  if (!message) {
    throw new ApiError(400, "Notification message is required");
  }

  let record;
  if (payload.channel === "PUSH") {
    record = await sendFcmToUser({
      userId: user._id,
      event,
      title,
      message,
      bookingId: payload.bookingId || null,
      isPromotional: payload.isPromotional,
    });
  } else {
    record = await Notification.create({
      userId: user._id,
      bookingId: payload.bookingId || null,
      event,
      templateKey,
      subject,
      title,
      message,
      channel: payload.channel,
      deliveryStatus:
        payload.channel === "IN_APP" ? "DELIVERED" : "PENDING_PROVIDER",
      sentAt: payload.channel === "IN_APP" ? new Date() : null,
      isPromotional: payload.isPromotional,
    });
  }

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_NOTIFICATION_SENT",
    entityType: "Notification",
    entityId: record._id.toString(),
    changes: { channel: payload.channel, event, recipientUserId: user._id.toString() },
  });

  return record;
};

export const sendBulkAnnouncement = async (actorUser, payload) => {
  const userFilter =
    Array.isArray(payload.userIds) && payload.userIds.length > 0
      ? { _id: { $in: payload.userIds } }
      : payload.targetUserType === "CUSTOMER"
      ? { userType: "CUSTOMER" }
      : {};

  const users = await User.find(userFilter).select("_id").limit(500).lean();
  let eligibleIds = users.map((u) => u._id);

  if (payload.isPromotional && eligibleIds.length > 0) {
    const optedInProfiles = await CustomerProfile.find({
      userId: { $in: eligibleIds },
      "preferences.notificationPreferences.promotionalUpdates": true,
    })
      .select("userId")
      .lean();
    eligibleIds = optedInProfiles.map((p) => p.userId);
  }

  let sentCount = 0;
  for (const uid of eligibleIds) {
    if (payload.channel === "PUSH") {
      await sendFcmToUser({
        userId: uid,
        event: payload.event,
        title: payload.title,
        message: payload.message,
        isPromotional: payload.isPromotional,
      });
    } else {
      await Notification.create({
        userId: uid,
        event: payload.event,
        title: payload.title,
        message: payload.message,
        channel: payload.channel,
        deliveryStatus:
          payload.channel === "IN_APP" ? "DELIVERED" : "PENDING_PROVIDER",
        sentAt: payload.channel === "IN_APP" ? new Date() : null,
        isPromotional: payload.isPromotional,
      });
    }
    sentCount += 1;
  }

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_BULK_NOTIFICATION_SENT",
    entityType: "Notification",
    entityId: "BULK",
    changes: {
      channel: payload.channel,
      isPromotional: payload.isPromotional,
      recipientCount: sentCount,
    },
  });

  return { recipientCount: sentCount };
};

export const retryNotification = async (actorUser, id) => {
  const notif = await Notification.findById(id);
  if (!notif) throw new ApiError(404, "Notification not found");
  if (!["FAILED", "PENDING_PROVIDER", "PENDING"].includes(notif.deliveryStatus)) {
    throw new ApiError(
      400,
      `Notification in status ${notif.deliveryStatus} does not require retry`
    );
  }
  if (notif.retryCount >= notif.maxRetries) {
    throw new ApiError(400, `Maximum retry limit (${notif.maxRetries}) reached`);
  }

  notif.retryCount += 1;
  if (notif.channel === "PUSH") {
    const retried = await sendFcmToUser({
      userId: notif.userId,
      event: notif.event,
      title: notif.title,
      message: notif.message,
      bookingId: notif.bookingId,
      metadata: notif.metadata || {},
      isPromotional: notif.isPromotional,
    });
    notif.deliveryStatus = retried.deliveryStatus;
    notif.providerResponse = retried.providerResponse;
    notif.lastError = retried.lastError;
    if (retried.sentAt) notif.sentAt = retried.sentAt;
  } else {
    notif.lastError = "External email/SMS provider not configured";
  }
  await notif.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_NOTIFICATION_RETRIED",
    entityType: "Notification",
    entityId: notif._id.toString(),
    changes: { retryCount: notif.retryCount, deliveryStatus: notif.deliveryStatus },
  });

  return notif;
};

export const listTemplates = async () => {
  await seedNotificationTemplates();
  return NotificationTemplate.find().sort({ eventKey: 1 }).lean();
};

export const createTemplate = async (actorUser, payload) => {
  const existing = await NotificationTemplate.findOne({
    eventKey: payload.eventKey.toUpperCase(),
  });
  if (existing) {
    throw new ApiError(409, `Template for eventKey ${payload.eventKey} already exists`);
  }
  const tpl = await NotificationTemplate.create({
    ...payload,
    updatedBy: actorUser.id,
  });
  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "NOTIFICATION_TEMPLATE_CREATED",
    entityType: "NotificationTemplate",
    entityId: tpl._id.toString(),
    changes: { eventKey: tpl.eventKey },
  });
  return tpl;
};

export const updateTemplate = async (actorUser, id, payload) => {
  const tpl = await NotificationTemplate.findByIdAndUpdate(
    id,
    { $set: { ...payload, updatedBy: actorUser.id } },
    { new: true }
  );
  if (!tpl) throw new ApiError(404, "Notification template not found");
  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "NOTIFICATION_TEMPLATE_UPDATED",
    entityType: "NotificationTemplate",
    entityId: tpl._id.toString(),
    changes: payload,
  });
  return tpl;
};

export const getCommunicationStats = async () => {
  const [
    total,
    deliveredOrSent,
    pending,
    failed,
    byChannelAgg,
    activeDeviceTokens,
    recentLogs,
  ] = await Promise.all([
    Notification.countDocuments(),
    Notification.countDocuments({ deliveryStatus: { $in: ["SENT", "DELIVERED"] } }),
    Notification.countDocuments({
      deliveryStatus: { $in: ["PENDING", "PENDING_PROVIDER", "LOGGED"] },
    }),
    Notification.countDocuments({ deliveryStatus: "FAILED" }),
    Notification.aggregate([
      { $group: { _id: "$channel", count: { $sum: 1 } } },
    ]),
    DeviceToken.countDocuments({ isActive: true }),
    Notification.find()
      .populate("userId", "fullName email")
      .sort({ createdAt: -1 })
      .limit(15)
      .lean(),
  ]);

  const byChannel = {};
  for (const row of byChannelAgg) {
    byChannel[row._id] = row.count;
  }

  return {
    fcmConfigured: isFirebaseConfigured(),
    total,
    deliveredOrSent,
    pending,
    failed,
    activeDeviceTokens,
    byChannel: {
      IN_APP: byChannel.IN_APP || 0,
      PUSH: byChannel.PUSH || 0,
      EMAIL: byChannel.EMAIL || 0,
      SMS: byChannel.SMS || 0,
      WHATSAPP: byChannel.WHATSAPP || 0,
    },
    recentLogs,
  };
};
