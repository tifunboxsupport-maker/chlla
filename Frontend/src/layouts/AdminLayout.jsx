import { Suspense, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { LoadingState } from "../components/common/StateViews";
import {
  Activity,
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  CalendarCheck,
  Car,
  Compass,
  CreditCard,
  Globe,
  Headphones,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  Star,
  Tag,
  UserPlus,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { hasPermission } from "../routes/AdminRoute";

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
      {
        to: "/admin/analytics",
        label: "Analytics & Reports",
        icon: BarChart3,
        permission: "reports.read",
      },
    ],
  },
  {
    label: "Operations",
    items: [
      {
        to: "/admin/bookings",
        label: "Bookings",
        icon: CalendarCheck,
        permission: "bookings.read",
      },
      {
        to: "/admin/fleet",
        label: "Fleet, Vehicles & Drivers",
        icon: Car,
        permission: "vehicles.read",
      },
      {
        to: "/admin/hotels",
        label: "Hotels & Inventory",
        icon: Building2,
        permission: "hotels.read",
      },
      {
        to: "/admin/tours",
        label: "Tours & Enquiries",
        icon: Compass,
        permission: "tours.read",
      },
      {
        to: "/admin/support",
        label: "Support Tickets",
        icon: Headphones,
        permission: "support.read",
      },
    ],
  },
  {
    label: "Customers & Partners",
    items: [
      {
        to: "/admin/leads",
        label: "CRM & Leads",
        icon: UserPlus,
        permission: "bookings.read",
      },
      {
        to: "/admin/customers",
        label: "Customers",
        icon: Users,
        permission: "customers.read",
      },
      {
        to: "/admin/b2b",
        label: "B2B & Corporate",
        icon: Briefcase,
        permission: "b2b.read",
      },
    ],
  },
  {
    label: "Finance & Marketing",
    items: [
      {
        to: "/admin/finance",
        label: "Payments & Refunds",
        icon: CreditCard,
        permission: "payments.read",
      },
      {
        to: "/admin/payouts",
        label: "Payout Requests",
        icon: Wallet,
        permission: "b2b.read",
      },
      {
        to: "/admin/cms",
        label: "Marketing & CMS",
        icon: Globe,
        permission: "settings.manage",
      },
      {
        to: "/admin/notifications",
        label: "Communication & FCM",
        icon: Bell,
        permission: "notifications.read",
      },
      {
        to: "/admin/promotions",
        label: "Coupons & Campaigns",
        icon: Tag,
        permission: "marketing.manage",
      },
      {
        to: "/admin/reviews",
        label: "Reviews & Moderation",
        icon: Star,
        permission: "reviews.read",
      },
    ],
  },
  {
    label: "Administration",
    items: [
      {
        to: "/admin/staff",
        label: "Staff, Roles & RBAC",
        icon: Shield,
        permission: "users.read",
      },
      {
        to: "/admin/logs",
        label: "Activity Logs",
        icon: Activity,
        permission: "audit.read",
      },
    ],
  },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/admin/login");
  };

  const renderNav = () => (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {NAV_GROUPS.map((group) => {
        const visibleItems = group.items.filter(
          (item) => !item.permission || hasPermission(user, item.permission)
        );
        if (visibleItems.length === 0) return null;

        return (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {group.label}
            </p>
            <div className="space-y-1">
              {visibleItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${isActive
                        ? "bg-teal-600 text-white"
                        : "text-slate-300 hover:bg-slate-800 hover:text-white"
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 lg:h-screen lg:overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-slate-900 text-white lg:flex lg:h-full">
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
          <Link to="/admin" className="flex items-center gap-2.5 font-display text-base font-bold">
            <img
              src="/images/logo.jpg"
              alt="Challa Brothers"
              className="h-8 w-8 rounded-lg object-cover"
            />
            <span>
              Challa Brothers <span className="text-teal-400">Admin</span>
            </span>
          </Link>
        </div>
        {renderNav()}
        <div className="border-t border-slate-800 p-4 text-xs text-slate-400">
          <p className="font-semibold text-white">{user?.fullName}</p>
          <p className="truncate">{user?.roles?.join(", ") || "Admin"}</p>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 inline-flex items-center gap-1.5 text-rose-400 hover:text-rose-300"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col bg-slate-900 text-white">
            <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
              <span className="flex items-center gap-2.5 font-display text-base font-bold">
                <img
                  src="/images/logo.jpg"
                  alt="Challa Brothers"
                  className="h-8 w-8 rounded-lg object-cover"
                />
                <span>
                  Challa Brothers <span className="text-teal-400">Admin</span>
                </span>
              </span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close sidebar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNav()}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:h-full lg:overflow-y-auto">
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-slate-700">
              Centralized Operations Portal
            </span>
          </div>
          <Link
            to="/"
            className="text-xs font-semibold text-teal-700 hover:underline"
          >
            View Customer Site →
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Suspense fallback={<LoadingState />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
