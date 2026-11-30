import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Briefcase, CheckCircle2 } from "lucide-react";
import { z } from "zod";
import Seo from "../../components/common/Seo";
import { b2bService } from "../../services/b2b.service";
import { extractApiError } from "../../utils/formatters";

const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Agent name is required"),
  businessName: z.string().trim().min(2, "Business / company name is required"),
  businessType: z.enum(["TRAVEL_AGENCY", "CORPORATE", "TOUR_OPERATOR", "EVENT_PLANNER"]),
  email: z.string().trim().email("Valid business email is required"),
  phone: z.string().trim().min(10, "Valid 10-digit phone number is required"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  registeredAddress: z.string().trim().min(5, "Business address is required"),
  gstNumber: z.string().trim().optional(),
  panNumber: z.string().trim().optional(),
});

export default function B2BRegisterPage() {
  const [form, setForm] = useState({
    fullName: "",
    businessName: "",
    businessType: "TRAVEL_AGENCY",
    email: "",
    phone: "",
    password: "",
    registeredAddress: "",
    gstNumber: "",
    panNumber: "",
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedAccount, setSubmittedAccount] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    const parsed = registerSchema.safeParse(form);
    if (!parsed.success) {
      const fieldErrors = {};
      parsed.error.issues.forEach((i) => {
        fieldErrors[i.path[0]] = i.message;
      });
      setErrors(fieldErrors);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const res = await b2bService.register(parsed.data);
      setSubmittedAccount(res);
    } catch (err) {
      setServerError(extractApiError(err, "Registration failed"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Seo
        title="B2B Partner Registration"
        description="Apply for a Challa Brothers B2B Travel Agent partner account."
        canonicalPath="/b2b/register"
      />

      <div className="min-h-[100dvh] bg-gradient-to-br from-[#061535] via-[#0B2559] to-[#12357A] px-4 py-10">
        <div className="mx-auto max-w-2xl">
          <Link
            to="/b2b/login"
            className="mb-5 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to B2B Agent Login
          </Link>

          <div className="rounded-3xl bg-white p-7 shadow-2xl md:p-9">
            {submittedAccount ? (
              <div className="py-6 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h1 className="mt-4 font-display text-2xl font-extrabold text-slate-900">
                  Application Submitted!
                </h1>
                <p className="mt-2 text-sm text-slate-600">
                  Thank you, <span className="font-semibold">{submittedAccount.b2bAccount?.businessName}</span>.
                  Your B2B partner account is currently{" "}
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                    PENDING APPROVAL
                  </span>
                  .
                </p>
                <p className="mt-3 text-xs text-slate-500">
                  Our Varanasi B2B desk will review your business details and approve your pricing plan. Once approved, you can sign in using your email/phone and password.
                </p>
                <Link
                  to="/b2b/login"
                  className="mt-6 inline-flex items-center justify-center rounded-xl bg-[#0B2559] px-6 py-3 text-sm font-bold text-white hover:bg-[#081B42]"
                >
                  Go to B2B Login
                </Link>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B2559] text-amber-400">
                    <Briefcase className="h-5 w-5" />
                  </div>
                  <div>
                    <h1 className="font-display text-xl font-extrabold text-slate-900">
                      Request B2B Travel Agent Access
                    </h1>
                    <p className="text-xs text-slate-500">
                      Register your travel agency to unlock net B2B rates &amp; commissions after admin approval.
                    </p>
                  </div>
                </div>

                {serverError && (
                  <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                    {serverError}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Agent Full Name *</label>
                    <input
                      type="text"
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0B2559] focus:outline-none"
                      placeholder="Rajesh Sharma"
                    />
                    {errors.fullName && <p className="mt-1 text-xs text-rose-600">{errors.fullName}</p>}
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Company / Agency Name *</label>
                    <input
                      type="text"
                      value={form.businessName}
                      onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0B2559] focus:outline-none"
                      placeholder="Kashi Yatra Travels"
                    />
                    {errors.businessName && <p className="mt-1 text-xs text-rose-600">{errors.businessName}</p>}
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Business Type *</label>
                    <select
                      value={form.businessType}
                      onChange={(e) => setForm({ ...form, businessType: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0B2559] focus:outline-none"
                    >
                      <option value="TRAVEL_AGENCY">Travel Agency</option>
                      <option value="TOUR_OPERATOR">Tour Operator</option>
                      <option value="CORPORATE">Corporate Partner</option>
                      <option value="EVENT_PLANNER">Event Planner</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Phone Number *</label>
                    <input
                      type="text"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0B2559] focus:outline-none"
                      placeholder="9876543210"
                    />
                    {errors.phone && <p className="mt-1 text-xs text-rose-600">{errors.phone}</p>}
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Business Email *</label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0B2559] focus:outline-none"
                      placeholder="bookings@kashiyatra.in"
                    />
                    {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Password *</label>
                    <input
                      type="password"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0B2559] focus:outline-none"
                      placeholder="Minimum 8 characters"
                    />
                    {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password}</p>}
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-bold text-slate-700">Registered Business Address *</label>
                    <input
                      type="text"
                      value={form.registeredAddress}
                      onChange={(e) => setForm({ ...form, registeredAddress: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0B2559] focus:outline-none"
                      placeholder="Sigra, Varanasi, Uttar Pradesh - 221010"
                    />
                    {errors.registeredAddress && <p className="mt-1 text-xs text-rose-600">{errors.registeredAddress}</p>}
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">GST Number (Optional)</label>
                    <input
                      type="text"
                      value={form.gstNumber}
                      onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm uppercase focus:border-[#0B2559] focus:outline-none"
                      placeholder="09ABCDE1234F1Z5"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">PAN Number (Optional)</label>
                    <input
                      type="text"
                      value={form.panNumber}
                      onChange={(e) => setForm({ ...form, panNumber: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm uppercase focus:border-[#0B2559] focus:outline-none"
                      placeholder="ABCDE1234F"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="mt-2 w-full rounded-xl bg-gradient-to-r from-[#0B2559] to-[#163D8C] py-3.5 text-sm font-bold text-white shadow-md transition hover:from-[#081B42] hover:to-[#0B2559] disabled:opacity-60"
                    >
                      {submitting ? "Submitting Application..." : "Submit B2B Partner Application"}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
