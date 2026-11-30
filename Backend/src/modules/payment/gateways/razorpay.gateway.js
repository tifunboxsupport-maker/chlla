import crypto from "node:crypto";
import Razorpay from "razorpay";
import { env } from "../../../config/env.js";
import { ApiError } from "../../../utils/ApiError.js";

let customClientOverride = null;

export const setRazorpayClientForTests = (client) => {
  customClientOverride = client;
};

const getClient = () => {
  if (customClientOverride) return customClientOverride;

  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
    throw new ApiError(
      503,
      "Razorpay payment gateway is not configured (missing RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET)"
    );
  }

  return new Razorpay({
    key_id: env.RAZORPAY_KEY_ID,
    key_secret: env.RAZORPAY_KEY_SECRET,
  });
};

const timingSafeHexEqual = (expectedHex, receivedHex) => {
  if (!expectedHex || !receivedHex || expectedHex.length !== receivedHex.length) {
    return false;
  }
  return crypto.timingSafeEqual(
    Buffer.from(expectedHex, "utf8"),
    Buffer.from(receivedHex, "utf8")
  );
};

export const razorpayGateway = {
  name: "RAZORPAY",

  getPublicKeyId() {
    if (customClientOverride) {
      return env.RAZORPAY_KEY_ID || "rzp_test_mock_key";
    }
    return env.RAZORPAY_KEY_ID;
  },

  async createOrder({ amountMinor, currency, receipt, notes = {} }) {
    const client = getClient();
    return client.orders.create({
      amount: amountMinor,
      currency,
      receipt,
      notes,
    });
  },

  async fetchOrder(orderId) {
    const client = getClient();
    return client.orders.fetch(orderId);
  },

  async fetchPayment(paymentId) {
    const client = getClient();
    return client.payments.fetch(paymentId);
  },

  verifyPaymentSignature({ orderId, paymentId, signature, secretOverride }) {
    const secret = secretOverride || env.RAZORPAY_KEY_SECRET;
    if (!secret) {
      throw new ApiError(503, "RAZORPAY_KEY_SECRET is not configured");
    }
    const expected = crypto
      .createHmac("sha256", secret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");
    return timingSafeHexEqual(expected, signature);
  },

  verifyWebhookSignature(rawBodyBuffer, signature, secretOverride) {
    const secret = secretOverride || env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret) {
      throw new ApiError(503, "RAZORPAY_WEBHOOK_SECRET is not configured");
    }
    if (!rawBodyBuffer || !signature) return false;
    const expected = crypto
      .createHmac("sha256", secret)
      .update(rawBodyBuffer)
      .digest("hex");
    return timingSafeHexEqual(expected, signature);
  },

  async createRefund({ paymentId, amountMinor, notes = {} }) {
    const client = getClient();
    return client.payments.refund(paymentId, {
      amount: amountMinor,
      notes,
    });
  },

  async fetchRefund(refundId) {
    const client = getClient();
    return client.refunds.fetch(refundId);
  },
};
