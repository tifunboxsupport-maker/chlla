import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Input from "../../components/common/Input";
import Seo from "../../components/common/Seo";
import PageContainer from "../../components/layout/PageContainer";
import { useToast } from "../../context/ToastContext";
import { authService } from "../../services/auth.service";
import { extractApiError } from "../../utils/formatters";

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [token, setToken] = useState(searchParams.get("token") || "");
  const [newPassword, setNewPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await authService.resetPassword({ token, newPassword });
      toast.success("Password reset successfully! Please sign in.");
      navigate("/login");
    } catch (err) {
      setError(extractApiError(err, "Unable to reset password"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Seo title="Reset Password" canonicalPath="/reset-password" />
      <PageContainer className="flex min-h-[70vh] items-center justify-center py-12">
        <Card className="w-full max-w-md p-6 sm:p-8">
          <h1 className="text-2xl font-bold text-slate-900">Reset Password</h1>
          <p className="mt-1 text-sm text-slate-600">
            Enter your reset token and choose a new password.
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <Input
              label="Reset Token"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
            <Input
              label="New Password"
              type="password"
              required
              placeholder="Min 8 chars, upper, lower & number"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Resetting..." : "Reset Password"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            <Link to="/login" className="font-semibold text-teal-700 hover:underline">
              Back to Sign In
            </Link>
          </p>
        </Card>
      </PageContainer>
    </>
  );
}
