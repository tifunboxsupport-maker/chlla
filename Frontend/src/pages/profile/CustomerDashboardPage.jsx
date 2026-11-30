import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  CalendarCheck,
  Check,
  ChevronRight,
  CreditCard,
  Headphones,
  Heart,
  LogOut,
  MapPin,
  RotateCcw,
  Settings,
  Star,
  User,
} from "lucide-react";
import Badge from "../../components/common/Badge";
import Card from "../../components/common/Card";
import Seo from "../../components/common/Seo";
import { LoadingState } from "../../components/common/StateViews";
import { useAuth } from "../../context/AuthContext";
import customerService from "../../services/customer.service";
import { formatCurrency, formatDateTime } from "../../utils/formatters";

export default function CustomerDashboardPage() {
  const { user, logout } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    customerService
      .getDashboard()
      .then((data) => {
        if (active) setDashboard(data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const stats = dashboard?.stats || {};
  const upcoming = dashboard?.upcomingBookings || [];
  const pendingPayments = dashboard?.pendingPayments || [];
  const recentTransactions = dashboard?.recentTransactions || [];
  const pendingRefunds = dashboard?.pendingRefunds || [];
  const notifications = dashboard?.recentNotifications || [];
  const tickets = dashboard?.recentTickets || [];

  const displayName = user?.fullName || dashboard?.user?.fullName || "Traveler";
  const displayContact = user?.phone || user?.email || "";
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "U";

  const mobileMenuItems = [
    {
      to: "/account/profile",
      title: "Profile Settings",
      subtitle: "Manage your personal info",
      icon: User,
      iconBg: "bg-orange-50 text-orange-600",
    },
    {
      to: "/account/payments",
      title: "Payments & Refunds",
      subtitle:
        stats.pendingPaymentsCount > 0
          ? `${stats.pendingPaymentsCount} pending • History & receipts`
          : "Balance, transactions & receipts",
      icon: CreditCard,
      iconBg: "bg-blue-50 text-blue-600",
    },
    {
      to: "/account/addresses",
      title: "Saved Addresses",
      subtitle: "Home, office & pickup points",
      icon: MapPin,
      iconBg: "bg-emerald-50 text-emerald-600",
    },
    {
      to: "/account/bookings",
      title: "My Bookings & Rides",
      subtitle: `${stats.upcomingCount ?? 0} upcoming • History & receipts`,
      icon: CalendarCheck,
      iconBg: "bg-indigo-50 text-indigo-600",
    },
    {
      to: "/account/notifications",
      title: "Notifications",
      subtitle: `${stats.unreadNotificationsCount ?? 0} unread • Alerts & updates`,
      icon: Bell,
      iconBg: "bg-purple-50 text-purple-600",
    },
    {
      to: "/account/wishlist",
      title: "Saved Items",
      subtitle: "Your shortlisted vehicles & tours",
      icon: Heart,
      iconBg: "bg-amber-50 text-amber-600",
    },
    {
      to: "/account/support",
      title: "Support",
      subtitle: `${stats.openTicketsCount ?? 0} open • Help center & ticketing`,
      icon: Headphones,
      iconBg: "bg-slate-100 text-slate-600",
    },
    {
      to: "/account/settings",
      title: "Account Security",
      subtitle: "Password & account settings",
      icon: Settings,
      iconBg: "bg-rose-50 text-rose-600",
    },
  ];

  return (
    <>
      <Seo title="Account Dashboard" canonicalPath="/account" />

      {/* Mobile App-Style My Account View */}
      <div className="space-y-5 md:hidden">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
            My Account
          </h1>
          <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Manage your profile &amp; settings
          </p>
        </div>

        {/* User Profile Card */}
        <div className="flex items-center justify-between gap-3 rounded-3xl border border-slate-100 bg-white p-4 shadow-md shadow-slate-200/60">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="relative shrink-0">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-slate-800 to-slate-600 font-display text-lg font-bold text-white shadow-xs">
                {initials}
              </div>
              <span className="absolute bottom-0 right-0 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-emerald-500 text-white">
                <Check className="h-3 w-3 stroke-[3]" />
              </span>
            </div>
            <div className="min-w-0">
              <p className="truncate text-base font-extrabold text-slate-900">
                {displayName}
              </p>
              <p className="truncate text-xs font-medium text-slate-500">
                {displayContact}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-end gap-1">
            <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              {stats.upcomingCount ?? 0} Trips
            </span>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-600">
              {user?.accountStatus || "ACTIVE"}
            </span>
          </div>
        </div>

        {/* System Menu List */}
        <div>
          <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            System Menu
          </p>
          <div className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-md shadow-slate-200/60">
            {mobileMenuItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex items-center justify-between gap-3 px-4 py-3.5 transition active:bg-slate-50"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${item.iconBg}`}
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900">
                        {item.title}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                </Link>
              );
            })}

            <button
              type="button"
              onClick={logout}
              className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition active:bg-rose-50/40"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600">
                  <LogOut className="h-4.5 w-4.5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-rose-700">Sign Out</p>
                  <p className="text-xs text-slate-500">
                    Log out of your account
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
            </button>
          </div>
        </div>
      </div>

      {/* Desktop Account Dashboard */}
      <div className="hidden space-y-6 md:block">
        <Card className="p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Welcome, {user?.fullName || dashboard?.user?.fullName || "Traveler"}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Track your upcoming trips, pending payments, refunds, notifications, and support requests.
            </p>
          </div>
          <Link
            to="/account/profile"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <User className="h-4 w-4 text-teal-600" />
            {user?.email}
          </Link>
        </Card>

        {loading ? (
          <LoadingState label="Loading your dashboard..." />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="p-4">
                <CalendarCheck className="h-5 w-5 text-teal-600" />
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {stats.upcomingCount ?? 0}
                </p>
                <p className="text-xs text-slate-500">Upcoming Bookings</p>
                <Link to="/account/bookings" className="mt-2 inline-block text-xs font-semibold text-teal-700 hover:underline">
                  View all →
                </Link>
              </Card>

              <Card className="p-4">
                <CreditCard className="h-5 w-5 text-amber-600" />
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {stats.pendingPaymentsCount ?? 0}
                </p>
                <p className="text-xs text-slate-500">Pending Payments</p>
                <Link to="/account/payments" className="mt-2 inline-block text-xs font-semibold text-teal-700 hover:underline">
                  Payment history →
                </Link>
              </Card>

              <Card className="p-4">
                <RotateCcw className="h-5 w-5 text-rose-600" />
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {stats.pendingRefundsCount ?? 0}
                </p>
                <p className="text-xs text-slate-500">Active Refund Requests</p>
                <Link to="/account/payments" className="mt-2 inline-block text-xs font-semibold text-teal-700 hover:underline">
                  Track refunds →
                </Link>
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <Bell className="h-5 w-5 text-teal-600" />
                  <Headphones className="h-5 w-5 text-slate-400" />
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {stats.unreadNotificationsCount ?? 0} / {stats.openTicketsCount ?? 0}
                </p>
                <p className="text-xs text-slate-500">Unread Alerts / Open Tickets</p>
                <Link to="/account/notifications" className="mt-2 inline-block text-xs font-semibold text-teal-700 hover:underline">
                  Open inbox →
                </Link>
              </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-slate-900">Upcoming Bookings</h2>
                  <Link to="/account/bookings" className="text-xs font-semibold text-teal-700 hover:underline">
                    See all
                  </Link>
                </div>
                {upcoming.length === 0 ? (
                  <p className="text-xs text-slate-500">No upcoming bookings scheduled.</p>
                ) : (
                  <div className="space-y-2">
                    {upcoming.map((b) => (
                      <Link
                        key={b._id}
                        to={`/account/bookings/${b._id}`}
                        className="flex items-center justify-between rounded-xl border border-slate-100 p-3 hover:bg-slate-50"
                      >
                        <div>
                          <p className="font-mono text-xs font-bold text-teal-700">
                            {b.bookingReference}
                          </p>
                          <p className="text-sm font-semibold text-slate-900">
                            {b.vehicleSnapshot?.vehicleName || b.bookingType}
                          </p>
                          <p className="text-xs text-slate-500">
                            {formatDateTime(b.startAt || b.schedule?.pickupDate || b.createdAt)}
                          </p>
                        </div>
                        <Badge tone="teal">{b.bookingStatus}</Badge>
                      </Link>
                    ))}
                  </div>
                )}
              </Card>

              <Card className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-slate-900">Recent Transactions</h2>
                  <Link to="/account/payments" className="text-xs font-semibold text-teal-700 hover:underline">
                    View all
                  </Link>
                </div>
                {recentTransactions.length === 0 ? (
                  <p className="text-xs text-slate-500">No payment transactions recorded yet.</p>
                ) : (
                  <div className="space-y-2">
                    {recentTransactions.map((tx) => (
                      <div
                        key={tx._id}
                        className="flex items-center justify-between rounded-xl border border-slate-100 p-3 text-sm"
                      >
                        <div>
                          <p className="font-semibold text-slate-900">
                            {formatCurrency(tx.amount || 0, tx.currency || "INR")}
                          </p>
                          <p className="text-xs text-slate-500">
                            {tx.bookingId?.bookingReference || tx.transactionRef}
                          </p>
                        </div>
                        <Badge tone={tx.status === "CAPTURED" ? "emerald" : "amber"}>
                          {tx.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-slate-900">Recent Notifications</h2>
                  <Link to="/account/notifications" className="text-xs font-semibold text-teal-700 hover:underline">
                    Inbox
                  </Link>
                </div>
                {notifications.length === 0 ? (
                  <p className="text-xs text-slate-500">No recent notifications.</p>
                ) : (
                  <div className="space-y-2">
                    {notifications.map((n) => (
                      <div key={n._id} className="rounded-xl border border-slate-100 p-3 text-xs">
                        <p className="font-semibold text-slate-900">{n.title}</p>
                        <p className="mt-0.5 text-slate-600">{n.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-slate-900">Support &amp; Refunds</h2>
                  <Link to="/account/support" className="text-xs font-semibold text-teal-700 hover:underline">
                    Support center
                  </Link>
                </div>
                {tickets.length === 0 && pendingRefunds.length === 0 && pendingPayments.length === 0 ? (
                  <p className="text-xs text-slate-500">No open support tickets or pending refunds.</p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {pendingRefunds.map((r) => (
                      <div key={r._id} className="flex items-center justify-between rounded-xl border border-amber-100 bg-amber-50/40 p-2.5">
                        <span>Refund {r.refundRef} ({formatCurrency(r.amount || 0)})</span>
                        <Badge tone="amber">{r.refundStatus}</Badge>
                      </div>
                    ))}
                    {tickets.map((t) => (
                      <div key={t._id} className="flex items-center justify-between rounded-xl border border-slate-100 p-2.5">
                        <span className="truncate font-medium text-slate-800">{t.subject}</span>
                        <Badge tone="teal">{t.status}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </>
        )}
      </div>
    </>
  );
}
