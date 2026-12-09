import { Navigate, useLocation } from "react-router-dom";
import { LoadingState } from "../components/common/StateViews";
import { useAuth } from "../context/AuthContext";

export default function B2BRoute({ children }) {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingState message="Verifying B2B agent session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/b2b/login" state={{ from: location }} replace />;
  }

  // Strictly prevent non-B2B users (customers / admins) from accessing any /b2b route
  if (user?.userType !== "B2B") {
    return (
      <Navigate
        to={user?.userType === "ADMIN" ? "/admin" : "/"}
        replace
      />
    );
  }

  return children;
}
