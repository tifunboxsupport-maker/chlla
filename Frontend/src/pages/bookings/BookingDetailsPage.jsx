import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CreditCard, RefreshCw, ShieldCheck } from "lucide-react";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Input from "../../components/common/Input";
import Modal from "../../components/common/Modal";
import Seo from "../../components/common/Seo";
import { ErrorState, LoadingState } from "../../components/common/StateViews";
import { useToast } from "../../context/ToastContext";
import { bookingService } from "../../services/booking.service";
import { paymentService } from "../../services/payment.service";
import {
  extractApiError,
  formatCurrency,
  formatDateTime,
} from "../../utils/formatters";

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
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

export default function BookingDetailsPage() {
  const { id } = useParams();
  const toast = useToast();

  const [booking, setBooking] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [paying, setPaying] = useState(false);

  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [cancelEstimate, setCancelEstimate] = useState(null);
  const [estimateLoading, setEstimateLoading] = useState(false);

  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [invoiceData, setInvoiceData] = useState(null);

  const [refundModalOpen, setRefundModalOpen] = useState(false);
  const [refundReason, setRefundReason] = useState("");
  const [refundAmount, setRefundAmount] = useState("");
  const [requestingRefund, setRequestingRefund] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [bookingData, paymentsData] = await Promise.all([
        bookingService.getBookingById(id),
        paymentService.getBookingPayments(id).catch(() => []),
      ]);
      setBooking(bookingData);
      setPayments(paymentsData || []);
    } catch (err) {
      setError(extractApiError(err, "Unable to load booking details"));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handlePayNow = async () => {
    setPaying(true);
    try {
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        toast.error("Unable to load Razorpay Checkout SDK.");
        setPaying(false);
        return;
      }

      const orderData = await paymentService.createOrder({
        bookingId: booking._id,
        paymentPurpose: "FULL_BOOKING",
      });

      const options = {
        key: orderData.keyId,
        amount: orderData.order.amount,
        currency: orderData.order.currency,
        name: "Challa Brothers Tour & Travels",
        description: `Booking ${booking.bookingReference}`,
        order_id: orderData.order.id,
        prefill: {
          name: booking.contactDetails?.fullName,
          email: booking.contactDetails?.email,
          contact: booking.contactDetails?.phone,
        },
        theme: {
          color: "#0B2559",
        },
        handler: async (response) => {
          try {
            await paymentService.verifyPayment(response);
            toast.success("Payment verified and booking confirmed!");
            await loadData();
          } catch (verifyErr) {
            toast.error(
              extractApiError(verifyErr, "Payment verification failed")
            );
            await loadData();
          } finally {
            setPaying(false);
          }
        },
        modal: {
          ondismiss: async () => {
            try {
              await paymentService.reportFailure({
                razorpay_order_id: orderData.order.id,
                failureReason: "Checkout cancelled by user",
              });
              await loadData();
            } catch {
              // Ignore
            } finally {
              setPaying(false);
            }
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", async (resp) => {
        try {
          await paymentService.reportFailure({
            razorpay_order_id: orderData.order.id,
            razorpay_payment_id: resp?.error?.metadata?.payment_id,
            failureReason: resp?.error?.description || "Payment failed",
          });
          toast.error(resp?.error?.description || "Payment failed");
          await loadData();
        } finally {
          setPaying(false);
        }
      });
      rzp.open();
    } catch (err) {
      toast.error(extractApiError(err, "Unable to initiate payment"));
      setPaying(false);
    }
  };

  const handleCancel = async (e) => {
    e.preventDefault();
    setCancelling(true);
    try {
      const updated = await bookingService.cancelBooking(id, cancelReason);
      setBooking(updated);
      setCancelModalOpen(false);
      toast.success("Booking cancelled.");
    } catch (err) {
      toast.error(extractApiError(err, "Failed to cancel booking"));
    } finally {
      setCancelling(false);
    }
  };

  const handleRefundRequest = async (e) => {
    e.preventDefault();
    setRequestingRefund(true);
    try {
      await paymentService.requestRefund(booking._id, {
        ...(refundAmount ? { amount: Number(refundAmount) } : {}),
        reason: refundReason,
      });
      setRefundModalOpen(false);
      setRefundReason("");
      setRefundAmount("");
      toast.success("Refund request submitted for review.");
      await loadData();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to submit refund request"));
    } finally {
      setRequestingRefund(false);
    }
  };

  if (loading) return <LoadingState message="Loading booking details..." />;
  if (error || !booking) return <ErrorState message={error || "Not found"} />;

  const canPay =
    ["PENDING_CONFIRMATION", "PENDING_PAYMENT"].includes(
      booking.bookingStatus
    ) && booking.paymentStatus !== "PAID";

  const hasFailedAttempt = payments.some((p) => p.paymentStatus === "FAILED");

  const canCancel = ![
    "COMPLETED",
    "CANCELLED",
    "REJECTED",
    "EXPIRED",
  ].includes(booking.bookingStatus);

  return (
    <>
      <Seo
        title={`Booking ${booking.bookingReference}`}
        canonicalPath={`/account/bookings/${id}`}
      />
      <div className="space-y-5">
        <Link
          to="/account/bookings"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Bookings
        </Link>

        <Card className="p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <span className="font-mono text-xs font-bold text-teal-700">
                {booking.bookingReference}
              </span>
              <h1 className="mt-1 text-2xl font-bold text-slate-900">
                {booking.bookingCategory === "TOUR_PACKAGE"
                  ? booking.tourSnapshot?.name || "Tour Package Booking"
                  : booking.vehicleSnapshot?.vehicleName || "Vehicle Booking"}
              </h1>
              <p className="text-sm text-slate-600">
                {(booking.serviceType || booking.bookingType || "").replaceAll("_", " ")} •{" "}
                {(booking.operatingMode || "GUIDED_TOUR").replaceAll("_", " ")}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  try {
                    const inv = await bookingService.getBookingInvoice(id);
                    setInvoiceData(inv);
                    setInvoiceModalOpen(true);
                  } catch (err) {
                    toast.error(extractApiError(err, "Unable to load invoice"));
                  }
                }}
              >
                View Invoice
              </Button>
              <Badge tone="teal">
                {booking.bookingStatus.replaceAll("_", " ")}
              </Badge>
              <Badge
                tone={
                  booking.paymentStatus === "PAID"
                    ? "emerald"
                    : booking.paymentStatus === "REFUNDED"
                    ? "slate"
                    : "amber"
                }
              >
                Payment: {booking.paymentStatus}
              </Badge>
              {canCancel && (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    setCancelModalOpen(true);
                    setEstimateLoading(true);
                    bookingService
                      .getCancellationEstimate(id)
                      .then((est) => setCancelEstimate(est))
                      .catch(() => setCancelEstimate(null))
                      .finally(() => setEstimateLoading(false));
                  }}
                >
                  Cancel Booking
                </Button>
              )}
            </div>
          </div>

          <div className="mt-5 grid gap-6 sm:grid-cols-2">
            <div className="space-y-2 text-sm">
              <h2 className="font-bold text-slate-900">
                {booking.bookingCategory === "TOUR_PACKAGE"
                  ? "Tour & Accommodation Details"
                  : "Trip Details"}
              </h2>
              {booking.bookingCategory === "TOUR_PACKAGE" && booking.accommodationAllocation ? (
                <div className="space-y-1.5 text-slate-600">
                  <p>
                    <strong className="text-slate-800">Travellers:</strong>{" "}
                    {booking.travellers?.adults || 1} Adults, {booking.travellers?.children || 0} Children,{" "}
                    {booking.travellers?.infants || 0} Infants
                  </p>
                  <p>
                    <strong className="text-slate-800">Room Sharing:</strong>{" "}
                    {booking.accommodationAllocation.roomSharingOption} ({booking.accommodationAllocation.roomsReserved} room(s))
                  </p>
                  {(booking.accommodationAllocation.hotels || []).map((h, i) => (
                    <p key={i} className="text-xs">
                      • {h.hotelName} ({h.roomTypeName}, {h.nights}N){" "}
                      {h.isExternal ? "[External Partner]" : "[Platform Inventory]"}
                    </p>
                  ))}
                </div>
              ) : null}
              <p className="text-slate-600">
                <strong className="text-slate-800">Pickup:</strong>{" "}
                {booking.pickupLocation?.address || booking.pickupLocation?.city}
              </p>
              {booking.dropLocation && (
                <p className="text-slate-600">
                  <strong className="text-slate-800">Drop:</strong>{" "}
                  {booking.dropLocation?.address || booking.dropLocation?.city}
                </p>
              )}
              <p className="text-slate-600">
                <strong className="text-slate-800">Start:</strong>{" "}
                {formatDateTime(booking.startAt)}
              </p>
              <p className="text-slate-600">
                <strong className="text-slate-800">End:</strong>{" "}
                {formatDateTime(booking.endAt)}
              </p>
              <p className="text-slate-600">
                <strong className="text-slate-800">Passengers:</strong>{" "}
                {booking.passengerCount}
              </p>
            </div>

            <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
              <h2 className="font-bold text-slate-900">Fare Summary</h2>
              {booking.bookingCategory === "TOUR_PACKAGE" ? (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Base Tour Price</span>
                    <span>
                      {formatCurrency(
                        booking.fareBreakdown?.basePrice ?? booking.totalEstimatedPayable,
                        booking.currency
                      )}
                    </span>
                  </div>
                  {booking.tourOptions?.selectedAccommodationDetail && (
                    <div className="flex justify-between">
                      <span className="text-slate-600">
                        Stay: {booking.tourOptions.selectedAccommodationDetail.accommodationCategoryName || "Standard"}
                        {booking.tourOptions.selectedAccommodationDetail.roomCategoryName
                          ? ` (${booking.tourOptions.selectedAccommodationDetail.roomCategoryName})`
                          : ""}
                      </span>
                      <span>
                        +{formatCurrency(
                          booking.tourOptions.selectedAccommodationDetail.totalCost || 0,
                          booking.currency
                        )}
                      </span>
                    </div>
                  )}
                  {(booking.tourOptions?.selectedAddons || []).map((ad, idx) => (
                    <div key={ad.addonId || idx} className="flex justify-between">
                      <span className="text-slate-600">
                        {ad.name} {ad.quantity > 1 ? `× ${ad.quantity}` : ""}
                      </span>
                      <span>+{formatCurrency(ad.totalCost || 0, booking.currency)}</span>
                    </div>
                  ))}
                  {Number(booking.fareBreakdown?.taxes || 0) > 0 && (
                    <div className="flex justify-between">
                      <span className="text-slate-600">
                        Taxes ({booking.fareBreakdown?.gstPercentage || 0}% GST)
                      </span>
                      <span>{formatCurrency(booking.fareBreakdown.taxes, booking.currency)}</span>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Base Fare</span>
                    <span>
                      {formatCurrency(
                        booking.fareBreakdown?.baseFare,
                        booking.currency
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Distance Charges</span>
                    <span>
                      {formatCurrency(
                        booking.fareBreakdown?.distanceCharges,
                        booking.currency
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Duration Charges</span>
                    <span>
                      {formatCurrency(
                        booking.fareBreakdown?.durationCharges,
                        booking.currency
                      )}
                    </span>
                  </div>
                </>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-slate-900">
                <span>Total Payable</span>
                <span>
                  {formatCurrency(
                    booking.totalEstimatedPayable,
                    booking.currency
                  )}
                </span>
              </div>

              {canPay && (
                <div className="pt-3">
                  <Button
                    className="w-full"
                    onClick={handlePayNow}
                    disabled={paying}
                  >
                    {hasFailedAttempt ? (
                      <RefreshCw className="h-4 w-4" />
                    ) : (
                      <CreditCard className="h-4 w-4" />
                    )}
                    {paying
                      ? "Processing Payment..."
                      : hasFailedAttempt
                      ? "Retry Payment with Razorpay"
                      : "Pay Now with Razorpay"}
                  </Button>
                  <p className="mt-2 flex items-center justify-center gap-1 text-[11px] text-slate-500">
                    <ShieldCheck className="h-3.5 w-3.5 text-teal-600" />
                    Cards, UPI, Netbanking &amp; Wallets via Razorpay Checkout
                  </p>
                </div>
              )}

              {booking.paymentStatus === "PAID" && (
                <div className="pt-3">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => setRefundModalOpen(true)}
                  >
                    Request Refund
                  </Button>
                </div>
              )}
            </div>
          </div>

          {payments.length > 0 && (
            <div className="mt-6 border-t border-slate-100 pt-5">
              <h2 className="text-base font-bold text-slate-900">
                Payment Transactions
              </h2>
              <div className="mt-3 space-y-2">
                {payments.map((p) => (
                  <div
                    key={p._id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-4 py-3 text-xs"
                  >
                    <div>
                      <span className="font-mono font-bold text-slate-900">
                        {p.transactionRef}
                      </span>
                      <p className="text-slate-500">
                        Order: {p.gatewayOrderId}
                        {p.failureReason ? ` • ${p.failureReason}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-slate-900">
                        {formatCurrency(p.amount, p.currency)}
                      </span>
                      <Badge
                        tone={
                          p.paymentStatus === "CAPTURED"
                            ? "emerald"
                            : p.paymentStatus === "FAILED"
                            ? "rose"
                            : "amber"
                        }
                      >
                        {p.paymentStatus}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {Array.isArray(booking.timeline) && booking.timeline.length > 0 && (
            <div className="mt-6 border-t border-slate-100 pt-5">
              <h2 className="font-bold text-slate-900">Booking Timeline</h2>
              <div className="mt-3 space-y-2">
                {booking.timeline.map((ev, idx) => (
                  <div
                    key={idx}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-slate-800">{ev.eventType.replaceAll("_", " ")}</span>
                      {ev.newValue ? <span className="text-slate-600"> • {ev.newValue}</span> : null}
                      {ev.note ? <p className="text-slate-500">{ev.note}</p> : null}
                    </div>
                    <span className="text-slate-400">{formatDateTime(ev.createdAt)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      <Modal
        isOpen={cancelModalOpen}
        onClose={() => setCancelModalOpen(false)}
        title="Cancel Booking"
      >
        <form onSubmit={handleCancel} className="space-y-4">
          {estimateLoading ? (
            <p className="text-xs text-slate-500">Calculating cancellation policy &amp; refund estimate...</p>
          ) : cancelEstimate ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs space-y-1 text-slate-700">
              <p className="font-semibold text-amber-900">{cancelEstimate.policyDescription}</p>
              <p>
                Cancellation Charge ({cancelEstimate.cancellationFeePercent}%):{" "}
                <strong>{formatCurrency(cancelEstimate.cancellationFee, cancelEstimate.currency)}</strong>
              </p>
              <p>
                Estimated Refundable Amount:{" "}
                <strong className="text-emerald-700">
                  {formatCurrency(cancelEstimate.estimatedRefundableAmount, cancelEstimate.currency)}
                </strong>
              </p>
            </div>
          ) : null}
          <Input
            label="Reason for Cancellation"
            required
            placeholder="Change of travel plans..."
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setCancelModalOpen(false)}
            >
              Keep Booking
            </Button>
            <Button type="submit" variant="danger" disabled={cancelling}>
              {cancelling ? "Cancelling..." : "Confirm Cancellation"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={refundModalOpen}
        onClose={() => setRefundModalOpen(false)}
        title="Request Refund"
      >
        <form onSubmit={handleRefundRequest} className="space-y-4">
          <Input
            label="Refund Amount (Optional — defaults to full refundable)"
            type="number"
            min="1"
            step="0.01"
            placeholder={String(booking.totalEstimatedPayable)}
            value={refundAmount}
            onChange={(e) => setRefundAmount(e.target.value)}
          />
          <Input
            label="Reason for Refund"
            required
            placeholder="Trip cancelled or partial adjustment..."
            value={refundReason}
            onChange={(e) => setRefundReason(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setRefundModalOpen(false)}
            >
              Close
            </Button>
            <Button type="submit" disabled={requestingRefund}>
              {requestingRefund ? "Submitting..." : "Submit Refund Request"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={invoiceModalOpen}
        onClose={() => setInvoiceModalOpen(false)}
        title={invoiceData ? `Invoice ${invoiceData.invoiceNumber}` : "Invoice"}
      >
        {invoiceData && (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl bg-slate-50 p-3 text-xs space-y-1">
              <p><strong>Booking Ref:</strong> {invoiceData.bookingReference}</p>
              <p><strong>Customer:</strong> {invoiceData.customer?.fullName} ({invoiceData.customer?.email})</p>
              <p><strong>Status:</strong> {invoiceData.bookingStatus} • Payment: {invoiceData.paymentStatus}</p>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold text-slate-900">
              <span>Total Payable</span>
              <span>{formatCurrency(invoiceData.totalPayable, invoiceData.currency)}</span>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => window.print()}>
                Print / Save PDF
              </Button>
              <Button onClick={() => setInvoiceModalOpen(false)}>Close</Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
