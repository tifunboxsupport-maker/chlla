import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { BedDouble, Clock, CreditCard, FileText, RefreshCw, ShieldCheck, Users } from "lucide-react";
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

  const handlePayNow = async ({ installmentTermNumber, payFullRemaining = false } = {}) => {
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
        paymentPurpose: payFullRemaining
          ? booking.amountPaid > 0
            ? "BALANCE"
            : "FULL_BOOKING"
          : installmentTermNumber === 1
          ? "PARTIAL_ADVANCE"
          : "BALANCE",
        ...(installmentTermNumber ? { installmentTermNumber } : {}),
        ...(payFullRemaining ? { payFullRemaining: true } : {}),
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

  const isInstallmentPlan =
    booking.paymentPlanMode === "INSTALLMENTS_3" &&
    Array.isArray(booking.installments) &&
    booking.installments.length > 0;
  const nextPendingTerm = isInstallmentPlan
    ? booking.installments.find((i) => i.status !== "PAID") || null
    : null;
  const remainingPayable =
    booking.amountRemaining > 0
      ? booking.amountRemaining
      : Math.max(0, (booking.totalEstimatedPayable || 0) - (booking.amountPaid || 0));

  const canPay =
    booking.paymentStatus !== "PAID" &&
    (["PENDING_CONFIRMATION", "PENDING_PAYMENT"].includes(booking.bookingStatus) ||
      (booking.paymentStatus === "PARTIALLY_PAID" &&
        ["CONFIRMED", "ASSIGNED", "IN_PROGRESS"].includes(booking.bookingStatus)));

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
      <div className="mx-auto max-w-2xl space-y-4 pb-24">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Booking Summary
          </span>
          <button
            type="button"
            onClick={async () => {
              try {
                const inv = await bookingService.getBookingInvoice(id);
                setInvoiceData(inv);
                setInvoiceModalOpen(true);
              } catch (err) {
                toast.error(extractApiError(err, "Unable to load invoice"));
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            <FileText className="h-3.5 w-3.5" /> View Invoice
          </button>
        </div>

        {/* Hero Booking Card */}
        <Card className="space-y-4 rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold text-slate-500">
              {booking.bookingReference}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                booking.paymentStatus === "PAID"
                  ? "bg-emerald-100 text-emerald-800"
                  : booking.bookingStatus === "CANCELLED"
                  ? "bg-rose-100 text-rose-800"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              <Clock className="h-3 w-3" />
              {booking.bookingStatus.replaceAll("_", " ")}
            </span>
          </div>

          <div>
            <h1 className="font-display text-2xl font-black leading-tight text-slate-900">
              {booking.bookingCategory === "TOUR_PACKAGE"
                ? booking.tourSnapshot?.name || "Tour Package Booking"
                : booking.vehicleSnapshot?.vehicleName || "Vehicle Booking"}
            </h1>
            <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {(booking.serviceType || booking.bookingType || "").replaceAll("_", " ")} •{" "}
              {(booking.operatingMode || "GUIDED_TOUR").replaceAll("_", " ")}
            </p>
          </div>

          <div className="grid grid-cols-2 divide-x divide-slate-200/80 rounded-2xl bg-slate-50/90 p-3.5">
            <div className="pr-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Pickup
              </p>
              <p className="mt-0.5 text-sm font-extrabold text-slate-900">
                {booking.pickupLocation?.address || booking.pickupLocation?.city || "—"}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {formatDateTime(booking.startAt)}
              </p>
            </div>
            <div className="pl-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Drop
              </p>
              <p className="mt-0.5 text-sm font-extrabold text-slate-900">
                {booking.dropLocation?.address || booking.dropLocation?.city || "—"}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {formatDateTime(booking.endAt)}
              </p>
            </div>
          </div>

          {canPay && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 space-y-2.5">
              <div>
                <p className="text-xs font-extrabold text-amber-950">
                  {nextPendingTerm
                    ? booking.paymentStatus === "PARTIALLY_PAID"
                      ? `Next Due: ${nextPendingTerm.label}`
                      : "Pay 1st Term to confirm your booking"
                    : "Complete payment to confirm your booking"}
                </p>
                <p className="mt-0.5 text-[11px] text-amber-800">
                  {nextPendingTerm
                    ? `${nextPendingTerm.stageNote} • Remaining balance: ${formatCurrency(remainingPayable, booking.currency)}`
                    : `Pay ${formatCurrency(remainingPayable, booking.currency)} via Razorpay (UPI, Cards, Netbanking)`}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {nextPendingTerm ? (
                  <>
                    <Button
                      size="sm"
                      onClick={() =>
                        handlePayNow({ installmentTermNumber: nextPendingTerm.termNumber })
                      }
                      disabled={paying}
                      className="flex-1 rounded-full"
                    >
                      <CreditCard className="h-3.5 w-3.5" />
                      {paying
                        ? "Processing..."
                        : `Pay Term ${nextPendingTerm.termNumber} (${formatCurrency(nextPendingTerm.amount, booking.currency)})`}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handlePayNow({ payFullRemaining: true })}
                      disabled={paying}
                      className="rounded-full bg-white"
                    >
                      Pay Full ({formatCurrency(remainingPayable, booking.currency)})
                    </Button>
                  </>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => handlePayNow({ payFullRemaining: true })}
                    disabled={paying}
                    className="w-full rounded-full sm:w-auto"
                  >
                    {hasFailedAttempt ? (
                      <RefreshCw className="h-3.5 w-3.5" />
                    ) : (
                      <CreditCard className="h-3.5 w-3.5" />
                    )}
                    {paying
                      ? "Processing..."
                      : hasFailedAttempt
                      ? "Retry Payment"
                      : "Pay Now & Confirm"}
                  </Button>
                )}
              </div>
            </div>
          )}
        </Card>

        {/* 3-Term Payment Schedule Card */}
        {isInstallmentPlan && (
          <Card className="space-y-3 rounded-2xl border border-slate-200/80 p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-slate-900">
                3-Term Payment Schedule
              </h2>
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                Pending: {formatCurrency(remainingPayable, booking.currency)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
              <div>
                <p className="text-slate-500">Paid So Far</p>
                <p className="font-extrabold text-emerald-700">
                  {formatCurrency(booking.amountPaid || 0, booking.currency)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-slate-500">Remaining Pending</p>
                <p className="font-extrabold text-slate-900">
                  {formatCurrency(remainingPayable, booking.currency)}
                </p>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              {booking.installments.map((inst) => {
                const isNext = nextPendingTerm?.termNumber === inst.termNumber;
                return (
                  <div
                    key={inst.termNumber}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
                      inst.status === "PAID"
                        ? "border-emerald-200 bg-emerald-50/40"
                        : isNext
                        ? "border-amber-300 bg-amber-50/50"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900">{inst.label}</p>
                      <p className="text-[11px] text-slate-500">{inst.stageNote}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-extrabold text-slate-900">
                        {formatCurrency(inst.amount, booking.currency)}
                      </p>
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          inst.status === "PAID"
                            ? "bg-emerald-100 text-emerald-800"
                            : isNext
                            ? "bg-amber-200 text-amber-900"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {inst.status === "PAID" ? "PAID" : isNext ? "DUE NOW" : "UPCOMING"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {/* Tour & Accommodation / Trip Details Card */}
        <Card className="space-y-4 rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-slate-900">
              {booking.bookingCategory === "TOUR_PACKAGE"
                ? "Tour & Accommodation Details"
                : "Trip Details"}
            </h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
              {booking.passengerCount} Passengers
            </span>
          </div>

          {booking.bookingCategory === "TOUR_PACKAGE" && booking.accommodationAllocation ? (
            <div className="space-y-3 text-xs">
              <div className="flex items-start gap-2.5">
                <Users className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                <div>
                  <p className="font-semibold text-slate-500">Travellers</p>
                  <p className="font-bold text-slate-900">
                    {booking.travellers?.adults || 1} Adults, {booking.travellers?.children || 0} Children,{" "}
                    {booking.travellers?.infants || 0} Infants
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <BedDouble className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                <div>
                  <p className="font-semibold text-slate-500">
                    {booking.tourOptions?.selectedAccommodationDetail
                      ? "Stay & Room"
                      : "Room Sharing"}
                  </p>
                  <p className="font-bold text-slate-900">
                    {booking.tourOptions?.selectedAccommodationDetail ? (
                      <>
                        {booking.tourOptions.selectedAccommodationDetail.accommodationCategoryName}
                        {booking.tourOptions.selectedAccommodationDetail.roomCategoryName
                          ? ` • ${booking.tourOptions.selectedAccommodationDetail.roomCategoryName}`
                          : ""}{" "}
                        ({booking.accommodationAllocation.roomsReserved} room)
                      </>
                    ) : (
                      <>
                        {booking.accommodationAllocation.roomSharingOption} (
                        {booking.accommodationAllocation.roomsReserved} room)
                      </>
                    )}
                  </p>
                </div>
              </div>

              {(booking.accommodationAllocation.hotels || []).map((h, i) => (
                <p key={i} className="pl-6 text-xs text-slate-600">
                  • {h.hotelName} ({h.roomTypeName}, {h.nights}N){" "}
                  {h.isExternal ? "[External Partner]" : "[Platform Inventory]"}
                </p>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-600">
              Contact: <strong className="text-slate-900">{booking.contactDetails?.fullName}</strong> ({booking.contactDetails?.phone})
            </p>
          )}
        </Card>

        {/* Fare Summary Card */}
        <Card className="space-y-3 rounded-2xl border border-slate-200/80 p-5 text-sm shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-extrabold text-slate-900">Fare Summary</h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" /> Razorpay Secure
            </span>
          </div>

          <div className="space-y-2.5 pt-1 text-xs">
            {booking.bookingCategory === "TOUR_PACKAGE" ? (
              <>
                <div className="flex items-start justify-between gap-3">
                  <span className="text-slate-600">Base Tour Price</span>
                  <span className="shrink-0 whitespace-nowrap font-bold text-slate-900">
                    {formatCurrency(
                      booking.fareBreakdown?.basePrice ?? booking.totalEstimatedPayable,
                      booking.currency
                    )}
                  </span>
                </div>
                {booking.tourOptions?.selectedAccommodationDetail && (
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-slate-600">
                      Stay: {booking.tourOptions.selectedAccommodationDetail.accommodationCategoryName || "Standard"}
                      {booking.tourOptions.selectedAccommodationDetail.roomCategoryName
                        ? ` (${booking.tourOptions.selectedAccommodationDetail.roomCategoryName})`
                        : ""}
                    </span>
                    <span className="shrink-0 whitespace-nowrap font-bold text-emerald-700">
                      +{formatCurrency(
                        booking.tourOptions.selectedAccommodationDetail.totalCost || 0,
                        booking.currency
                      )}
                    </span>
                  </div>
                )}
                {(booking.tourOptions?.selectedAddons || []).map((ad, idx) => (
                  <div key={ad.addonId || idx} className="flex items-start justify-between gap-3">
                    <span className="text-slate-600">
                      {ad.name} {ad.quantity > 1 ? `× ${ad.quantity}` : ""}
                    </span>
                    <span className="shrink-0 whitespace-nowrap font-bold text-emerald-700">
                      +{formatCurrency(ad.totalCost || 0, booking.currency)}
                    </span>
                  </div>
                ))}
                {Number(booking.fareBreakdown?.taxes || 0) > 0 && (
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-slate-600">
                      Taxes ({booking.fareBreakdown?.gstPercentage || 0}% GST)
                    </span>
                    <span className="shrink-0 whitespace-nowrap font-bold text-slate-900">
                      {formatCurrency(booking.fareBreakdown.taxes, booking.currency)}
                    </span>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="flex justify-between">
                  <span className="text-slate-600">Base Fare</span>
                  <span className="font-bold text-slate-900">
                    {formatCurrency(booking.fareBreakdown?.baseFare, booking.currency)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Distance Charges</span>
                  <span className="font-bold text-slate-900">
                    {formatCurrency(booking.fareBreakdown?.distanceCharges, booking.currency)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Duration Charges</span>
                  <span className="font-bold text-slate-900">
                    {formatCurrency(booking.fareBreakdown?.durationCharges, booking.currency)}
                  </span>
                </div>
              </>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 pt-3">
            <div>
              <p className="text-sm font-extrabold text-slate-900">Total Payable</p>
              <p className="text-[11px] text-slate-500">Includes all add-ons &amp; taxes</p>
            </div>
            <span className="text-xl font-black text-slate-950">
              {formatCurrency(booking.totalEstimatedPayable, booking.currency)}
            </span>
          </div>

          {canPay && (
            <div className="pt-2 space-y-2">
              <Button
                className="w-full rounded-full py-3 text-sm font-bold"
                onClick={() =>
                  handlePayNow(
                    nextPendingTerm
                      ? { installmentTermNumber: nextPendingTerm.termNumber }
                      : { payFullRemaining: true }
                  )
                }
                disabled={paying}
              >
                {hasFailedAttempt ? (
                  <RefreshCw className="h-4 w-4" />
                ) : (
                  <CreditCard className="h-4 w-4" />
                )}
                {paying
                  ? "Processing Payment..."
                  : nextPendingTerm
                  ? `Pay Term ${nextPendingTerm.termNumber} (${formatCurrency(nextPendingTerm.amount, booking.currency)})`
                  : hasFailedAttempt
                  ? "Retry Payment with Razorpay"
                  : "Pay Now with Razorpay"}
              </Button>
              {nextPendingTerm && (
                <Button
                  variant="outline"
                  className="w-full rounded-full py-2.5 text-xs font-bold"
                  onClick={() => handlePayNow({ payFullRemaining: true })}
                  disabled={paying}
                >
                  Pay Full Remaining Balance ({formatCurrency(remainingPayable, booking.currency)})
                </Button>
              )}
              <p className="mt-2.5 flex items-center justify-center gap-1 text-center text-[11px] text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                Cards, UPI, Netbanking &amp; Wallets via Razorpay Checkout
              </p>
            </div>
          )}

          {booking.paymentStatus === "PAID" && (
            <div className="pt-2">
              <Button
                variant="outline"
                size="sm"
                className="w-full rounded-full"
                onClick={() => setRefundModalOpen(true)}
              >
                Request Refund
              </Button>
            </div>
          )}
        </Card>

        {canCancel && (
          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={() => {
                setCancelModalOpen(true);
                setEstimateLoading(true);
                bookingService
                  .getCancellationEstimate(id)
                  .then((est) => setCancelEstimate(est))
                  .catch(() => setCancelEstimate(null))
                  .finally(() => setEstimateLoading(false));
              }}
              className="rounded-full border border-rose-300 bg-white px-6 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50"
            >
              Cancel Booking
            </button>
          </div>
        )}

        {payments.length > 0 && (
          <Card className="rounded-2xl border border-slate-200/80 p-5 shadow-xs">
            <h2 className="text-sm font-extrabold text-slate-900">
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
            </Card>
          )}

          {Array.isArray(booking.timeline) && booking.timeline.length > 0 && (
            <Card className="rounded-2xl border border-slate-200/80 p-5 shadow-xs">
              <h2 className="text-sm font-extrabold text-slate-900">Booking Timeline</h2>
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
            </Card>
          )}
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
