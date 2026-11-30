import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ErrorState, LoadingState } from "../components/common/StateViews";
import { useAuth } from "../context/AuthContext";

export default function B2BRoute({ children }) {
  const { user, isAuthenticated, loading, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleSwitchToB2B = async () => {
    await logout();
    navigate("/b2b/login", { replace: true });
  };

  if (loading) {
    return <LoadingState message="Verifying B2B agent session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/b2b/login" state={{ from: location }} replace />;
  }

  if (user?.userType !== "B2B") {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <ErrorState
          title="B2B Partner Access Required"
          message={`You are currently signed in as a ${user?.userType || "non-B2B"} account (${user?.email || ""}). Sign in with an approved B2B Travel Agent account to access /b2b.`}
        />
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleSwitchToB2B}
            className="rounded-xl bg-[#0B2559] px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-[#081B42]"
          >
            Sign Out &amp; Go to B2B Login
          </button>
          <Link
            to={user?.userType === "ADMIN" ? "/admin" : "/"}
            className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            {user?.userType === "ADMIN" ? "Back to Admin Portal" : "Back to Home"}
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
