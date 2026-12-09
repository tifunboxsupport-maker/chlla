import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Seo from "../../components/common/Seo";
import { EmptyState, ErrorState, LoadingState } from "../../components/common/StateViews";
import { paymentService } from "../../services/payment.service";
import { extractApiError, formatCurrency, formatDateTime } from "../../utils/formatters";

const STATUS_TONE = {
  CAPTURED: "emerald",
  PAID: "emerald",
  PROCESSED: "emerald",
  APPROVED: "teal",
  PENDING: "amber",
  REQUESTED: "amber",
  CREATED: "amber",
  FAILED: "rose",
  REJECTED: "rose",
};

export default function PaymentHistoryPage() {
  const [tab, setTab] = useState("payments");
  const [payments, setPayments] = useState([]);
  const [refunds, setRefunds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [payRes, refRes] = await Promise.all([
        paymentService.getMyPayments({ limit: 30 }),
        paymentService.getMyRefunds({ limit: 30 }),
      ]);
      setPayments(payRes.payments || []);
      setRefunds(refRes.refunds || []);
    } catch (err) {
      setError(extractApiError(err, "Unable to load payment history"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <>
      <Seo title="Payments & Refunds" canonicalPath="/account/payments" />
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-black text-slate-900 sm:text-2xl">
              Payments &amp; Refunds
            </h1>
            <p className="text-xs text-slate-500 sm:text-sm">
              Transactions, payment statuses &amp; refunds
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={loadData}>
            Refresh
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1 sm:flex sm:w-fit">
          {[
            { id: "payments", label: `Payments (${payments.length})` },
            { id: "refunds", label: `Refunds (${refunds.length})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                tab === item.id ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {loading ? (
          <LoadingState label="Loading transactions..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadData} />
        ) : tab === "payments" ? (
          payments.length === 0 ? (
            <EmptyState
              title="No payment transactions yet"
              description="Your online payments for vehicle and tour bookings will appear here."
            />
          ) : (
            <>
              {/* Mobile App Cards */}
              <div className="space-y-3 md:hidden">
                {payments.map((pay) => (
                  <Card key={pay._id} className="rounded-2xl p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-mono text-xs font-bold text-[#0B2559]">
                          {pay.transactionRef || pay.gatewayPaymentId || pay._id}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Booking:{" "}
                          <span className="font-semibold text-slate-800">
                            {pay.bookingId?.bookingReference || "—"}
                          </span>
                        </p>
                      </div>
                      <Badge tone={STATUS_TONE[pay.status] || "slate"}>{pay.status}</Badge>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                      <div>
                        <p className="text-[11px] font-medium text-slate-500">
                          {pay.gateway || "RAZORPAY"} {pay.method ? `• ${pay.method}` : ""}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {formatDateTime(pay.createdAt)}
                        </p>
                      </div>
                      <p className="font-display text-lg font-black text-slate-900">
                        {formatCurrency(pay.amount || 0, pay.currency || "INR")}
                      </p>
                    </div>

                    {pay.bookingId?._id && (
                      <Link to={`/account/bookings/${pay.bookingId._id}`} className="mt-3 block">
                        <Button size="sm" variant="outline" className="w-full rounded-xl">
                          {["FAILED", "CREATED", "PENDING"].includes(pay.status)
                            ? "Retry / View Booking"
                            : "View Booking"}
                        </Button>
                      </Link>
                    )}
                  </Card>
                ))}
              </div>

              {/* Desktop Table */}
              <Card className="hidden overflow-hidden md:block">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Reference</th>
                      <th className="px-4 py-3">Booking</th>
                      <th className="px-4 py-3">Method</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {payments.map((pay) => (
                      <tr key={pay._id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {pay.transactionRef || pay.gatewayPaymentId || pay._id}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {pay.bookingId?.bookingReference || "—"}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {pay.gateway || "RAZORPAY"} {pay.method ? `• ${pay.method}` : ""}
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          {formatCurrency(pay.amount || 0, pay.currency || "INR")}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={STATUS_TONE[pay.status] || "slate"}>{pay.status}</Badge>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">
                          {formatDateTime(pay.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {pay.bookingId?._id ? (
                            <Link to={`/account/bookings/${pay.bookingId._id}`}>
                              <Button size="sm" variant="outline">
                                {["FAILED", "CREATED", "PENDING"].includes(pay.status)
                                  ? "Retry / View"
                                  : "View Booking"}
                              </Button>
                            </Link>
                          ) : (
                            "—"
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
            </>
          )
        ) : refunds.length === 0 ? (
          <EmptyState
            title="No refund requests"
            description="Any refund requests submitted for your cancelled bookings will appear here."
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Refund Ref</th>
                    <th className="px-4 py-3">Booking</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Reason</th>
                    <th className="px-4 py-3">Requested</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {refunds.map((ref) => (
                    <tr key={ref._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {ref.refundRef || ref._id}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {ref.bookingId?.bookingReference || "—"}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {formatCurrency(ref.amount || 0, ref.currency || "INR")}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={STATUS_TONE[ref.refundStatus] || "amber"}>
                          {ref.refundStatus}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 max-w-xs truncate">
                        {ref.reason || "—"}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {formatDateTime(ref.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </>
  );
}
