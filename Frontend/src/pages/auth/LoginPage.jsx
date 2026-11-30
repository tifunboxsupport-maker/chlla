import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Briefcase, Eye, EyeOff, Lock, Mail, Sparkles, X } from "lucide-react";
import { z } from "zod";
import Seo from "../../components/common/Seo";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { extractApiError } from "../../utils/formatters";

const loginSchema = z.object({
  identifier: z.string().trim().min(3, "Enter your email or phone number"),
  password: z.string().min(1, "Password is required"),
});

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || "/account";

  const [form, setForm] = useState({ identifier: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    const parsed = loginSchema.safeParse(form);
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
      await login(parsed.data);
      toast.success("Welcome back!");
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setServerError(extractApiError(err, "Invalid credentials"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Seo
        title="Sign In"
        description="Sign in to your Challa Brothers account."
        canonicalPath="/login"
      />

      <div className="relative flex min-h-[100dvh] flex-col justify-end bg-slate-900 md:min-h-[calc(100vh-4rem)] md:items-center md:justify-center md:bg-slate-100 md:py-10">
        {/* Blurred Scenic Backdrop */}
        <img
          src="/images/hero-varanasi.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-35 blur-[2px] md:opacity-20"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-slate-950/60 md:bg-slate-900/40"
        />

        {/* Top Skip / Close Icon on Mobile */}
        <Link
          to="/"
          aria-label="Skip login"
          className="absolute left-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-xs transition hover:bg-white/25 md:hidden"
        >
          <X className="h-5 w-5" />
        </Link>

        {/* Center Floating Navy & Gold Challa Brothers Ticket Card */}
        <div className="relative z-10 mx-auto mb-5 w-full max-w-[290px] px-4 md:mb-6">
          <div className="relative rounded-2xl border border-amber-400/50 bg-gradient-to-b from-[#0B2559] to-[#061535] px-5 pb-4 pt-6 text-center text-white shadow-2xl">
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-amber-400 px-4 py-1 text-xs font-extrabold tracking-wide text-slate-950 shadow-md">
              Challa Brothers
            </div>
            <div className="flex items-center justify-center gap-1.5 text-amber-400">
              <Sparkles className="h-4 w-4" />
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Varanasi Travel Desk
              </span>
            </div>
            <p className="mt-1 font-display text-2xl font-black tracking-tight text-white">
              Cabs &amp; Tours
            </p>
            <p className="mt-0.5 text-xs font-medium text-sky-200">
              Verified Rides • Pilgrimage Packages
            </p>
          </div>
        </div>

        {/* Bottom-Sheet Login Card */}
        <div className="relative z-10 w-full rounded-t-[28px] bg-white px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-6 shadow-2xl md:max-w-md md:rounded-3xl md:p-7">
          <div className="flex items-center justify-between">
            <h1 className="font-display text-lg font-extrabold text-slate-900 sm:text-xl">
              Login / Signup
            </h1>
            <Link
              to="/register"
              className="text-xs font-bold text-[#0B2559] hover:underline"
            >
              New account?
            </Link>
          </div>

          {serverError && (
            <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div>
              <div className="flex items-center gap-2.5 rounded-xl border border-slate-300 bg-white px-3.5 py-3 focus-within:border-[#0B2559]">
                <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                <input
                  type="text"
                  name="identifier"
                  placeholder="Mobile number or Email"
                  value={form.identifier}
                  onChange={(e) => setForm({ ...form, identifier: e.target.value })}
                  className="w-full bg-transparent text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              {errors.identifier && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {errors.identifier}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center gap-2.5 rounded-xl border border-slate-300 bg-white px-3.5 py-3 focus-within:border-[#0B2559]">
                <Lock className="h-4 w-4 shrink-0 text-slate-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Password"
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
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <div className="mt-1 flex items-center justify-between">
                {errors.password ? (
                  <p className="text-xs font-medium text-rose-600">
                    {errors.password}
                  </p>
                ) : (
                  <span />
                )}
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-slate-500 hover:text-[#0B2559]"
                >
                  Forgot password?
                </Link>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-gradient-to-r from-[#0B2559] to-[#163D8C] py-3.5 text-sm font-bold text-white shadow-md shadow-blue-950/25 transition hover:from-[#081B42] hover:to-[#0B2559] disabled:opacity-60"
            >
              {submitting ? "Signing In..." : "Login"}
            </button>
          </form>

          <Link
            to="/"
            className="mt-3.5 block text-center text-sm font-semibold text-[#0B2559] hover:underline"
          >
            Skip for now
          </Link>

          <p className="mt-4 text-center text-[11px] text-slate-500">
            By logging in, I agree to{" "}
            <Link to="/terms-and-conditions" className="font-semibold text-sky-600 hover:underline">
              T&amp;Cs
            </Link>{" "}
            and{" "}
            <Link to="/privacy-policy" className="font-semibold text-sky-600 hover:underline">
              Privacy Policy
            </Link>
          </p>

          {/* B2B Travel Agent Login Callout */}
          <div className="mt-5 rounded-2xl border border-[#0B2559]/15 bg-gradient-to-br from-slate-50 to-amber-50/40 p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B2559] text-amber-400">
                <Briefcase className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-sm font-extrabold text-[#0B2559]">
                  Are you a Travel Agent?
                </h2>
                <ul className="mt-1.5 space-y-1 text-xs text-slate-600">
                  <li>• Login as B2B Agent</li>
                  <li>• Access exclusive agent pricing.</li>
                  <li>• Book vehicles and tour packages for your customers.</li>
                  <li>• Track your bookings and commissions.</li>
                </ul>
                <Link
                  to="/b2b/login"
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#0B2559] bg-white px-4 py-2.5 text-xs font-bold text-[#0B2559] transition hover:bg-[#0B2559] hover:text-white"
                >
                  <Briefcase className="h-3.5 w-3.5" />
                  B2B Agent Login
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
