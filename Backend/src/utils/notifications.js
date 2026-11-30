import {
  getFirebaseMessaging,
  isFirebaseConfigured,
} from "../config/firebaseAdmin.js";
import {
  CustomerProfile,
  DeviceToken,
  Notification,
} from "../models/index.js";

const INVALID_FCM_ERROR_CODES = new Set([
  "messaging/registration-token-not-registered",
  "messaging/invalid-registration-token",
]);

export const renderTemplateString = (template = "", variables = {}) =>
  String(template).replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) =>
    variables[key] !== undefined && variables[key] !== null
      ? String(variables[key])
      : ""
  );

export const sendFcmToUser = async ({
  userId,
  event,
  title,
  message,
  metadata = {},
  bookingId = null,
  idempotencyKey = null,
  isPromotional = false,
}) => {
  const pushIdemKey = idempotencyKey ? `${idempotencyKey}:PUSH` : null;
  if (pushIdemKey) {
    const existing = await Notification.findOne({ idempotencyKey: pushIdemKey }).lean();
    if (existing) return existing;
  }

  const tokens = await DeviceToken.find({ userId, isActive: true }).lean();
  if (tokens.length === 0) {
    return Notification.create({
      userId,
      bookingId,
      event,
      title,
      message,
      channel: "PUSH",
      deliveryStatus: "PENDING_PROVIDER",
      idempotencyKey: pushIdemKey,
      isPromotional,
      lastError: "No active FCM device tokens registered for user",
      providerResponse: { mode: "NO_TOKENS", tokenCount: 0 },
      metadata,
    });
  }

  const messaging = getFirebaseMessaging();
  if (!messaging) {
    return Notification.create({
      userId,
      bookingId,
      event,
      title,
      message,
      channel: "PUSH",
      deliveryStatus: "PENDING_PROVIDER",
      idempotencyKey: pushIdemKey,
      isPromotional,
      lastError: "Firebase Admin credentials not configured",
      providerResponse: {
        mode: "UNCONFIGURED",
        tokenCount: tokens.length,
      },
      metadata,
    });
  }

  const tokenStrings = tokens.map((t) => t.token);
  const dataPayload = Object.fromEntries(
    Object.entries({ ...metadata, event, bookingId: bookingId ? String(bookingId) : "" }).map(
      ([k, v]) => [k, String(v ?? "")]
    )
  );

  try {
    const response = await messaging.sendEachForMulticast({
      tokens: tokenStrings,
      notification: { title, body: message },
      data: dataPayload,
    });

    const invalidTokens = [];
    response.responses.forEach((resp, idx) => {
      if (!resp.success && INVALID_FCM_ERROR_CODES.has(resp.error?.code)) {
        invalidTokens.push(tokenStrings[idx]);
      }
    });

    if (invalidTokens.length > 0) {
      await DeviceToken.updateMany(
        { token: { $in: invalidTokens } },
        { $set: { isActive: false } }
      );
    }

    const anySuccess = response.successCount > 0;
    return Notification.create({
      userId,
      bookingId,
      event,
      title,
      message,
      channel: "PUSH",
      deliveryStatus: anySuccess ? "SENT" : "FAILED",
      idempotencyKey: pushIdemKey,
      isPromotional,
      sentAt: anySuccess ? new Date() : null,
      lastError: anySuccess ? "" : "All FCM device deliveries failed",
      providerResponse: {
        successCount: response.successCount,
        failureCount: response.failureCount,
        invalidatedTokensCount: invalidTokens.length,
      },
      metadata,
    });
  } catch (err) {
    return Notification.create({
      userId,
      bookingId,
      event,
      title,
      message,
      channel: "PUSH",
      deliveryStatus: "FAILED",
      idempotencyKey: pushIdemKey,
      isPromotional,
      lastError: err.message || "FCM dispatch error",
      providerResponse: { error: err.code || "FCM_ERROR" },
      metadata,
    });
  }
};

export const notificationService = {
  get fcmConfigured() {
    return isFirebaseConfigured();
  },

  async emitBookingEvent({
    userId,
    event,
    title,
    message,
    metadata = {},
    bookingId = null,
    idempotencyKey = null,
  }) {
    if (!userId) return null;

    if (idempotencyKey) {
      const existing = await Notification.findOne({ idempotencyKey }).lean();
      if (existing) return existing;
    }

    const inApp = await Notification.create({
      userId,
      bookingId: bookingId || metadata?.bookingId || null,
      event,
      title,
      message,
      channel: "IN_APP",
      deliveryStatus: "DELIVERED",
      sentAt: new Date(),
      idempotencyKey,
      metadata,
    });

    // Non-blocking FCM push dispatch respecting customer preferences
    setImmediate(async () => {
      try {
        const profile = await CustomerProfile.findOne({ userId })
          .select("preferences.notificationPreferences")
          .lean();
        const pushEnabled =
          profile?.preferences?.notificationPreferences?.pushEnabled !== false;
        if (!pushEnabled) return;

        await sendFcmToUser({
          userId,
          event,
          title,
          message,
          metadata,
          bookingId: bookingId || metadata?.bookingId || null,
          idempotencyKey,
        });
      } catch {
        // Never crash booking workflow if background push dispatch fails
      }
    });

    return inApp;
  },
};
