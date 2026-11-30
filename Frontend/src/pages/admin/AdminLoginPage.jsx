import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Input from "../../components/common/Input";
import Seo from "../../components/common/Seo";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { extractApiError } from "../../utils/formatters";

export default function AdminLoginPage() {
  const { login, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const loggedInUser = await login({ identifier, password });
      if (loggedInUser.userType !== "ADMIN") {
        await logout();
        setError("Access denied. Only administrator accounts can sign in here.");
        setSubmitting(false);
        return;
      }
      toast.success("Signed in to Admin Portal");
      navigate("/admin", { replace: true });
    } catch (err) {
      setError(extractApiError(err, "Invalid admin credentials"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-900 p-4">
      <Seo title="Admin Sign In" canonicalPath="/admin/login" />
      <Card className="w-full max-w-md p-6 sm:p-8">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
          Challa Brothers Operations
        </span>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">
          Admin Portal Sign In
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Centralized management for bookings, fleet, hotels, tours, B2B, and
          finance.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Input
            label="Admin Email or Phone"
            required
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
          />
          <Input
            label="Password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? "Signing In..." : "Sign In to Admin Portal"}
          </Button>
        </form>

        <div className="mt-6 text-center text-xs text-slate-500">
          <Link to="/" className="font-semibold text-teal-700 hover:underline">
            ← Return to Customer Website
          </Link>
        </div>
      </Card>
    </div>
  );
}
