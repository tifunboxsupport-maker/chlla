import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, SlidersHorizontal } from "lucide-react";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Input from "../../components/common/Input";
import Select from "../../components/common/Select";
import Seo from "../../components/common/Seo";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../components/common/StateViews";
import { bookingService } from "../../services/booking.service";
import {
  extractApiError,
  formatCurrency,
  formatDateTime,
} from "../../utils/formatters";

const STATUS_TONE = {
  CONFIRMED: "emerald",
  COMPLETED: "emerald",
  PENDING_CONFIRMATION: "amber",
  PENDING_PAYMENT: "amber",
  CANCELLED: "rose",
  REJECTED: "rose",
  EXPIRED: "slate",
};

export default function MyBookingsPage() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchRef, setSearchRef] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const data = await bookingService.getMyBookings({ limit: 50 });
        if (active) setBookings(data.bookings || []);
      } catch (err) {
        if (active) setError(extractApiError(err, "Unable to load bookings"));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    return bookings.filter((b) => {
      if (
        searchRef &&
        !String(b.bookingReference || "")
          .toLowerCase()
          .includes(searchRef.trim().toLowerCase())
      ) {
        return false;
      }
      if (typeFilter && b.bookingType !== typeFilter && b.serviceType !== typeFilter) {
        return false;
      }
      if (statusFilter && b.bookingStatus !== statusFilter) {
        return false;
      }
      if (dateFilter) {
        const d = b.startAt || b.createdAt;
        if (!d || !String(d).startsWith(dateFilter)) return false;
      }
      return true;
    });
  }, [bookings, searchRef, typeFilter, statusFilter, dateFilter]);

  return (
    <>
      <Seo title="My Bookings" canonicalPath="/account/bookings" />
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-black text-slate-900 sm:text-2xl">
              My Bookings
            </h1>
            <p className="text-xs text-slate-500 sm:text-sm">
              Track trips, fare &amp; payment status
            </p>
          </div>
          <Link to="/vehicles">
            <Button size="sm" className="rounded-xl">
              Book Vehicle
            </Button>
          </Link>
        </div>

        {/* App-Style Search + Filter Toggle */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search booking reference..."
              value={searchRef}
              onChange={(e) => setSearchRef(e.target.value)}
              className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#0B2559]"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((p) => !p)}
            className={`inline-flex items-center gap-1.5 rounded-2xl border px-3.5 text-xs font-bold transition ${
              showFilters || typeFilter || dateFilter
                ? "border-[#0B2559] bg-[#0B2559] text-white"
                : "border-slate-200 bg-white text-slate-700"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters
          </button>
        </div>

        {/* Status Chips */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {[
            { value: "", label: "All" },
            { value: "CONFIRMED", label: "Confirmed" },
            { value: "PENDING_PAYMENT", label: "Pending Pay" },
            { value: "COMPLETED", label: "Completed" },
            { value: "CANCELLED", label: "Cancelled" },
          ].map((s) => (
            <button
              key={s.value || "ALL"}
              type="button"
              onClick={() => setStatusFilter(s.value)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                statusFilter === s.value
                  ? "bg-[#0B2559] text-white"
                  : "border border-slate-200 bg-white text-slate-600"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {showFilters && (
          <Card className="grid gap-3 rounded-2xl p-4 sm:grid-cols-2">
            <Select
              label="Booking Type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="">All Types</option>
              <option value="VEHICLE">Vehicle</option>
              <option value="TOUR">Tour Package</option>
              <option value="COMBINED">Combined</option>
            </Select>
            <Input
              label="Travel Date"
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            />
          </Card>
        )}

        {loading ? (
          <LoadingState message="Loading your bookings..." />
        ) : error ? (
          <ErrorState message={error} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No matching bookings"
            description="No bookings match your current filters, or you have not made any bookings yet."
            actionLabel="Browse Vehicles"
            onAction={() => navigate("/vehicles")}
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((b) => (
              <Card key={b._id} className="rounded-2xl p-4 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-teal-700">
                        {b.bookingReference}
                      </span>
                      <Badge tone={STATUS_TONE[b.bookingStatus] || "slate"}>
                        {b.bookingStatus.replaceAll("_", " ")}
                      </Badge>
                      {b.paymentStatus && (
                        <Badge tone={b.paymentStatus === "PAID" ? "emerald" : "amber"}>
                          {b.paymentStatus}
                        </Badge>
                      )}
                    </div>
                    <h2 className="mt-1.5 truncate text-base font-bold text-slate-900 sm:text-lg">
                      {b.tourSnapshot?.name || b.vehicleSnapshot?.vehicleName || b.bookingType || "Booking"}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {b.pickupLocation?.city}
                      {b.dropLocation?.city ? ` → ${b.dropLocation.city}` : ""} •{" "}
                      {formatDateTime(b.startAt || b.createdAt)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-3 sm:block sm:border-t-0 sm:pt-0 sm:text-right">
                    <div>
                      <p className="text-[11px] text-slate-500">Total Fare</p>
                      <p className="font-display text-lg font-black text-slate-900">
                        {formatCurrency(b.totalEstimatedPayable, b.currency)}
                      </p>
                    </div>
                    <Link to={`/account/bookings/${b._id}`} className="sm:mt-2 sm:inline-block">
                      <Button variant="outline" size="sm" className="rounded-xl">
                        View Details
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
