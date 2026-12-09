import { useCallback, useEffect, useState } from "react";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Input from "../../components/common/Input";
import Modal from "../../components/common/Modal";
import { EmptyState, ErrorState, LoadingState } from "../../components/common/StateViews";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useDebouncedValue } from "../../hooks/useDebounce";
import { hasPermission } from "../../routes/AdminRoute";
import adminService from "../../services/admin.service";
import { extractApiError, formatCurrency, formatDateTime } from "../../utils/formatters";

const STATUS_TONE = {
  CAPTURED: "emerald",
  PAID: "emerald",
  PROCESSED: "emerald",
  APPROVED: "teal",
  PENDING: "amber",
  REQUESTED: "amber",
  FAILED: "rose",
  REJECTED: "rose",
};

export default function AdminFinancePage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const canManageRefunds = hasPermission(user, "refunds.manage");

  const [tab, setTab] = useState("payments");
  const [payments, setPayments] = useState([]);
  const [refunds, setRefunds] = useState([]);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 400);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [refundModal, setRefundModal] = useState({ open: false, refund: null, action: "approve", remarks: "" });
  const [submitting, setSubmitting] = useState(false);

  const loadFinance = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (tab === "payments") {
        const res = await adminService.listPayments({ limit: 40, ...(debouncedSearch ? { search: debouncedSearch } : {}) });
        setPayments(res.items || res.payments || res.data || (Array.isArray(res) ? res : []));
      } else {
        const res = await adminService.listRefunds({ limit: 40, ...(debouncedSearch ? { search: debouncedSearch } : {}) });
        setRefunds(res.items || res.refunds || res.data || (Array.isArray(res) ? res : []));
      }
    } catch (err) {
      setError(extractApiError(err, "Failed to load finance records"));
    } finally {
      setLoading(false);
    }
  }, [tab, debouncedSearch]);

  useEffect(() => {
    loadFinance();
  }, [loadFinance]);

  const handleRefundAction = async (e) => {
    e.preventDefault();
    if (!refundModal.refund) return;
    setSubmitting(true);
    try {
      const id = refundModal.refund._id;
      if (refundModal.action === "approve") {
        await adminService.approveRefund(id, refundModal.remarks);
      } else if (refundModal.action === "reject") {
        await adminService.rejectRefund(id, refundModal.remarks);
      } else {
        await adminService.processRefund(id, refundModal.remarks);
      }
      showToast(`Refund ${refundModal.action}d successfully`, "success");
      setRefundModal({ open: false, refund: null, action: "approve", remarks: "" });
      loadFinance();
    } catch (err) {
      showToast(extractApiError(err, "Refund action failed"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Payments & Refunds</h1>
          <p className="text-sm text-slate-600">
            Track online Razorpay transactions, payment verifications, and refund workflows.
          </p>
        </div>
        <Button variant="outline" onClick={loadFinance}>
          Refresh
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2 rounded-lg bg-slate-100 p-1">
          {[
            { id: "payments", label: "Payments" },
            { id: "refunds", label: "Refund Requests" },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                tab === item.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="w-full sm:w-72">
          <Input
            placeholder={`Search ${tab}...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <LoadingState label={`Loading ${tab}...`} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadFinance} />
      ) : tab === "payments" ? (
        payments.length === 0 ? (
          <EmptyState title="No payments found" description="Completed or pending payment transactions will appear here." />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Payment / Order ID</th>
                    <th className="px-4 py-3">Booking</th>
                    <th className="px-4 py-3">Gateway / Method</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {payments.map((pay) => (
                    <tr key={pay._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{pay.gatewayPaymentId || pay.gatewayOrderId || pay._id}</p>
                        <p className="text-xs text-slate-500">{pay.user?.email || "—"}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {pay.booking?.bookingNumber || pay.bookingNumber || pay.booking?._id || "—"}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {pay.gateway || "RAZORPAY"} {pay.paymentMethod ? `• ${pay.paymentMethod}` : ""}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {formatCurrency(pay.amount || 0, pay.currency || "INR")}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={STATUS_TONE[pay.status] || "slate"}>{pay.status || "PENDING"}</Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(pay.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )
      ) : refunds.length === 0 ? (
        <EmptyState title="No refund requests" description="Refund requests submitted by customers or staff will appear here." />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="px-4 py-3">Refund ID</th>
                  <th className="px-4 py-3">Booking</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Requested</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {refunds.map((ref) => (
                  <tr key={ref._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{ref.refundNumber || ref._id}</p>
                      <p className="text-xs text-slate-500">{ref.reason || "Customer cancellation"}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {ref.booking?.bookingNumber || ref.booking || "—"}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {formatCurrency(ref.amount || 0, ref.currency || "INR")}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={STATUS_TONE[ref.status] || "amber"}>{ref.status || "PENDING"}</Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(ref.createdAt)}</td>
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      {canManageRefunds ? (
                        <>
                          {(ref.status === "PENDING" || ref.status === "REQUESTED") && (
                            <>
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => setRefundModal({ open: true, refund: ref, action: "approve", remarks: "" })}
                              >
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={() => setRefundModal({ open: true, refund: ref, action: "reject", remarks: "" })}
                              >
                                Reject
                              </Button>
                            </>
                          )}
                          {ref.status === "APPROVED" && (
                            <Button
                              size="sm"
                              onClick={() => setRefundModal({ open: true, refund: ref, action: "process", remarks: "" })}
                            >
                              Process Payout
                            </Button>
                          )}
                        </>
                      ) : (
                        <span className="text-xs text-slate-400">View only</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        isOpen={refundModal.open}
        onClose={() => setRefundModal({ open: false, refund: null, action: "approve", remarks: "" })}
        title={`Confirm Refund ${refundModal.action.toUpperCase()}`}
      >
        <form onSubmit={handleRefundAction} className="space-y-4">
          <p className="text-sm text-slate-600">
            Amount:{" "}
            <span className="font-semibold text-slate-900">
              {formatCurrency(refundModal.refund?.amount || 0)}
            </span>
          </p>
          <Input
            label="Admin Remarks"
            value={refundModal.remarks}
            onChange={(e) => setRefundModal((prev) => ({ ...prev, remarks: e.target.value }))}
            placeholder="Optional audit note"
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRefundModal({ open: false, refund: null, action: "approve", remarks: "" })}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Processing..." : `Confirm ${refundModal.action}`}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
