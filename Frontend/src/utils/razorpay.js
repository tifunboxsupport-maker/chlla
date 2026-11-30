import { paymentService } from "../services/payment.service";
import { extractApiError } from "./formatters";

export function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export async function openRazorpayCheckout({
  bookingId,
  bookingReference = "",
  description = "Challa Brothers Tour & Travels Booking",
  prefill = {},
  onSuccess,
  onError,
  onDismiss,
}) {
  try {
    const loaded = await loadRazorpayScript();
    if (!loaded) {
      throw new Error("Unable to load Razorpay Checkout SDK. Check your internet connection.");
    }

    const orderData = await paymentService.createOrder({
      bookingId,
      paymentPurpose: "FULL_BOOKING",
    });

    const keyId = orderData.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID || "";
    const rzpOrderId = orderData.order?.id;
    const rzpAmount = orderData.order?.amount;
    const rzpCurrency = orderData.order?.currency || "INR";

    const options = {
      key: keyId,
      amount: rzpAmount,
      currency: rzpCurrency,
      name: "Challa Brothers Tour & Travels",
      description: bookingReference ? `${description} (${bookingReference})` : description,
      order_id: rzpOrderId,
      prefill: {
        name: prefill.name || "",
        email: prefill.email || "",
        contact: prefill.contact || "",
      },
      theme: {
        color: "#0B2559",
      },
      handler: async (response) => {
        try {
          const verified = await paymentService.verifyPayment({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
          if (onSuccess) await onSuccess(verified);
        } catch (verifyErr) {
          if (onError) onError(extractApiError(verifyErr, "Payment verification failed"));
        }
      },
      modal: {
        ondismiss: () => {
          if (onDismiss) onDismiss();
        },
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.on("payment.failed", async (resp) => {
      try {
        await paymentService.reportFailure({
          razorpay_order_id: rzpOrderId,
          razorpay_payment_id: resp?.error?.metadata?.payment_id,
          failureReason: resp?.error?.description || "Payment failed in Razorpay Checkout",
        });
      } catch {
        // ignore failure reporting error
      }
      if (onError) onError(resp?.error?.description || "Payment failed");
    });
    rzp.open();
  } catch (err) {
    if (onError) onError(extractApiError(err, "Unable to initiate Razorpay payment"));
  }
}
