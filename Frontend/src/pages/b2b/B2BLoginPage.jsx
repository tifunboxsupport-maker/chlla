import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Briefcase, CheckCircle2, Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";
import { z } from "zod";
import Seo from "../../components/common/Seo";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { extractApiError } from "../../utils/formatters";

const b2bLoginSchema = z.object({
  identifier: z.string().trim().min(3, "Enter your registered email or phone number"),
  password: z.string().min(1, "Password is required"),
});

export default function B2BLoginPage() {
  const { loginB2B } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || "/b2b";

  const [form, setForm] = useState({ identifier: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    const parsed = b2bLoginSchema.safeParse(form);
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
      const data = await loginB2B(parsed.data);
      toast.success(`Welcome back, ${data.b2bAccount?.businessName || data.user?.fullName}!`);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setServerError(extractApiError(err, "Unable to sign in to B2B portal"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Seo
        title="B2B Travel Agent Login"
        description="Sign in to the Challa Brothers B2B Travel Agent Portal for exclusive rates, bookings, and commissions."
        canonicalPath="/b2b/login"
      />

      <div className="relative flex min-h-[100dvh] flex-col justify-center bg-gradient-to-br from-[#061535] via-[#0B2559] to-[#12357A] px-4 py-10">
        <div className="mx-auto w-full max-w-4xl">
          <Link
            to="/login"
            className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Customer Login
          </Link>

          <div className="grid gap-6 overflow-hidden rounded-3xl bg-white shadow-2xl md:grid-cols-5">
            {/* Left Info Panel */}
            <div className="flex flex-col justify-between bg-gradient-to-b from-[#0B2559] to-[#061535] p-7 text-white md:col-span-2">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/20 px-3 py-1 text-xs font-bold text-amber-300">
                  <Briefcase className="h-3.5 w-3.5" />
                  B2B Partner Desk
                </div>
                <h1 className="mt-4 font-display text-2xl font-black leading-tight">
                  Challa Brothers Travel Agent Portal
                </h1>
                <p className="mt-2 text-xs leading-relaxed text-sky-200">
                  Dedicated booking workspace for approved travel agencies, tour operators, and corporate partners.
                </p>

                <ul className="mt-6 space-y-3 text-xs text-slate-100">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <span>Exclusive B2B net rates on Sedan, SUV, Tempo Traveller, Buses &amp; Varanasi Tour Packages</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <span>Instant server-verified quotes &amp; transparent customer vs. agent pricing</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <span>Automated commission ledger &amp; bank/UPI payout requests</span>
                  </li>
                </ul>
              </div>

              <div className="mt-8 rounded-xl border border-white/10 bg-white/5 p-3 text-[11px] text-sky-200">
                <div className="flex items-center gap-1.5 font-bold text-amber-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin-Verified Access
                </div>
                <p className="mt-1">
                  Only approved B2B partner accounts can sign in and access agent pricing.
                </p>
              </div>
            </div>

            {/* Right Form Panel */}
            <div className="p-7 md:col-span-3 md:p-9">
              <h2 className="font-display text-xl font-extrabold text-slate-900">
                B2B Agent Sign In
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Use your registered agent email or phone number and password.
              </p>

              {serverError && (
                <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                  {serverError}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Registered Email or Phone
                  </label>
                  <div className="flex items-center gap-2.5 rounded-xl border border-slate-300 bg-white px-3.5 py-3 focus-within:border-[#0B2559]">
                    <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                    <input
                      type="text"
                      name="identifier"
                      placeholder="agent@agency.com or 98XXXXXXXX"
                      value={form.identifier}
                      onChange={(e) => setForm({ ...form, identifier: e.target.value })}
                      className="w-full bg-transparent text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>
                  {errors.identifier && (
                    <p className="mt-1 text-xs font-medium text-rose-600">{errors.identifier}</p>
                  )}
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700">Password</label>
                    <Link
                      to="/forgot-password"
                      className="text-xs font-semibold text-[#0B2559] hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="flex items-center gap-2.5 rounded-xl border border-slate-300 bg-white px-3.5 py-3 focus-within:border-[#0B2559]">
                    <Lock className="h-4 w-4 shrink-0 text-slate-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      placeholder="Enter your password"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      className="w-full bg-transparent text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="text-slate-400 hover:text-slate-700"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="mt-1 text-xs font-medium text-rose-600">{errors.password}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-gradient-to-r from-[#0B2559] to-[#163D8C] py-3.5 text-sm font-bold text-white shadow-md shadow-blue-950/20 transition hover:from-[#081B42] hover:to-[#0B2559] disabled:opacity-60"
                >
                  {submitting ? "Signing In..." : "Sign In to B2B Portal"}
                </button>
              </form>

              <div className="mt-6 border-t border-slate-100 pt-5 text-center">
                <p className="text-xs text-slate-600">
                  Want to partner with Challa Brothers?{" "}
                  <Link
                    to="/b2b/register"
                    className="font-bold text-[#0B2559] hover:underline"
                  >
                    Request B2B Agent Access
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
