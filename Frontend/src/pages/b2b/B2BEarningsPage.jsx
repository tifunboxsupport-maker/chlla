import { useCallback, useEffect, useState } from "react";
import { Building2, IndianRupee, Landmark, Pencil, Send, Smartphone, Wallet, X } from "lucide-react";
import Seo from "../../components/common/Seo";
import { ErrorState, LoadingState } from "../../components/common/StateViews";
import { useToast } from "../../context/ToastContext";
import { b2bService } from "../../services/b2b.service";
import { extractApiError, formatCurrency, formatDateTime } from "../../utils/formatters";

export default function B2BEarningsPage() {
  const [commissionsData, setCommissionsData] = useState(null);
  const [payouts, setPayouts] = useState([]);
  const [walletInfo, setWalletInfo] = useState({ walletBalance: 0, walletTransactions: [] });
  const [bankDetails, setBankDetails] = useState({
    accountHolderName: "",
    bankName: "",
    accountNumber: "",
    ifscCode: "",
    upiId: "",
  });
  const [bankModalOpen, setBankModalOpen] = useState(false);
  const [bankForm, setBankForm] = useState({
    accountHolderName: "",
    bankName: "",
    accountNumber: "",
    ifscCode: "",
    upiId: "",
  });
  const [savingBank, setSavingBank] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState("BANK_TRANSFER");
  const [requesting, setRequesting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const toast = useToast();

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [cRes, pRes, dRes, profRes] = await Promise.all([
        b2bService.listCommissions(),
        b2bService.listPayouts(),
        b2bService.getDashboard(),
        b2bService.getProfile().catch(() => null),
      ]);
      setCommissionsData(cRes);
      setPayouts(pRes.payouts || []);
      setWalletInfo({
        walletBalance: dRes?.account?.walletBalance || 0,
        walletTransactions: dRes?.account?.walletTransactions || [],
      });
      const bd = profRes?.b2bAccount?.bankDetails || profRes?.account?.bankDetails || {};
      const normalized = {
        accountHolderName: bd.accountHolderName || "",
        bankName: bd.bankName || "",
        accountNumber: bd.accountNumber || "",
        ifscCode: bd.ifscCode || "",
        upiId: bd.upiId || "",
      };
      setBankDetails(normalized);
      setBankForm(normalized);
    } catch (err) {
      setError(extractApiError(err, "Unable to load earnings & payouts"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const hasBankAccount = Boolean(bankDetails.accountNumber && bankDetails.ifscCode);
  const hasUpi = Boolean(bankDetails.upiId);

  const handleSaveBankDetails = async (e) => {
    e.preventDefault();
    setSavingBank(true);
    try {
      await b2bService.updateProfile({ bankDetails: bankForm });
      setBankDetails(bankForm);
      setBankModalOpen(false);
      toast.success("Bank account & UPI details saved!");
    } catch (err) {
      toast.error(extractApiError(err, "Unable to save payout details"));
    } finally {
      setSavingBank(false);
    }
  };

  const handleRequestPayout = async () => {
    if (paymentMethod === "BANK_TRANSFER" && !hasBankAccount) {
      toast.info("Please add your Bank Account details first.");
      setBankModalOpen(true);
      return;
    }
    if (paymentMethod === "UPI" && !hasUpi) {
      toast.info("Please add your UPI ID first.");
      setBankModalOpen(true);
      return;
    }
    setRequesting(true);
    try {
      const res = await b2bService.requestPayout({ paymentMethod });
      if (typeof res?.walletBalance === "number") {
        setWalletInfo((prev) => ({
          ...prev,
          walletBalance: res.walletBalance,
        }));
      }
      toast.success(
        `Payout request ${res.payout?.payoutReference} submitted! Wallet updated.`
      );
      await loadData();
    } catch (err) {
      toast.error(extractApiError(err, "Unable to request payout"));
    } finally {
      setRequesting(false);
    }
  };

  if (loading) return <LoadingState message="Loading earnings & payout history..." />;
  if (error) return <ErrorState title="Earnings Unavailable" message={error} />;

  const summary = commissionsData?.summary || {};
  const commissions = commissionsData?.commissions || [];
  const eligibleAmount =
    summary.eligibleForPayout !== undefined
      ? summary.eligibleForPayout
      : (summary.earned || 0) + (summary.approved || 0);
  const inPayoutAmount = summary.payoutRequested || 0;
  const minPayout = summary.minPayoutAmount ?? 500;

  return (
    <>
      <Seo title="My Earnings & Payouts" canonicalPath="/b2b/earnings" />

      <div className="space-y-5">
        {/* Header & Payout Request Bar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-xl font-black text-slate-900 sm:text-2xl">
              My Earnings &amp; Payouts
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Minimum payout:{" "}
              <span className="font-bold text-[#0B2559]">{formatCurrency(minPayout)}</span>
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:flex sm:items-center">
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-bold text-slate-800 sm:w-auto"
            >
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="UPI">UPI</option>
            </select>
            <button
              type="button"
              onClick={handleRequestPayout}
              disabled={requesting || eligibleAmount < minPayout}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B2559] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#081B42] disabled:opacity-50 sm:w-auto"
            >
              <Send className="h-3.5 w-3.5" />
              {requesting ? "Submitting..." : `Request Payout (${formatCurrency(eligibleAmount)})`}
            </button>
          </div>
        </div>

        {/* 2-Column Mobile / 6-Column Desktop Summary Grid */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: "Wallet Balance", value: walletInfo.walletBalance || 0, color: "text-emerald-700", bg: "bg-emerald-50/70 border-emerald-200" },
            { label: "Total Earned", value: summary.totalEarned || 0, color: "text-[#0B2559]", bg: "bg-white border-slate-200" },
            { label: "Pending / In Payout", value: (summary.pending || 0) + inPayoutAmount, color: "text-amber-700", bg: "bg-white border-slate-200" },
            { label: "Eligible", value: eligibleAmount, color: "text-emerald-700", bg: "bg-white border-slate-200" },
            { label: "Paid", value: summary.paid || 0, color: "text-teal-700", bg: "bg-white border-slate-200" },
            { label: "Reversed", value: summary.reversed || 0, color: "text-rose-700", bg: "bg-white border-slate-200" },
          ].map((item) => (
            <div key={item.label} className={`rounded-2xl border p-3.5 shadow-xs ${item.bg}`}>
              <p className="text-[11px] font-semibold text-slate-500">{item.label}</p>
              <p className={`mt-1 font-display text-lg font-black sm:text-xl ${item.color}`}>
                {formatCurrency(item.value)}
              </p>
            </div>
          ))}
        </div>

        {/* Bank Account & UPI Payout Method Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 font-display text-sm font-extrabold text-slate-900 sm:text-base">
                <Landmark className="h-4 w-4 text-[#0B2559]" />
                Payout Methods (Bank Account &amp; UPI)
              </h2>
              <p className="text-[11px] text-slate-500">
                Add your Bank Account or UPI ID to receive commission payouts.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setBankForm(bankDetails);
                setBankModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#0B2559] bg-white px-3.5 py-2 text-xs font-bold text-[#0B2559] transition hover:bg-[#0B2559] hover:text-white"
            >
              <Pencil className="h-3.5 w-3.5" />
              {hasBankAccount || hasUpi ? "Edit Bank / UPI" : "+ Add Bank / UPI"}
            </button>
          </div>

          <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-slate-800">
                <Building2 className="h-3.5 w-3.5 text-[#0B2559]" />
                Bank Account
              </div>
              {hasBankAccount ? (
                <div className="mt-1.5 space-y-0.5 text-[11px] text-slate-600">
                  <p className="font-semibold text-slate-900">
                    {bankDetails.accountHolderName || "Account Holder"} • {bankDetails.bankName || "Bank"}
                  </p>
                  <p className="font-mono">
                    A/C: ••••{bankDetails.accountNumber.slice(-4)} • IFSC: {bankDetails.ifscCode}
                  </p>
                </div>
              ) : (
                <p className="mt-1 text-[11px] text-amber-700">No bank account added yet.</p>
              )}
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-slate-800">
                <Smartphone className="h-3.5 w-3.5 text-emerald-700" />
                UPI ID
              </div>
              {hasUpi ? (
                <p className="mt-1.5 font-mono text-xs font-bold text-emerald-800">
                  {bankDetails.upiId}
                </p>
              ) : (
                <p className="mt-1 text-[11px] text-amber-700">No UPI ID added yet.</p>
              )}
            </div>
          </div>
        </div>

        {/* Commission History (Mobile Cards + Desktop Table) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <h2 className="flex items-center gap-2 font-display text-sm font-extrabold text-slate-900 sm:text-base">
            <IndianRupee className="h-4 w-4 text-[#0B2559]" />
            Commission History
          </h2>
          {commissions.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">No commissions recorded yet.</p>
          ) : (
            <>
              <div className="mt-3 space-y-2.5 md:hidden">
                {commissions.map((c) => (
                  <div
                    key={c._id}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-[#0B2559]">
                        {c.bookingReference || c.bookingCode}
                      </span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-700">
                        {c.status}
                      </span>
                    </div>
                    <p className="font-semibold text-slate-900">
                      {c.customerName} • {c.productTitle || c.productName}
                    </p>
                    <div className="flex items-center justify-between pt-1 text-[11px]">
                      <span className="text-slate-500">{formatDateTime(c.createdAt)}</span>
                      <span className="font-extrabold text-emerald-700">
                        +{formatCurrency(c.commissionAmount)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 hidden overflow-x-auto md:block">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-4 font-semibold">Booking</th>
                      <th className="py-2 pr-4 font-semibold">Customer</th>
                      <th className="py-2 pr-4 font-semibold">Product</th>
                      <th className="py-2 pr-4 font-semibold">Selling Price</th>
                      <th className="py-2 pr-4 font-semibold">B2B Price</th>
                      <th className="py-2 pr-4 font-semibold">Commission</th>
                      <th className="py-2 pr-4 font-semibold">Status</th>
                      <th className="py-2 font-semibold">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {commissions.map((c) => (
                      <tr key={c._id}>
                        <td className="py-2.5 pr-4 font-bold text-[#0B2559]">
                          {c.bookingReference || c.bookingCode}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-800">{c.customerName}</td>
                        <td className="py-2.5 pr-4 text-slate-600">{c.productTitle || c.productName}</td>
                        <td className="py-2.5 pr-4">{formatCurrency(c.customerSellingPrice)}</td>
                        <td className="py-2.5 pr-4">{formatCurrency(c.b2bPurchasePrice ?? c.agentPurchasePrice)}</td>
                        <td className="py-2.5 pr-4 font-bold text-emerald-700">
                          {formatCurrency(c.commissionAmount)}
                        </td>
                        <td className="py-2.5 pr-4">
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold">
                            {c.status}
                          </span>
                        </td>
                        <td className="py-2.5 text-slate-500">{formatDateTime(c.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Payout Request History (Mobile Cards + Desktop Table) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <h2 className="flex items-center gap-2 font-display text-sm font-extrabold text-slate-900 sm:text-base">
            <Wallet className="h-4 w-4 text-[#0B2559]" />
            Payout Request History
          </h2>
          {payouts.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">No payout requests submitted yet.</p>
          ) : (
            <>
              <div className="mt-3 space-y-2.5 md:hidden">
                {payouts.map((p) => (
                  <div
                    key={p._id}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-[#0B2559]">{p.payoutReference}</span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold">
                        {p.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-slate-900">{formatCurrency(p.amount)}</span>
                      <span className="text-[11px] text-slate-600">{p.paymentMethod}</span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {p.transactionReference ? `UTR: ${p.transactionReference} • ` : ""}
                      {formatDateTime(p.createdAt)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-4 hidden overflow-x-auto md:block">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-4 font-semibold">Payout Ref</th>
                      <th className="py-2 pr-4 font-semibold">Amount</th>
                      <th className="py-2 pr-4 font-semibold">Method</th>
                      <th className="py-2 pr-4 font-semibold">Status</th>
                      <th className="py-2 pr-4 font-semibold">Payment Ref</th>
                      <th className="py-2 font-semibold">Requested At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {payouts.map((p) => (
                      <tr key={p._id}>
                        <td className="py-2.5 pr-4 font-bold text-[#0B2559]">{p.payoutReference}</td>
                        <td className="py-2.5 pr-4 font-bold">{formatCurrency(p.amount)}</td>
                        <td className="py-2.5 pr-4">{p.paymentMethod}</td>
                        <td className="py-2.5 pr-4">
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold">
                            {p.status}
                          </span>
                        </td>
                        <td className="py-2.5 pr-4 text-slate-600">{p.transactionReference || "—"}</td>
                        <td className="py-2.5 text-slate-500">{formatDateTime(p.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Add / Edit Bank Account & UPI Modal */}
      {bankModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <div className="my-8 w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-display text-base font-extrabold text-slate-900">
                Bank Account &amp; UPI Details
              </h2>
              <button
                type="button"
                onClick={() => setBankModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBankDetails} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Account Holder Name
                </label>
                <input
                  type="text"
                  value={bankForm.accountHolderName}
                  onChange={(e) =>
                    setBankForm({ ...bankForm, accountHolderName: e.target.value })
                  }
                  placeholder="Kashi Yatra B2B Travels"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Bank Name</label>
                <input
                  type="text"
                  value={bankForm.bankName}
                  onChange={(e) => setBankForm({ ...bankForm, bankName: e.target.value })}
                  placeholder="State Bank of India"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Account Number
                  </label>
                  <input
                    type="text"
                    value={bankForm.accountNumber}
                    onChange={(e) =>
                      setBankForm({ ...bankForm, accountNumber: e.target.value })
                    }
                    placeholder="123456789012"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">IFSC Code</label>
                  <input
                    type="text"
                    value={bankForm.ifscCode}
                    onChange={(e) =>
                      setBankForm({ ...bankForm, ifscCode: e.target.value.toUpperCase() })
                    }
                    placeholder="SBIN0001234"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs uppercase"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  UPI ID (e.g. agency@upi)
                </label>
                <input
                  type="text"
                  value={bankForm.upiId}
                  onChange={(e) => setBankForm({ ...bankForm, upiId: e.target.value })}
                  placeholder="kashiyatra@okaxis"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBankModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingBank}
                  className="rounded-xl bg-[#0B2559] px-5 py-2 text-xs font-bold text-white disabled:opacity-60"
                >
                  {savingBank ? "Saving..." : "Save Bank & UPI"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
