import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarCheck,
  CalendarClock,
  Car,
  Compass,
  CreditCard,
  Plus,
  ShieldAlert,
  Users,
} from "lucide-react";
import Badge from "../../components/common/Badge";
import Card from "../../components/common/Card";
import Seo from "../../components/common/Seo";
import { ErrorState, LoadingState } from "../../components/common/StateViews";
import { adminService } from "../../services/admin.service";
import {
  extractApiError,
  formatCurrency,
  formatDateTime,
} from "../../utils/formatters";

export default function AdminDashboardPage() {
  const [overview, setOverview] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [ov, act] = await Promise.all([
          adminService.getDashboardOverview(),
          adminService.getRecentActivity(10),
        ]);
        if (!active) return;
        setOverview(ov);
        setActivities(act || []);
      } catch (err) {
        if (active) setError(extractApiError(err, "Unable to load dashboard"));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingState message="Loading live platform metrics..." />;
  if (error || !overview) return <ErrorState message={error || "Unavailable"} />;

  const kpis = [
    {
      label: "Total Bookings",
      value: overview.bookings?.total ?? 0,
      sub: `${overview.bookings?.today ?? 0} today`,
      icon: CalendarCheck,
    },
    {
      label: "Total Customers",
      value: overview.byUserType?.CUSTOMER ?? 0,
      sub: `${overview.totalUsers ?? 0} total users`,
      icon: Users,
    },
    {
      label: "Active Vehicles",
      value: overview.inventory?.activeVehicles ?? 0,
      sub: "Verified & active",
      icon: Car,
    },
    {
      label: "Published Tours",
      value: overview.inventory?.publishedTours ?? 0,
      sub: "Approved & live",
      icon: Compass,
    },
    {
      label: "Collected Payments",
      value: formatCurrency(overview.payments?.totalCollected ?? 0),
      sub: `Net: ${formatCurrency(overview.payments?.netRevenue ?? 0)}`,
      icon: CreditCard,
    },
  ];

  return (
    <div className="space-y-6">
      <Seo title="Admin Dashboard" canonicalPath="/admin" />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Platform Operations Overview
          </h1>
          <p className="text-sm text-slate-600">
            Live database metrics across bookings, fleet, tours, CRM leads, and
            payments.
          </p>
        </div>

        {/* Start Now Quick Actions (matching GTX CRM) */}
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/leads?new=B2C"
            className="inline-flex items-center gap-1 rounded-xl bg-[#0D5C53] px-3 py-2 text-xs font-bold text-white hover:bg-[#094740]"
          >
            <Plus className="h-3.5 w-3.5" /> B2C Lead
          </Link>
          <Link
            to="/admin/leads?new=B2B"
            className="inline-flex items-center gap-1 rounded-xl bg-[#0B2559] px-3 py-2 text-xs font-bold text-white hover:bg-[#081B42]"
          >
            <Plus className="h-3.5 w-3.5" /> B2B Lead
          </Link>
          <Link
            to="/admin/leads?new=CORPORATE"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" /> Corporate
          </Link>
          <Link
            to="/admin/leads"
            className="inline-flex items-center gap-1 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-bold text-teal-800 hover:bg-teal-100"
          >
            CRM ({overview.crm?.newLeads ?? 0} New)
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <Card key={k.label} className="p-4">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-semibold uppercase">
                  {k.label}
                </span>
                <Icon className="h-4 w-4 text-teal-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">{k.value}</p>
              <p className="mt-0.5 text-xs text-slate-500">{k.sub}</p>
            </Card>
          );
        })}
      </div>

      {/* Pending Approvals & Booking Status Breakdown */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <ShieldAlert className="h-4 w-4 text-amber-600" />
            Pending Action Queues
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-2">
            <Link
              to="/admin/b2b"
              className="rounded-xl border border-slate-200 p-3 hover:border-teal-300"
            >
              <p className="text-xl font-bold text-slate-900">
                {overview.approvals?.pendingB2B ?? 0}
              </p>
              <p className="text-xs text-slate-600">Pending B2B</p>
            </Link>
            <Link
              to="/admin/payouts"
              className="rounded-xl border border-slate-200 p-3 hover:border-teal-300"
            >
              <p className="text-xl font-bold text-slate-900">
                {overview.approvals?.pendingPayouts ?? 0}
              </p>
              <p className="text-xs text-slate-600">Pending Payouts</p>
            </Link>
            <Link
              to="/admin/finance"
              className="rounded-xl border border-slate-200 p-3 hover:border-teal-300"
            >
              <p className="text-xl font-bold text-slate-900">
                {overview.approvals?.pendingRefunds ?? 0}
              </p>
              <p className="text-xs text-slate-600">Pending Refunds</p>
            </Link>
            <Link
              to="/admin/tours"
              className="rounded-xl border border-slate-200 p-3 hover:border-teal-300"
            >
              <p className="text-xl font-bold text-slate-900">
                {overview.approvals?.openEnquiries ?? 0}
              </p>
              <p className="text-xs text-slate-600">Open Enquiries</p>
            </Link>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-base font-bold text-slate-900">
            Booking Status Summary
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div className="rounded-xl bg-amber-50 p-3">
              <p className="text-xl font-bold text-amber-900">
                {overview.bookings?.pending ?? 0}
              </p>
              <p className="text-xs text-amber-700">Pending</p>
            </div>
            <div className="rounded-xl bg-emerald-50 p-3">
              <p className="text-xl font-bold text-emerald-900">
                {overview.bookings?.confirmed ?? 0}
              </p>
              <p className="text-xs text-emerald-700">Confirmed</p>
            </div>
            <div className="rounded-xl bg-teal-50 p-3">
              <p className="text-xl font-bold text-teal-900">
                {overview.bookings?.completed ?? 0}
              </p>
              <p className="text-xs text-teal-700">Completed</p>
            </div>
            <div className="rounded-xl bg-rose-50 p-3">
              <p className="text-xl font-bold text-rose-900">
                {overview.bookings?.cancelled ?? 0}
              </p>
              <p className="text-xs text-rose-700">Cancelled</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Need Attention: Today's Pickups (4-hr Assignment) & Due Follow-Ups */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Car className="h-4 w-4 text-[#0D5C53]" />
              Need Attention: Upcoming Pickups (48h)
            </h2>
            <Link
              to="/admin/bookings"
              className="text-xs font-semibold text-teal-700 hover:underline"
            >
              Assign Drivers →
            </Link>
          </div>
          {!overview.crm?.todaysPickups?.length ? (
            <p className="mt-4 text-sm text-slate-500">
              No pickups scheduled in the next 48 hours.
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {overview.crm.todaysPickups.map((p) => (
                <div
                  key={p._id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-mono font-bold text-slate-900">
                      {p.bookingReference}
                    </span>
                    <span className="ml-2 text-slate-600">
                      {p.contactDetails?.fullName || ""} •{" "}
                      {p.pickupLocation?.city || ""}
                    </span>
                    <p className="text-[11px] text-slate-400">
                      Pickup: {formatDateTime(p.startAt)}
                    </p>
                  </div>
                  <Badge tone={p.driverId ? "emerald" : "amber"}>
                    {p.driverId ? "Driver Assigned" : "Needs 4h Assignment"}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <CalendarClock className="h-4 w-4 text-amber-600" />
              Follow-Up Tasks Due
            </h2>
            <Link
              to="/admin/leads?tab=followups"
              className="text-xs font-semibold text-teal-700 hover:underline"
            >
              Open CRM →
            </Link>
          </div>
          {!overview.crm?.dueFollowUps?.length ? (
            <p className="mt-4 text-sm text-slate-500">
              No pending CRM follow-ups due today.
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {overview.crm.dueFollowUps.map((f) => (
                <div
                  key={f._id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-bold text-slate-900">
                      {f.fullName}
                    </span>
                    <span className="ml-2 text-slate-500">{f.phone}</span>
                    <p className="text-[11px] text-amber-700">
                      Due: {formatDateTime(f.followUpDate)}
                    </p>
                  </div>
                  <Badge tone="amber">{f.stage}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Recent Bookings & Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Recent Bookings
            </h2>
            <Link
              to="/admin/bookings"
              className="text-xs font-semibold text-teal-700 hover:underline"
            >
              View all →
            </Link>
          </div>
          {overview.bookings?.recent?.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No bookings recorded yet.</p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {overview.bookings.recent.map((b) => (
                <div
                  key={b._id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-mono font-bold text-slate-900">
                      {b.bookingReference}
                    </span>
                    <span className="ml-2 text-slate-500">{b.bookingType}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">
                      {formatCurrency(b.totalEstimatedPayable, b.currency)}
                    </span>
                    <Badge tone="slate">{b.bookingStatus}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Recent Admin Activity
            </h2>
            <Link
              to="/admin/logs"
              className="text-xs font-semibold text-teal-700 hover:underline"
            >
              Audit logs →
            </Link>
          </div>
          {activities.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No activity recorded yet.</p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {activities.map((a) => (
                <div
                  key={a._id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-semibold text-slate-900">
                      {a.action}
                    </span>
                    <p className="text-slate-500">
                      {a.entityType} • {a.actorUserId?.fullName || "System"}
                    </p>
                  </div>
                  <span className="text-slate-400">
                    {formatDateTime(a.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
