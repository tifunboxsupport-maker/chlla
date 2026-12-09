import { NavLink, useLocation } from "react-router-dom";
import { Compass, Home, Navigation, User } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const HIDE_ON_ROUTES = new Set([
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
]);

export default function MobileBottomNav() {
  const { isAuthenticated } = useAuth();
  const { pathname } = useLocation();

  if (
    HIDE_ON_ROUTES.has(pathname) ||
    pathname.startsWith("/tours/") ||
    pathname.startsWith("/vehicles/")
  ) {
    return null;
  }

  const navClass = ({ isActive }) =>
    `flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-2 text-[11px] font-semibold transition-all focus:outline-none ${
      isActive
        ? "bg-[#EEF3FF] text-[#0B2559]"
        : "text-slate-600 hover:text-slate-900"
    }`;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] md:hidden">
      <nav
        aria-label="Mobile app navigation"
        className="pointer-events-auto mx-auto flex max-w-md items-center gap-1 rounded-full border border-slate-200/80 bg-white/95 p-1.5 shadow-xl shadow-slate-300/60 backdrop-blur-md"
      >
        <NavLink to="/" end className={navClass}>
          <Home className="h-5 w-5 stroke-[1.8]" />
          <span>Home</span>
        </NavLink>
        <NavLink to="/vehicles" className={navClass}>
          <Navigation className="h-5 w-5 stroke-[1.8]" />
          <span>Vehicles</span>
        </NavLink>
        <NavLink to="/tours" className={navClass}>
          <Compass className="h-5 w-5 stroke-[1.8]" />
          <span>Tours</span>
        </NavLink>
        <NavLink
          to={isAuthenticated ? "/account" : "/login"}
          className={navClass}
        >
          <User className="h-5 w-5 stroke-[1.8]" />
          <span>Profile</span>
        </NavLink>
      </nav>
    </div>
  );
}
