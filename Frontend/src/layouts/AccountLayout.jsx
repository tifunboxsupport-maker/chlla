import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  Bell,
  CalendarCheck,
  CreditCard,
  Headphones,
  Heart,
  LayoutDashboard,
  MapPin,
  Settings,
  Star,
  User,
} from "lucide-react";
import PageContainer from "../components/layout/PageContainer";

const ACCOUNT_NAV = [
  { to: "/account", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/account/bookings", label: "My Bookings", icon: CalendarCheck },
  { to: "/account/payments", label: "Payments & Refunds", icon: CreditCard },
  { to: "/account/notifications", label: "Notifications", icon: Bell },
  { to: "/account/support", label: "Support Tickets", icon: Headphones },
  { to: "/account/reviews", label: "My Reviews", icon: Star },
  { to: "/account/wishlist", label: "Saved Items", icon: Heart },
  { to: "/account/profile", label: "My Profile", icon: User },
  { to: "/account/addresses", label: "Saved Addresses", icon: MapPin },
  { to: "/account/settings", label: "Account Security", icon: Settings },
];

export default function AccountLayout() {
  const { pathname } = useLocation();
  const isAccountRoot = pathname === "/account" || pathname === "/account/";

  return (
    <PageContainer className="py-5 sm:py-8">
      <div className="grid gap-6 lg:grid-cols-12">
        <aside className={`min-w-0 lg:col-span-3 ${isAccountRoot ? "hidden lg:block" : ""}`}>
          <nav className="flex flex-row gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex-col">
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
