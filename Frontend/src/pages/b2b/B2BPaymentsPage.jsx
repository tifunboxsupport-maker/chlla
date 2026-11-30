import { useCallback, useEffect, useState } from "react";
import { CreditCard, Plus, X } from "lucide-react";
import Seo from "../../components/common/Seo";
import { ErrorState, LoadingState } from "../../components/common/StateViews";
import { useToast } from "../../context/ToastContext";
import { b2bService } from "../../services/b2b.service";
import { extractApiError, formatCurrency } from "../../utils/formatters";
import { openRazorpayCheckout } from "../../utils/razorpay";

export default function B2BPaymentsPage() {
  const [data, setData] = useState({ payments: [], summary: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [collectModal, setCollectModal] = useState(null);
  const [collectForm, setCollectForm] = useState({ amount: "", method: "UPI", reference: "", note: "" });
  const [saving, setSaving] = useState(false);
  const [payingLedgerId, setPayingLedgerId] = useState("");
  const toast = useToast();

  const handlePayPlatform = async (p) => {
    const bookingId = p.bookingId?._id || p.bookingId;
    if (!bookingId) return;
    setPayingLedgerId(p._id);
    await openRazorpayCheckout({
      bookingId,
      bookingReference: p.bookingReference,
      description: `B2B Platform Settlement (${p.bookingReference})`,
      prefill: {
        name: p.bookingId?.contactDetails?.fullName || "",
        email: p.bookingId?.contactDetails?.email || "",
        contact: p.bookingId?.contactDetails?.phone || "",
      },
      onSuccess: () => {
        toast.success(`Platform payment verified for ${p.bookingReference}!`);
        setPayingLedgerId("");
        loadPayments();
      },
      onError: (msg) => {
        toast.error(msg || "Razorpay payment failed");
        setPayingLedgerId("");
      },
      onDismiss: () => {
        setPayingLedgerId("");
      },
    });
  };

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await b2bService.listPayments();
      setData(res);
    } catch (err) {
      setError(extractApiError(err, "Unable to load payment tracking"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const handleCollect = async (e) => {
    e.preventDefault();
    if (!collectModal) return;
    setSaving(true);
    try {
      await b2bService.recordCustomerCollection(
        collectModal.bookingId?._id || collectModal.bookingId,
        {
          amount: Number(collectForm.amount),
          method: collectForm.method,
          reference: collectForm.reference,
          note: collectForm.note,
        }
      );
      toast.success("Customer payment recorded");
      setCollectModal(null);
      loadPayments();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to record customer payment"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading B2B payment tracking..." />;
  if (error) return <ErrorState title="Payments Unavailable" message={error} />;

  const { payments = [], summary = {} } = data;

  return (
    <>
      <Seo title="B2B Payment Tracking" canonicalPath="/b2b/payments" />
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-black text-slate-900">
            Customer &amp; Platform Payment Tracking
          </h1>
          <p className="text-xs text-slate-500">
            Track customer collections separately from platform payables. Recording a customer collection does not settle platform dues.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-semibold text-slate-500">Total Customer Selling Value</p>
            <p className="mt-1 font-display text-xl font-black text-slate-900">
              {formatCurrency(summary.totalCustomerSelling)}
            </p>
            <p className="mt-1 text-[11px] text-emerald-700">
              Collected: {formatCurrency(summary.totalCustomerCollected)} • Balance:{" "}
              {formatCurrency(summary.totalCustomerBalance)}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-semibold text-slate-500">Total Payable to Platform</p>
            <p className="mt-1 font-display text-xl font-black text-[#0B2559]">
              {formatCurrency(summary.totalPlatformPayable)}
            </p>
            <p className="mt-1 text-[11px] text-slate-600">
              Paid: {formatCurrency(summary.totalPlatformPaid)} • Due:{" "}
              {formatCurrency(summary.totalPlatformBalance)}
            </p>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 shadow-xs">
            <p className="text-xs font-semibold text-amber-800">Accounting Separation Rule</p>
            <p className="mt-1 text-xs text-amber-900">
              Platform settlements are verified solely by Admin. Credit terms apply only to admin-approved credit accounts.
            </p>
          </div>
        </div>

        {payments.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            <CreditCard className="mx-auto mb-2 h-8 w-8 text-slate-300" />
            No payment ledgers found yet.
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="space-y-3 md:hidden">
              {payments.map((p) => (
                <div
                  key={p._id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-extrabold text-[#0B2559]">
                      {p.bookingReference}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold">
                      {p.platformPaymentStatus}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2.5 text-[11px]">
                    <div>
                      <p className="text-slate-500">Customer Selling</p>
                      <p className="font-bold text-slate-900">{formatCurrency(p.customerSellingAmount)}</p>
                      <p className="text-[10px] text-emerald-700">
                        Paid: {formatCurrency(p.customerCollectedAmount)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Platform Payable</p>
                      <p className="font-bold text-[#0B2559]">{formatCurrency(p.platformPayableAmount)}</p>
                      <p className="text-[10px] text-rose-700">
                        Due: {formatCurrency(p.platformRemainingBalance)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {p.platformRemainingBalance > 0 && (
                      <button
                        type="button"
                        disabled={payingLedgerId === p._id}
                        onClick={() => handlePayPlatform(p)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white"
                      >
                        <CreditCard className="h-3.5 w-3.5" />
                        {payingLedgerId === p._id ? "Opening..." : "Pay Platform (Razorpay)"}
                      </button>
                    )}
                    {p.customerRemainingBalance > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setCollectModal(p);
                          setCollectForm({
                            amount: String(p.customerRemainingBalance),
                            method: "UPI",
                            reference: "",
                            note: "",
                          });
                        }}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0B2559] py-2 text-xs font-bold text-white"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Record Customer Payment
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
                  <th className="px-4 py-3 font-bold">Booking</th>
                  <th className="px-4 py-3 font-bold">Arrangement</th>
                  <th className="px-4 py-3 font-bold">Customer Selling</th>
                  <th className="px-4 py-3 font-bold">Collected / Bal</th>
                  <th className="px-4 py-3 font-bold">Platform Payable</th>
                  <th className="px-4 py-3 font-bold">Platform Paid / Due</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 font-bold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-bold text-[#0B2559]">{p.bookingReference}</td>
                    <td className="px-4 py-3 text-slate-600">{p.paymentArrangement}</td>
                    <td className="px-4 py-3 font-semibold">{formatCurrency(p.customerSellingAmount)}</td>
                    <td className="px-4 py-3">
                      <span className="font-bold text-emerald-700">
                        {formatCurrency(p.customerCollectedAmount)}
                      </span>{" "}
                      /{" "}
                      <span className="text-slate-600">
                        {formatCurrency(p.customerRemainingBalance)}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold text-[#0B2559]">
                      {formatCurrency(p.platformPayableAmount)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-emerald-700">
                        {formatCurrency(p.platformPaidAmount)}
                      </span>{" "}
                      /{" "}
                      <span className="text-rose-700">
                        {formatCurrency(p.platformRemainingBalance)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold">
                        {p.platformPaymentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {p.platformRemainingBalance > 0 && (
                          <button
                            type="button"
                            disabled={payingLedgerId === p._id}
                            onClick={() => handlePayPlatform(p)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                          >
                            <CreditCard className="h-3 w-3" />
                            {payingLedgerId === p._id ? "..." : "Pay Razorpay"}
                          </button>
                        )}
                        {p.customerRemainingBalance > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setCollectModal(p);
                              setCollectForm({
                                amount: String(p.customerRemainingBalance),
                                method: "UPI",
                                reference: "",
                                note: "",
                              });
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#0B2559] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#081B42]"
                          >
                            <Plus className="h-3 w-3" />
                            Record Customer Payment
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

      {collectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-display text-base font-extrabold text-slate-900">
                Record Customer Collection ({collectModal.bookingReference})
              </h2>
              <button type="button" onClick={() => setCollectModal(null)} className="text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCollect} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Amount Collected (Max {formatCurrency(collectModal.customerRemainingBalance)})
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={collectModal.customerRemainingBalance}
                  step="0.01"
                  value={collectForm.amount}
                  onChange={(e) => setCollectForm({ ...collectForm, amount: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Method</label>
                <select
                  value={collectForm.method}
                  onChange={(e) => setCollectForm({ ...collectForm, method: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="UPI">UPI</option>
                  <option value="CASH">Cash</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="CARD">Card</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Reference</label>
                <input
                  type="text"
                  value={collectForm.reference}
                  onChange={(e) => setCollectForm({ ...collectForm, reference: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  placeholder="Receipt or UTR"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCollectModal(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#0B2559] px-5 py-2 text-xs font-bold text-white"
                >
                  {saving ? "Saving..." : "Save Collection"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
