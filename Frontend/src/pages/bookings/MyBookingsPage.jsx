import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">My Bookings</h1>
            <p className="text-sm text-slate-600">
              Search by booking reference, filter by type, date, or status, and view fare &amp; payment details.
            </p>
          </div>
          <Link to="/vehicles">
            <Button size="sm">Book a Vehicle</Button>
          </Link>
        </div>

        <Card className="p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            label="Booking Reference"
            placeholder="Search reference..."
            value={searchRef}
            onChange={(e) => setSearchRef(e.target.value)}
          />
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
          <Select
            label="Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="PENDING_PAYMENT">Pending Payment</option>
            <option value="PENDING_CONFIRMATION">Pending Confirmation</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </Select>
          <Input
            label="Travel Date"
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />
        </Card>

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
          <div className="space-y-4">
            {filtered.map((b) => (
              <Card key={b._id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-teal-700">
                        {b.bookingReference}
                      </span>
                      <Badge tone={STATUS_TONE[b.bookingStatus] || "slate"}>
                        {b.bookingStatus.replaceAll("_", " ")}
                      </Badge>
                      {b.paymentStatus && (
                        <Badge tone={b.paymentStatus === "PAID" ? "emerald" : "amber"}>
                          Payment: {b.paymentStatus}
                        </Badge>
                      )}
                    </div>
                    <h2 className="mt-1.5 text-lg font-bold text-slate-900">
                      {b.vehicleSnapshot?.vehicleName || b.bookingType || "Booking"}
                    </h2>
                    <p className="mt-1 text-xs text-slate-600">
                      {b.pickupLocation?.city}
                      {b.dropLocation?.city ? ` → ${b.dropLocation.city}` : ""} •{" "}
                      {formatDateTime(b.startAt || b.createdAt)}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-xs text-slate-500">Estimated Total</p>
                    <p className="text-lg font-bold text-slate-900">
                      {formatCurrency(b.totalEstimatedPayable, b.currency)}
                    </p>
                    <div className="mt-2 flex justify-end gap-2">
                      <Link to={`/account/bookings/${b._id}`}>
                        <Button variant="outline" size="sm">
                          View Details
                        </Button>
                      </Link>
                    </div>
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
