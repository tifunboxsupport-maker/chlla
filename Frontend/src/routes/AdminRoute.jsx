import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ErrorState, LoadingState } from "../components/common/StateViews";
import { useAuth } from "../context/AuthContext";

export const hasPermission = (user, permission) => {
  if (!user) return false;
  if (
    user.roles?.includes("SUPER_ADMIN") ||
    user.roles?.includes("ADMIN") ||
    (user.userType === "ADMIN" && (!user.roles || user.roles.length === 0))
  ) {
    return true;
  }
  if (!permission) return true;
  return Boolean(user.permissions?.includes(permission));
};

export default function AdminRoute({ children, permission }) {
  const { user, isAuthenticated, loading, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleSwitchToAdmin = async () => {
    await logout();
    navigate("/admin/login", { replace: true });
  };

  if (loading) {
    return <LoadingState message="Verifying admin session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  if (user?.userType !== "ADMIN") {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <ErrorState
          title="Admin Access Required"
          message={`You are currently signed in as a ${user?.userType || "non-admin"} account (${user?.email || ""}). Sign in with an administrator account to access /admin.`}
        />
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleSwitchToAdmin}
            className="rounded-xl bg-[#0B2559] px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-[#081B42]"
          >
            Sign Out &amp; Go to Admin Login
          </button>
          <Link
            to={user?.userType === "B2B" ? "/b2b" : "/"}
            className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            {user?.userType === "B2B" ? "Back to B2B Portal" : "Back to Home"}
          </Link>
        </div>
      </div>
    );
  }

  if (permission && !hasPermission(user, permission)) {
    return (
      <div className="mx-auto max-w-xl py-16">
        <ErrorState
          title="Permission Denied"
          message={`Your role does not have the required permission (${permission}).`}
        />
      </div>
    );
  }

  return children;
}
