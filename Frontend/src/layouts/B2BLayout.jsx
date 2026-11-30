import { Suspense } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { LoadingState } from "../components/common/StateViews";
import {
  BarChart3,
  Briefcase,
  CalendarCheck,
  Car,
  CreditCard,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const navItems = [
  { to: "/b2b", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/b2b/customers", label: "Customers", icon: Users },
  { to: "/b2b/catalogue", label: "New Booking", icon: Car },
  { to: "/b2b/bookings", label: "All Bookings", icon: CalendarCheck },
  { to: "/b2b/payments", label: "Payments", icon: CreditCard },
  { to: "/b2b/earnings", label: "Earnings", icon: Wallet },
  { to: "/b2b/reports", label: "Reports", icon: BarChart3 },
  { to: "/b2b/profile", label: "Profile", icon: UserCheck },
];

export default function B2BLayout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.success("Signed out of B2B Portal");
    navigate("/b2b/login", { replace: true });
  };

  const renderNav = (onNavigate) => (
    <nav className="space-y-1 px-3 py-4">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                isActive
                  ? "bg-amber-400 text-slate-950 shadow-sm"
                  : "text-sky-100 hover:bg-white/10 hover:text-white"
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-slate-50 md:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between bg-[#0B2559] text-white md:flex">
        <div>
          <div className="border-b border-white/10 px-5 py-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400 text-slate-950">
                <Briefcase className="h-5 w-5" />
              </div>
              <div>
                <p className="font-display text-sm font-black tracking-tight text-white">
                  Challa Brothers
                </p>
                <p className="text-[11px] font-semibold text-amber-300">
                  B2B Travel Agent Desk
                </p>
              </div>
            </div>
          </div>
          {renderNav()}
        </div>

        <div className="border-t border-white/10 p-4 space-y-2">
          <div className="rounded-xl bg-white/5 px-3 py-2.5">
            <p className="truncate text-xs font-bold text-white">{user?.fullName || "B2B Partner"}</p>
            <p className="truncate text-[11px] text-sky-200">{user?.email}</p>
          </div>
          <NavLink
            to="/"
            className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-sky-200 hover:bg-white/10 hover:text-white"
          >
            <span>Public Website</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </NavLink>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/20 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <main className="flex-1 p-4 pb-24 sm:p-6 md:pb-8 lg:p-8">
          <Suspense fallback={<LoadingState />}>
            <Outlet />
          </Suspense>
        </main>

        {/* Mobile Floating Pill Bottom Navbar (App-style) */}
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(env(safe-area-inset-bottom)+12px)] md:hidden">
          <nav
            aria-label="B2B mobile navigation"
            className="pointer-events-auto mx-auto flex max-w-md items-center gap-1 rounded-full border border-slate-200/80 bg-white/95 p-1.5 shadow-xl shadow-slate-300/60 backdrop-blur-md"
          >
            {[
              { to: "/b2b", label: "Home", icon: LayoutDashboard, end: true },
              { to: "/b2b/catalogue", label: "Book", icon: Car },
              { to: "/b2b/bookings", label: "Bookings", icon: CalendarCheck },
              { to: "/b2b/customers", label: "Customers", icon: Users },
              { to: "/b2b/earnings", label: "Earnings", icon: Wallet },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-2 text-[10px] font-semibold transition-all focus:outline-none ${
                      isActive
                        ? "bg-[#EEF3FF] text-[#0B2559]"
                        : "text-slate-600 hover:text-slate-900"
                    }`
                  }
                >
                  <Icon className="h-4 w-4 stroke-[1.9]" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>
      </div>
    </div>
  );
}
