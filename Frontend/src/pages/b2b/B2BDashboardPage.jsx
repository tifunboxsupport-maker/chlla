import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  Briefcase,
  CalendarCheck,
  Car,
  Compass,
  MapPin,
  Search,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import Seo from "../../components/common/Seo";
import { ErrorState, LoadingState } from "../../components/common/StateViews";
import { useAuth } from "../../context/AuthContext";
import { b2bService } from "../../services/b2b.service";
import { extractApiError, formatCurrency, formatDateTime } from "../../utils/formatters";

const CATEGORY_CHIPS = [
  { key: "ALL", label: "All", icon: Sparkles },
  { key: "TOURS", label: "Tours", icon: Compass },
  { key: "SEDAN", label: "Cars", icon: Car },
  { key: "SUV", label: "SUVs", icon: Car },
  { key: "TEMPO", label: "Tempo", icon: Users },
];

const DATE_PRESETS = [
  { key: "ALL", label: "All Time" },
  { key: "TODAY", label: "Today" },
  { key: "LAST_7_DAYS", label: "7 Days" },
  { key: "LAST_30_DAYS", label: "30 Days" },
  { key: "THIS_MONTH", label: "This Month" },
];

export default function B2BDashboardPage() {
  const { user } = useAuth();
  const [preset, setPreset] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeChip, setActiveChip] = useState("ALL");
  const [data, setData] = useState(null);
  const [catalogue, setCatalogue] = useState({ vehicles: [], tours: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [dashRes, catRes] = await Promise.all([
        b2bService.getDashboard({ preset }),
        b2bService.getPricingCatalogue(),
      ]);
      setData(dashRes);
      setCatalogue({
        vehicles: catRes?.vehicles || [],
        tours: catRes?.tours || [],
      });
    } catch (err) {
      setError(extractApiError(err, "Unable to load B2B home"));
    } finally {
      setLoading(false);
    }
  }, [preset]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const filteredTours = useMemo(() => {
    if (!["ALL", "TOURS"].includes(activeChip)) return [];
    const q = searchQuery.trim().toLowerCase();
    return (catalogue.tours || []).filter((t) => {
      if (!q) return true;
      return (
        (t.name || t.title || "").toLowerCase().includes(q) ||
        (t.startingLocation || "").toLowerCase().includes(q) ||
        (t.endingLocation || "").toLowerCase().includes(q)
      );
    });
  }, [catalogue.tours, activeChip, searchQuery]);

  const filteredVehicles = useMemo(() => {
    if (activeChip === "TOURS") return [];
    const q = searchQuery.trim().toLowerCase();
    return (catalogue.vehicles || []).filter((v) => {
      const matchesChip =
        activeChip === "ALL" ||
        (v.vehicleType || "").toUpperCase().includes(activeChip) ||
        (v.categoryId?.name || "").toUpperCase().includes(activeChip);
      if (!matchesChip) return false;
      if (!q) return true;
      return (
        (v.vehicleName || "").toLowerCase().includes(q) ||
        (v.brand || "").toLowerCase().includes(q) ||
        (v.city || "").toLowerCase().includes(q)
      );
    });
  }, [catalogue.vehicles, activeChip, searchQuery]);

  if (loading) return <LoadingState message="Loading B2B partner workspace..." />;
  if (error) return <ErrorState title="Dashboard Unavailable" message={error} />;

  const {
    account = {},
    metrics = {},
    recentBookings = [],
    notifications = [],
  } = data || {};

  const walletBalance = account.walletBalance ?? 0;
  const walletTransactions = account.walletTransactions || [];
  const greetingName = account.contactPerson || user?.fullName || account.businessName || "Partner";

  return (
    <>
      <Seo title="B2B Agent Home" canonicalPath="/b2b" />

      <div className="space-y-6">
        {/* Top App-Style Pastel Gradient Header + Search + Chips */}
        <div className="-mx-4 -mt-4 rounded-b-[28px] bg-gradient-to-b from-[#E6F4F3] via-[#EFF8F7] to-slate-50 px-4 pb-5 pt-4 sm:mx-0 sm:mt-0 sm:rounded-3xl sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0B2559] text-sm font-black text-amber-400 shadow-sm">
                {greetingName.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h1 className="truncate font-display text-base font-extrabold text-slate-900 sm:text-lg">
                  Hi, {greetingName} 👋
                </h1>
                <p className="truncate text-xs text-slate-600">
                  {account.businessName || "B2B Partner"} • Pay full &amp; earn wallet commission
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Link
                to="/b2b/earnings"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0B2559] px-3 py-1.5 text-xs font-extrabold text-white shadow-xs"
              >
                <Wallet className="h-3.5 w-3.5 text-amber-400" />
                <span>{formatCurrency(walletBalance)}</span>
              </Link>
              <Link
                to="/b2b/bookings"
                aria-label="Notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-xs"
              >
                <Bell className="h-4 w-4" />
                {notifications.length > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500" />
                )}
              </Link>
            </div>
          </div>

          {/* Search Pill */}
          <div className="mt-4 flex items-center gap-2.5 rounded-full border border-slate-200/80 bg-white px-4 py-2.5 shadow-xs">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search city, vehicle, or tour package..."
              className="w-full bg-transparent text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none sm:text-sm"
            />
          </div>

          {/* Category Filter Chips */}
          <div className="mt-3.5 flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {CATEGORY_CHIPS.map((chip) => {
              const Icon = chip.icon;
              const isActive = activeChip === chip.key;
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => setActiveChip(chip.key)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition ${
                    isActive
                      ? "bg-[#0F766E] text-white shadow-sm"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{chip.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Featured Tours Carousel */}
        {filteredTours.length > 0 && (
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-base font-extrabold text-slate-900 sm:text-lg">
                Featured Tour Packages
              </h2>
              <Link
                to="/b2b/catalogue?tab=tours"
                className="text-xs font-bold text-[#0F766E] hover:underline"
              >
                See All
              </Link>
            </div>

            <div className="flex gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {filteredTours.slice(0, 6).map((t) => {
                const imgUrl = t.images?.[0]?.url || "/images/hero-varanasi.jpg";
                const commLabel =
                  t.b2bCommissionConfig?.commissionValue > 0
                    ? t.b2bCommissionConfig.commissionType === "FLAT"
                      ? `Earn ₹${t.b2bCommissionConfig.commissionValue}`
                      : `Earn ${t.b2bCommissionConfig.commissionValue}%`
                    : t.samplePricing?.commissionAmount > 0
                    ? `Earn ${formatCurrency(t.samplePricing.commissionAmount)}`
                    : "B2B Wallet";
                return (
                  <Link
                    key={t._id}
                    to={`/tours/${t.slug || t._id}?source=b2b`}
                    className="group w-[280px] shrink-0 overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-2.5 shadow-sm transition hover:shadow-md sm:w-[310px]"
                  >
                    <div className="relative h-40 w-full overflow-hidden rounded-2xl bg-slate-100">
                      <img
                        src={imgUrl}
                        alt={t.name}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                      <span className="absolute left-2.5 top-2.5 rounded-full bg-[#0F766E] px-2.5 py-1 text-[10px] font-bold text-white shadow-xs">
                        {commLabel}
                      </span>
                      {t.isFeatured && (
                        <span className="absolute right-2.5 top-2.5 rounded-full bg-amber-400 px-2.5 py-1 text-[10px] font-extrabold text-slate-950 shadow-xs">
                          Pinned
                        </span>
                      )}
                    </div>
                    <div className="px-1.5 pb-1 pt-3">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="line-clamp-1 font-display text-sm font-extrabold text-slate-900">
                          {t.name}
                        </h3>
                        <span className="shrink-0 text-sm font-black text-[#0F766E]">
                          {formatCurrency(t.samplePricing?.publicPrice || t.startingPrice || 0)}
                        </span>
                      </div>
                      <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="h-3.5 w-3.5 text-[#0F766E]" />
                        {t.startingLocation || "Varanasi"} → {t.endingLocation || "Varanasi"}
                      </p>
                      <div className="mt-2.5 flex items-center justify-between rounded-xl bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600">
                        <span>{t.durationDays}D / {t.durationNights}N</span>
                        <span className="text-emerald-700">Wallet Credit</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Available Vehicles Grid */}
        {filteredVehicles.length > 0 && (
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-base font-extrabold text-slate-900 sm:text-lg">
                Available Vehicles
              </h2>
              <Link
                to="/b2b/catalogue?tab=vehicles"
                className="text-xs font-bold text-[#0F766E] hover:underline"
              >
                See All
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {filteredVehicles.slice(0, 8).map((v) => {
                const imgUrl = v.images?.[0]?.url || "/images/hero-varanasi.jpg";
                const commText =
                  v.b2bCommissionConfig?.commissionValue > 0
                    ? v.b2bCommissionConfig.commissionType === "FLAT"
                      ? `+₹${v.b2bCommissionConfig.commissionValue}`
                      : `+${v.b2bCommissionConfig.commissionValue}%`
                    : v.samplePricing?.commissionAmount > 0
                    ? `+${formatCurrency(v.samplePricing.commissionAmount)}`
                    : "B2B";
                return (
                  <Link
                    key={v._id}
                    to="/b2b/catalogue?tab=vehicles"
                    className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-2 shadow-xs transition hover:shadow-md"
                  >
                    <div className="relative h-28 w-full overflow-hidden rounded-xl bg-slate-100">
                      <img
                        src={imgUrl}
                        alt={v.vehicleName}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                      <span className="absolute right-2 top-2 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-slate-950">
                        {commText}
                      </span>
                    </div>
                    <div className="px-1 pb-1 pt-2">
                      <p className="truncate text-xs font-extrabold text-slate-900">
                        {v.vehicleName}
                      </p>
                      <p className="mt-0.5 text-xs font-black text-[#0F766E]">
                        {formatCurrency(v.samplePricing?.publicPrice || v.samplePricing?.perDayRate || 0)}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Live Wallet & Booking Metrics Summary */}
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-sm font-extrabold text-slate-900">
              <Briefcase className="h-4 w-4 text-[#0B2559]" />
              Live Performance &amp; Wallet
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {DATE_PRESETS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setPreset(p.key)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                    preset === p.key
                      ? "bg-[#0B2559] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl bg-emerald-50 p-3">
              <p className="text-[11px] font-semibold text-emerald-800">Wallet Balance</p>
              <p className="mt-1 font-display text-lg font-black text-emerald-900">
                {formatCurrency(walletBalance)}
              </p>
            </div>
            <div className="rounded-2xl bg-blue-50 p-3">
              <p className="text-[11px] font-semibold text-[#0B2559]">Total Bookings</p>
              <p className="mt-1 font-display text-lg font-black text-[#0B2559]">
                {metrics.totalBookings ?? 0}
              </p>
            </div>
            <div className="rounded-2xl bg-amber-50 p-3">
              <p className="text-[11px] font-semibold text-amber-800">Commission Earned</p>
              <p className="mt-1 font-display text-lg font-black text-amber-900">
                {formatCurrency(metrics.commissionEarned ?? metrics.totalCommissionEarned ?? 0)}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-100 p-3">
              <p className="text-[11px] font-semibold text-slate-600">Paid Out</p>
              <p className="mt-1 font-display text-lg font-black text-slate-900">
                {formatCurrency(metrics.commissionPaid ?? metrics.paidCommission ?? 0)}
              </p>
            </div>
          </div>

          {/* Recent Wallet Credits & Bookings */}
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <p className="text-xs font-bold text-slate-700">Recent Wallet Transactions</p>
              {walletTransactions.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">
                  Book a vehicle or tour to receive instant commission in your wallet.
                </p>
              ) : (
                <div className="mt-2 space-y-2">
                  {walletTransactions.slice(0, 4).map((tx, idx) => (
                    <div
                      key={tx._id || idx}
                      className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs"
                    >
                      <span className="truncate font-medium text-slate-700">{tx.reason}</span>
                      <span
                        className={`shrink-0 font-extrabold ${
                          tx.type === "CREDIT" ? "text-emerald-700" : "text-rose-700"
                        }`}
                      >
                        {tx.type === "CREDIT" ? "+" : "-"}
                        {formatCurrency(tx.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-slate-700">Recent Bookings</p>
                <Link to="/b2b/bookings" className="text-[11px] font-bold text-[#0B2559] hover:underline">
                  View All
                </Link>
              </div>
              {recentBookings.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">No bookings yet.</p>
              ) : (
                <div className="mt-2 space-y-2">
                  {recentBookings.slice(0, 4).map((b) => (
                    <div
                      key={b._id}
                      className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-900">
                          <CalendarCheck className="mr-1 inline h-3 w-3 text-[#0B2559]" />
                          {b.bookingReference}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {b.contactDetails?.fullName} • {formatDateTime(b.createdAt)}
                        </p>
                      </div>
                      <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold">
                        {b.bookingStatus}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
