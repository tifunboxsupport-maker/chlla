import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  CalendarCheck,
  ChevronLeft,
  CreditCard,
  Headphones,
  LayoutDashboard,
  Settings,
  User,
} from "lucide-react";
import PageContainer from "../components/layout/PageContainer";

const ACCOUNT_NAV = [
  { to: "/account", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/account/bookings", label: "My Bookings", icon: CalendarCheck },
  { to: "/account/payments", label: "Payments & Refunds", icon: CreditCard },
  { to: "/account/notifications", label: "Notifications", icon: Bell },
  { to: "/account/support", label: "Support", icon: Headphones },
  { to: "/account/profile", label: "My Profile", icon: User },
  { to: "/account/settings", label: "Account Security", icon: Settings },
];

export default function AccountLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isAccountRoot = pathname === "/account" || pathname === "/account/";
  const currentNav = ACCOUNT_NAV.find(
    (item) => !item.end && pathname.startsWith(item.to)
  );

  return (
    <PageContainer className="pb-24 pt-3 sm:py-8 lg:pb-8">
      {/* Native-app Back Header on mobile subpages (no website horizontal nav bar) */}
      {!isAccountRoot && (
        <div className="mb-3 flex items-center gap-2.5 lg:hidden">
          <button
            type="button"
            onClick={() => navigate("/account")}
            aria-label="Back to Profile"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-800 shadow-xs active:scale-95"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <span className="text-sm font-bold text-slate-900">
            {currentNav?.label || "Account"}
          </span>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-12 lg:gap-6">
        <aside className="hidden min-w-0 lg:col-span-3 lg:block">
          <nav className="flex flex-col gap-1 rounded-2xl border border-slate-200 bg-white p-2">
            {ACCOUNT_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-teal-50 text-teal-700"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
        </aside>
        <div className="min-w-0 lg:col-span-9">
          <Outlet />
        </div>
      </div>
    </PageContainer>
  );
}
