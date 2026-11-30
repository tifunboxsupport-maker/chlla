import { useEffect, useState } from "react";
import { Building2, Save, ShieldCheck } from "lucide-react";
import Seo from "../../components/common/Seo";
import { ErrorState, LoadingState } from "../../components/common/StateViews";
import { useToast } from "../../context/ToastContext";
import { b2bService } from "../../services/b2b.service";
import { extractApiError, formatCurrency } from "../../utils/formatters";

export default function B2BProfilePage() {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    contactPerson: "",
    contactEmail: "",
    contactPhone: "",
    registeredAddress: "",
    gstNumber: "",
    panNumber: "",
    bankDetails: {
      accountHolderName: "",
      accountNumber: "",
      ifscCode: "",
      bankName: "",
      upiId: "",
    },
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const toast = useToast();

  useEffect(() => {
    let active = true;
    b2bService
      .getProfile()
      .then((res) => {
        if (!active) return;
        setProfile(res.b2bAccount);
        const acc = res.b2bAccount || {};
        setForm({
          contactPerson: acc.contactPerson || "",
          contactEmail: acc.contactEmail || "",
          contactPhone: acc.contactPhone || "",
          registeredAddress: acc.registeredAddress || "",
          gstNumber: acc.gstNumber || "",
          panNumber: acc.panNumber || "",
          bankDetails: {
            accountHolderName: acc.bankDetails?.accountHolderName || "",
            accountNumber: acc.bankDetails?.accountNumber || "",
            ifscCode: acc.bankDetails?.ifscCode || "",
            bankName: acc.bankDetails?.bankName || "",
            upiId: acc.bankDetails?.upiId || "",
          },
        });
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, "Unable to load agency profile"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await b2bService.updateProfile(form);
      setProfile(res.b2bAccount);
      toast.success("Agency profile & bank details updated");
    } catch (err) {
      toast.error(extractApiError(err, "Update failed"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading B2B agency profile..." />;
  if (error) return <ErrorState title="Profile Unavailable" message={error} />;

  return (
    <>
      <Seo title="Agency Profile" canonicalPath="/b2b/profile" />

      <div className="mx-auto max-w-4xl space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0B2559] text-amber-400">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <h1 className="font-display text-xl font-black text-slate-900">
                  {profile?.businessName}
                </h1>
                <p className="text-xs text-slate-500">
                  {profile?.businessType} • Plan:{" "}
                  <span className="font-bold text-[#0B2559]">{profile?.pricingPlan}</span>
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
              <ShieldCheck className="h-3.5 w-3.5" />
              {profile?.verificationStatus}
            </span>
          </div>

          <div className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-3">
            <div>
              <p className="text-slate-500">Commission Method</p>
              <p className="font-bold text-slate-900">{profile?.commissionMethod}</p>
            </div>
            <div>
              <p className="text-slate-500">Commission Rate</p>
              <p className="font-bold text-slate-900">
                {profile?.commissionConfig?.type === "FLAT"
                  ? formatCurrency(profile?.commissionConfig?.value)
                  : `${profile?.commissionConfig?.value ?? 0}%`}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Minimum Payout</p>
              <p className="font-bold text-slate-900">{formatCurrency(profile?.minPayoutAmount)}</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="font-display text-base font-extrabold text-slate-900">
            Contact &amp; Business Details
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Contact Person</label>
              <input
                type="text"
                value={form.contactPerson}
                onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Contact Email</label>
              <input
                type="email"
                value={form.contactEmail}
                onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Contact Phone</label>
              <input
                type="text"
                value={form.contactPhone}
                onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">GST Number</label>
              <input
                type="text"
                value={form.gstNumber}
                onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm uppercase"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-slate-700">Registered Address</label>
              <input
                type="text"
                value={form.registeredAddress}
                onChange={(e) => setForm({ ...form, registeredAddress: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <h2 className="border-t border-slate-100 pt-5 font-display text-base font-extrabold text-slate-900">
            Bank &amp; UPI Details (For Commission Payouts)
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Account Holder Name</label>
              <input
                type="text"
                value={form.bankDetails.accountHolderName}
                onChange={(e) =>
                  setForm({
                    ...form,
                    bankDetails: { ...form.bankDetails, accountHolderName: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Bank Name</label>
              <input
                type="text"
                value={form.bankDetails.bankName}
                onChange={(e) =>
                  setForm({
                    ...form,
                    bankDetails: { ...form.bankDetails, bankName: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Account Number</label>
              <input
                type="text"
                value={form.bankDetails.accountNumber}
                onChange={(e) =>
                  setForm({
                    ...form,
                    bankDetails: { ...form.bankDetails, accountNumber: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">IFSC Code</label>
              <input
                type="text"
                value={form.bankDetails.ifscCode}
                onChange={(e) =>
                  setForm({
                    ...form,
                    bankDetails: { ...form.bankDetails, ifscCode: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm uppercase"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-slate-700">UPI ID</label>
              <input
                type="text"
                value={form.bankDetails.upiId}
                onChange={(e) =>
                  setForm({
                    ...form,
                    bankDetails: { ...form.bankDetails, upiId: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                placeholder="agency@upi"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0B2559] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#081B42] disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
