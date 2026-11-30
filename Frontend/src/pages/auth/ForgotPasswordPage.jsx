import { useState } from "react";
import { Link } from "react-router-dom";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Input from "../../components/common/Input";
import Seo from "../../components/common/Seo";
import PageContainer from "../../components/layout/PageContainer";
import { authService } from "../../services/auth.service";
import { extractApiError } from "../../utils/formatters";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);
    try {
      const res = await authService.forgotPassword({ email });
      setMessage(res.message || "If the email exists, a reset link has been sent.");
    } catch (err) {
      setError(extractApiError(err, "Unable to process request"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Seo title="Forgot Password" canonicalPath="/forgot-password" />
      <PageContainer className="flex min-h-[70vh] items-center justify-center py-12">
        <Card className="w-full max-w-md p-6 sm:p-8">
          <h1 className="text-2xl font-bold text-slate-900">Forgot Password</h1>
          <p className="mt-1 text-sm text-slate-600">
            Enter your registered email to request a password reset token.
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
              {error}
            </div>
          )}
          {message && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
              {message}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <Input
              label="Email Address"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Sending..." : "Send Reset Request"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Have a reset token?{" "}
            <Link to="/reset-password" className="font-semibold text-teal-700 hover:underline">
              Reset Password
            </Link>
          </p>
        </Card>
      </PageContainer>
    </>
  );
}
