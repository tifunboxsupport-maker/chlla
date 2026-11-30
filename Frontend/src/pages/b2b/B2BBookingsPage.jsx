import { useCallback, useEffect, useState } from "react";
import { CreditCard, Download, Eye, MessageSquare, X, XCircle } from "lucide-react";
import Seo from "../../components/common/Seo";
import { ErrorState, LoadingState } from "../../components/common/StateViews";
import { useToast } from "../../context/ToastContext";
import { b2bService } from "../../services/b2b.service";
import { extractApiError, formatCurrency, formatDateTime } from "../../utils/formatters";
import { openRazorpayCheckout } from "../../utils/razorpay";

const STATUS_TABS = [
  { key: "ALL", label: "All" },
  { key: "PENDING", label: "Pending" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "UPCOMING", label: "Upcoming" },
  { key: "COMPLETED", label: "Completed" },
  { key: "CANCELLED", label: "Cancelled" },
];

export default function B2BBookingsPage() {
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [cancellingId, setCancellingId] = useState("");
  const [payingId, setPayingId] = useState("");
  const [assistanceMsg, setAssistanceMsg] = useState("");
  const [sendingAssistance, setSendingAssistance] = useState(false);
  const toast = useToast();

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = statusFilter === "ALL" ? {} : { status: statusFilter };
      const res = await b2bService.listBookings(params);
      setBookings(res.bookings || []);
    } catch (err) {
      setError(extractApiError(err, "Unable to load B2B bookings"));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleCancel = async (bookingId) => {
    const reason = window.prompt("Enter cancellation reason (optional):", "Cancelled by agent");
    if (reason === null) return;
    setCancellingId(bookingId);
    try {
      await b2bService.cancelBooking(bookingId, reason);
      toast.success("Booking cancelled");
      setSelectedBooking(null);
      loadBookings();
    } catch (err) {
      toast.error(extractApiError(err, "Unable to cancel booking"));
    } finally {
      setCancellingId("");
    }
  };

  const handlePayBooking = async (booking) => {
    setPayingId(booking._id);
    await openRazorpayCheckout({
      bookingId: booking._id,
      bookingReference: booking.bookingReference,
      description: `B2B Booking ${booking.bookingReference}`,
      prefill: {
        name: booking.contactDetails?.fullName || "",
        email: booking.contactDetails?.email || "",
        contact: booking.contactDetails?.phone || "",
      },
      onSuccess: () => {
        toast.success(`Payment verified for ${booking.bookingReference}!`);
        setPayingId("");
        loadBookings();
      },
      onError: (msg) => {
        toast.error(msg || "Razorpay payment failed");
        setPayingId("");
      },
      onDismiss: () => {
        setPayingId("");
      },
    });
  };

  const handleDownloadPdf = async (booking, docType) => {
    try {
      const blob = await b2bService.downloadBookingDocument(booking._id, docType);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${docType.toLowerCase()}-${booking.bookingReference}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`${docType} PDF downloaded`);
    } catch (err) {
      toast.error(extractApiError(err, "Unable to download PDF"));
    }
  };

  const handleAssistance = async (e) => {
    e.preventDefault();
    if (!selectedBooking || !assistanceMsg.trim()) return;
    setSendingAssistance(true);
    try {
      await b2bService.requestBookingAssistance(selectedBooking._id, assistanceMsg.trim());
      toast.success("Assistance request sent to Admin desk");
      setAssistanceMsg("");
    } catch (err) {
      toast.error(extractApiError(err, "Failed to send assistance request"));
    } finally {
      setSendingAssistance(false);
    }
  };

  return (
    <>
      <Seo title="B2B Booking History" canonicalPath="/b2b/bookings" />

      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-black text-slate-900">B2B Booking Management</h1>
          <p className="text-xs text-slate-500">
            Track bookings, download confirmations/quotations/invoices, request cancellations, or contact admin.
          </p>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {STATUS_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setStatusFilter(t.key)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                statusFilter === t.key
                  ? "bg-[#0B2559] text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <LoadingState message="Loading B2B bookings..." />
        ) : error ? (
          <ErrorState title="Bookings Unavailable" message={error} />
        ) : bookings.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No bookings found for this filter.
          </div>
        ) : (
          <>
            {/* Mobile Card List */}
            <div className="space-y-3 md:hidden">
              {bookings.map((b) => (
                <div
                  key={b._id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-extrabold text-[#0B2559]">
                        {b.bookingReference}
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-slate-900">
                        {b.contactDetails?.fullName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {b.contactDetails?.phone} • {b.bookingType}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-800">
                        {b.bookingStatus}
                      </span>
                      <p className="mt-0.5 text-[10px] text-slate-500">{b.paymentStatus}</p>
                    </div>
                  </div>

                  <p className="text-[11px] font-medium text-slate-500">
                    Travel: {formatDateTime(b.startAt)}
                  </p>

                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center text-[11px]">
                    <div>
                      <p className="text-slate-500">Payable</p>
                      <p className="font-extrabold text-slate-900">
                        {formatCurrency(b.b2bSnapshot?.b2bPurchasePrice ?? b.totalEstimatedPayable)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Selling</p>
                      <p className="font-bold text-slate-700">
                        {formatCurrency(b.b2bSnapshot?.customerSellingPrice)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Wallet</p>
                      <p className="font-extrabold text-emerald-700">
                        +{formatCurrency(b.b2bSnapshot?.commissionAmount)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {b.paymentStatus !== "PAID" && b.bookingStatus !== "CANCELLED" && (
                      <button
                        type="button"
                        disabled={payingId === b._id}
                        onClick={() => handlePayBooking(b)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white"
                      >
                        <CreditCard className="h-3.5 w-3.5" />
                        {payingId === b._id ? "Opening..." : "Pay Razorpay"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedBooking(b)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0B2559] py-2 text-xs font-bold text-white"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Manage &amp; PDF
                    </button>
                    {!["CANCELLED", "COMPLETED"].includes(b.bookingStatus) && (
                      <button
                        type="button"
                        disabled={cancellingId === b._id}
                        onClick={() => handleCancel(b._id)}
                        className="inline-flex items-center justify-center gap-1 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-bold text-rose-700"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="px-4 py-3 font-bold">Ref</th>
                  <th className="px-4 py-3 font-bold">Customer</th>
                  <th className="px-4 py-3 font-bold">Travel Details</th>
                  <th className="px-4 py-3 font-bold">B2B Rate</th>
                  <th className="px-4 py-3 font-bold">Selling Price</th>
                  <th className="px-4 py-3 font-bold">Commission</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-bold text-[#0B2559]">{b.bookingReference}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{b.contactDetails?.fullName}</p>
                      <p className="text-[11px] text-slate-500">{b.contactDetails?.phone}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">{b.bookingType}</p>
                      <p className="text-[11px] text-slate-500">{formatDateTime(b.startAt)}</p>
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      {formatCurrency(b.b2bSnapshot?.b2bPurchasePrice ?? b.totalEstimatedPayable)}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {formatCurrency(b.b2bSnapshot?.customerSellingPrice)}
                    </td>
                    <td className="px-4 py-3 font-bold text-emerald-700">
                      {formatCurrency(b.b2bSnapshot?.commissionAmount)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-800">
                        {b.bookingStatus}
                      </span>
                      <p className="mt-0.5 text-[10px] text-slate-500">{b.paymentStatus}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {b.paymentStatus !== "PAID" && b.bookingStatus !== "CANCELLED" && (
                          <button
                            type="button"
                            disabled={payingId === b._id}
                            onClick={() => handlePayBooking(b)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                          >
                            <CreditCard className="h-3.5 w-3.5" />
                            {payingId === b._id ? "..." : "Pay Razorpay"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedBooking(b)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Manage
                        </button>
                        {!["CANCELLED", "COMPLETED"].includes(b.bookingStatus) && (
                          <button
                            type="button"
                            disabled={cancellingId === b._id}
                            onClick={() => handleCancel(b._id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      {/* Booking Detail, PDFs, Timeline & Contact Admin Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <div className="my-8 w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-bold text-[#0B2559]">{selectedBooking.bookingReference}</p>
                <h2 className="font-display text-lg font-extrabold text-slate-900">
                  {selectedBooking.contactDetails?.fullName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Customer Phone</span>
                <span className="font-semibold">{selectedBooking.contactDetails?.phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Public Price</span>
                <span>{formatCurrency(selectedBooking.b2bSnapshot?.publicPrice)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">B2B Purchase Price</span>
                <span className="font-bold text-[#0B2559]">
                  {formatCurrency(selectedBooking.b2bSnapshot?.b2bPurchasePrice)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Commission / Margin</span>
                <span className="font-bold text-emerald-700">
                  {formatCurrency(selectedBooking.b2bSnapshot?.commissionAmount)}
                </span>
              </div>
            </div>

            {/* PDF Downloads */}
            <div className="mt-4 rounded-2xl bg-slate-50 p-3">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Download Official Documents (PDF)
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  { type: "CONFIRMATION", label: "Booking Confirmation" },
                  { type: "QUOTATION", label: "Agent Quotation" },
                  { type: "INVOICE", label: "Platform Invoice / Statement" },
                ].map((d) => (
                  <button
                    key={d.type}
                    type="button"
                    onClick={() => handleDownloadPdf(selectedBooking, d.type)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-[#0B2559] hover:bg-blue-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Contact Admin */}
            <form onSubmit={handleAssistance} className="mt-4 space-y-2">
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <MessageSquare className="h-3.5 w-3.5 text-[#0B2559]" />
                Contact Admin for Booking Assistance
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={assistanceMsg}
                  onChange={(e) => setAssistanceMsg(e.target.value)}
                  placeholder="Describe your request (driver info, route change, etc.)"
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={sendingAssistance || !assistanceMsg.trim()}
                  className="rounded-xl bg-[#0B2559] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                >
                  {sendingAssistance ? "Sending..." : "Send"}
                </button>
              </div>
            </form>

            {/* Timeline */}
            <div className="mt-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Booking Timeline
              </h3>
              <ul className="mt-2 space-y-2 border-l-2 border-slate-200 pl-3 text-xs">
                {(selectedBooking.timeline || []).map((ev, idx) => (
                  <li key={idx}>
                    <p className="font-bold text-slate-800">{ev.eventType || ev.newValue}</p>
                    <p className="text-[11px] text-slate-500">
                      {ev.note} • {formatDateTime(ev.at)}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
