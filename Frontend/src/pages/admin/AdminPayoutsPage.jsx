import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Copy,
  Landmark,
  RefreshCw,
  Search,
  Smartphone,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import Badge from "../../components/common/Badge";
import Card from "../../components/common/Card";
import Seo from "../../components/common/Seo";
import { ErrorState, LoadingState } from "../../components/common/StateViews";
import { useToast } from "../../context/ToastContext";
import { useThrottledCallback } from "../../hooks/useDebounce";
import { adminService } from "../../services/admin.service";
import {
  extractApiError,
  formatCurrency,
  formatDateTime,
} from "../../utils/formatters";

const STATUS_TABS = ["ALL", "PENDING", "APPROVED", "PAID", "REJECTED"];

const statusTone = (status) => {
  if (status === "PAID") return "emerald";
  if (status === "APPROVED") return "teal";
  if (status === "REJECTED") return "rose";
  return "amber";
};

export default function AdminPayoutsPage() {
  const [payouts, setPayouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState("");

  // Modal state for Mark Paid or Reject
  const [actionModal, setActionModal] = useState(null); // { payout, targetStatus: "PAID" | "REJECTED" }
  const [txnRef, setTxnRef] = useState("");
  const [remarks, setRemarks] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const toast = useToast();

  const loadPayouts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await adminService.listAdminB2BPayouts({});
      setPayouts(res.payouts || []);
    } catch (err) {
      setError(extractApiError(err, "Unable to load B2B payout requests"));
    } finally {
      setLoading(false);
    }
  }, []);

  const throttledRefresh = useThrottledCallback(loadPayouts, 800);

  useEffect(() => {
    loadPayouts();
  }, [loadPayouts]);

  const stats = useMemo(() => {
    const acc = {
      pendingCount: 0,
      pendingAmount: 0,
      approvedCount: 0,
      approvedAmount: 0,
      paidCount: 0,
      paidAmount: 0,
      rejectedCount: 0,
      rejectedAmount: 0,
    };
    for (const p of payouts) {
      const amt = Number(p.amount || 0);
      if (p.status === "PENDING") {
        acc.pendingCount += 1;
        acc.pendingAmount += amt;
      } else if (p.status === "APPROVED") {
        acc.approvedCount += 1;
        acc.approvedAmount += amt;
      } else if (p.status === "PAID") {
        acc.paidCount += 1;
        acc.paidAmount += amt;
      } else if (p.status === "REJECTED") {
        acc.rejectedCount += 1;
        acc.rejectedAmount += amt;
      }
    }
    return acc;
  }, [payouts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payouts.filter((p) => {
      if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
      if (!q) return true;
      const hay = [
        p.payoutReference,
        p.b2bAccountId?.businessName,
        p.b2bAccountId?.contactPerson,
        p.b2bAccountId?.contactEmail,
        p.bankDetailsSnapshot?.accountHolderName,
        p.bankDetailsSnapshot?.bankName,
        p.bankDetailsSnapshot?.upiId,
        p.transactionReference,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [payouts, statusFilter, search]);

  const copyText = (val, label) => {
    if (!val) return;
    navigator.clipboard?.writeText(val);
    toast.success(`${label} copied`);
  };

  const handleQuickApprove = async (payout) => {
    setBusyId(payout._id);
    try {
      await adminService.processAdminB2BPayout(payout._id, {
        status: "APPROVED",
        adminRemarks: "Approved by Admin for disbursement",
      });
      toast.success(`Payout ${payout.payoutReference} approved`);
      await loadPayouts();
    } catch (err) {
      toast.error(extractApiError(err, "Unable to approve payout"));
    } finally {
      setBusyId("");
    }
  };

  const openModal = (payout, targetStatus) => {
    setActionModal({ payout, targetStatus });
    setTxnRef(payout.transactionReference || "");
    setRemarks("");
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    if (!actionModal) return;
    const { payout, targetStatus } = actionModal;
    if (targetStatus === "PAID" && !txnRef.trim()) {
      toast.error("Please enter UTR / Transaction Reference number");
      return;
    }
    setSubmitting(true);
    try {
      await adminService.processAdminB2BPayout(payout._id, {
        status: targetStatus,
        transactionReference: targetStatus === "PAID" ? txnRef.trim() : "",
        adminRemarks: remarks.trim(),
      });
      toast.success(
        targetStatus === "PAID"
          ? `Payout ${payout.payoutReference} marked as PAID`
          : `Payout ${payout.payoutReference} rejected & refunded to agent wallet`
      );
      setActionModal(null);
      await loadPayouts();
    } catch (err) {
      toast.error(extractApiError(err, "Unable to update payout status"));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState message="Loading B2B payout requests..." />;
  if (error) return <ErrorState message={error} />;

  return (
    <div className="space-y-6">
      <Seo title="B2B Payout Requests" canonicalPath="/admin/payouts" />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            B2B Payout Requests
          </h1>
          <p className="text-sm text-slate-600">
            Review agent withdrawal requests, verify Bank/UPI details, mark
            transfers as paid with UTR, or reject to refund wallet balance.
          </p>
        </div>
        <button
          type="button"
          onClick={throttledRefresh}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="border-amber-200 bg-amber-50/50 p-4">
          <div className="flex items-center justify-between text-amber-700">
            <span className="text-xs font-semibold uppercase">Pending</span>
            <Clock className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-900">
            {formatCurrency(stats.pendingAmount)}
          </p>
          <p className="mt-0.5 text-xs text-amber-700">
            {stats.pendingCount} request(s) awaiting review
          </p>
        </Card>

        <Card className="border-teal-200 bg-teal-50/50 p-4">
          <div className="flex items-center justify-between text-teal-700">
            <span className="text-xs font-semibold uppercase">Approved</span>
            <Wallet className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-bold text-teal-900">
            {formatCurrency(stats.approvedAmount)}
          </p>
          <p className="mt-0.5 text-xs text-teal-700">
            {stats.approvedCount} ready for bank/UPI transfer
          </p>
        </Card>

        <Card className="border-emerald-200 bg-emerald-50/50 p-4">
          <div className="flex items-center justify-between text-emerald-700">
            <span className="text-xs font-semibold uppercase">Paid Out</span>
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-900">
            {formatCurrency(stats.paidAmount)}
          </p>
          <p className="mt-0.5 text-xs text-emerald-700">
            {stats.paidCount} completed payout(s)
          </p>
        </Card>

        <Card className="border-rose-200 bg-rose-50/40 p-4">
          <div className="flex items-center justify-between text-rose-700">
            <span className="text-xs font-semibold uppercase">Rejected</span>
            <XCircle className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-bold text-rose-900">
            {formatCurrency(stats.rejectedAmount)}
          </p>
          <p className="mt-0.5 text-xs text-rose-700">
            {stats.rejectedCount} refunded back to wallet
          </p>
        </Card>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                statusFilter === tab
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ref, agency, UPI..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-teal-500"
          />
        </div>
      </div>

      {/* Payout Request List */}
      {filtered.length === 0 ? (
        <Card className="p-10 text-center">
          <Wallet className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-700">
            No payout requests found
          </p>
          <p className="mt-1 text-xs text-slate-500">
            When B2B travel agents request commission withdrawals, they will
            appear here for approval and settlement.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {filtered.map((p) => {
            const snap = p.bankDetailsSnapshot || {};
            const isUpi = p.paymentMethod === "UPI";
            const acctDisplay = snap.accountNumber || snap.accountNumberMasked;

            return (
              <Card key={p._id} className="p-4 sm:p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  {/* Left: Ref, Agent, Destination */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-black text-slate-900">
                        {p.payoutReference}
                      </span>
                      <Badge tone={statusTone(p.status)}>{p.status}</Badge>
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                        {isUpi ? (
                          <Smartphone className="h-3 w-3 text-teal-600" />
                        ) : (
                          <Landmark className="h-3 w-3 text-indigo-600" />
                        )}
                        {isUpi ? "UPI" : "Bank Transfer"}
                      </span>
                      <span className="text-xs text-slate-500">
                        Requested {formatDateTime(p.requestedAt || p.createdAt)}
                      </span>
                    </div>

                    <div className="text-xs text-slate-700">
                      <span className="font-bold text-slate-900">
                        {p.b2bAccountId?.businessName || "B2B Agency"}
                      </span>
                      {p.b2bAccountId?.contactPerson && (
                        <span> • {p.b2bAccountId.contactPerson}</span>
                      )}
                      {p.b2bAccountId?.contactPhone && (
                        <span> • {p.b2bAccountId.contactPhone}</span>
                      )}
                      {p.b2bAccountId?.contactEmail && (
                        <span className="text-slate-500">
                          {" "}
                          ({p.b2bAccountId.contactEmail})
                        </span>
                      )}
                    </div>

                    {/* Bank / UPI Destination Box */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
                      {isUpi ? (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-[11px] font-semibold uppercase text-slate-500">
                              UPI ID
                            </p>
                            <p className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                              {snap.upiId || "Not provided"}
                            </p>
                          </div>
                          {snap.upiId && (
                            <button
                              type="button"
                              onClick={() => copyText(snap.upiId, "UPI ID")}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                            >
                              <Copy className="h-3 w-3" /> Copy UPI
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                          <div>
                            <p className="text-[10px] font-semibold uppercase text-slate-500">
                              Account Holder
                            </p>
                            <p className="font-bold text-slate-900">
                              {snap.accountHolderName || "—"}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] font-semibold uppercase text-slate-500">
                              Bank Name
                            </p>
                            <p className="font-bold text-slate-900">
                              {snap.bankName || "—"}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] font-semibold uppercase text-slate-500">
                              Account Number
                            </p>
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-bold text-slate-900">
                                {acctDisplay || "—"}
                              </span>
                              {acctDisplay && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    copyText(acctDisplay, "Account number")
                                  }
                                  className="text-slate-400 hover:text-slate-700"
                                  title="Copy account number"
                                >
                                  <Copy className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          </div>
                          <div>
                            <p className="text-[10px] font-semibold uppercase text-slate-500">
                              IFSC Code
                            </p>
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-bold text-slate-900">
                                {snap.ifscCode || "—"}
                              </span>
                              {snap.ifscCode && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    copyText(snap.ifscCode, "IFSC code")
                                  }
                                  className="text-slate-400 hover:text-slate-700"
                                  title="Copy IFSC"
                                >
                                  <Copy className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {(p.transactionReference || p.adminRemarks) && (
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                        {p.transactionReference && (
                          <span>
                            UTR / Ref:{" "}
                            <strong className="font-mono text-slate-900">
                              {p.transactionReference}
                            </strong>
                          </span>
                        )}
                        {p.adminRemarks && (
                          <span>Remarks: {p.adminRemarks}</span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Right: Amount & Actions */}
                  <div className="flex flex-row items-center justify-between gap-3 border-t border-slate-100 pt-3 lg:flex-col lg:items-end lg:border-t-0 lg:pt-0">
                    <div className="lg:text-right">
                      <p className="text-[11px] font-semibold uppercase text-slate-500">
                        Payout Amount
                      </p>
                      <p className="text-2xl font-black text-slate-900">
                        {formatCurrency(p.amount)}
                      </p>
                    </div>

                    {(p.status === "PENDING" || p.status === "APPROVED") && (
                      <div className="flex flex-wrap gap-2">
                        {p.status === "PENDING" && (
                          <button
                            type="button"
                            disabled={busyId === p._id}
                            onClick={() => handleQuickApprove(p)}
                            className="rounded-xl border border-teal-300 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800 hover:bg-teal-100 disabled:opacity-50"
                          >
                            {busyId === p._id ? "Saving..." : "Approve"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openModal(p, "PAID")}
                          className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          Mark Paid
                        </button>
                        <button
                          type="button"
                          onClick={() => openModal(p, "REJECTED")}
                          className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Mark Paid / Reject Modal */}
      {actionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {actionModal.targetStatus === "PAID"
                  ? "Confirm Payout Transfer"
                  : "Reject Payout Request"}
              </h3>
              <button
                type="button"
                onClick={() => setActionModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-1 text-xs text-slate-600">
              {actionModal.payout.payoutReference} •{" "}
              <strong className="text-slate-900">
                {formatCurrency(actionModal.payout.amount)}
              </strong>{" "}
              ({actionModal.payout.b2bAccountId?.businessName})
            </p>

            {actionModal.targetStatus === "REJECTED" && (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                Rejecting this request will automatically refund{" "}
                <strong>{formatCurrency(actionModal.payout.amount)}</strong>{" "}
                back to the agent&apos;s wallet balance and make their
                commissions eligible again.
              </div>
            )}

            <form onSubmit={handleModalSubmit} className="mt-4 space-y-3">
              {actionModal.targetStatus === "PAID" && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    UTR / Bank or UPI Transaction Reference *
                  </label>
                  <input
                    type="text"
                    required
                    value={txnRef}
                    onChange={(e) => setTxnRef(e.target.value)}
                    placeholder="e.g. UTR432198765432 / UPI Ref"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-500"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Admin Remarks{" "}
                  {actionModal.targetStatus === "REJECTED" ? "(Reason)" : "(Optional)"}
                </label>
                <textarea
                  rows={3}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder={
                    actionModal.targetStatus === "PAID"
                      ? "Transferred via NEFT/IMPS/UPI..."
                      : "Invalid IFSC / bank mismatch..."
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActionModal(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`rounded-xl px-4 py-2 text-xs font-bold text-white disabled:opacity-50 ${
                    actionModal.targetStatus === "PAID"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-rose-600 hover:bg-rose-700"
                  }`}
                >
                  {submitting
                    ? "Processing..."
                    : actionModal.targetStatus === "PAID"
                      ? "Confirm Paid"
                      : "Reject & Refund Wallet"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
