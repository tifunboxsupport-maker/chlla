import { useCallback, useEffect, useState } from "react";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Input from "../../components/common/Input";
import Modal from "../../components/common/Modal";
import Select from "../../components/common/Select";
import Seo from "../../components/common/Seo";
import { EmptyState, LoadingState } from "../../components/common/StateViews";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useDebouncedValue } from "../../hooks/useDebounce";
import { hasPermission } from "../../routes/AdminRoute";
import { adminService } from "../../services/admin.service";
import {
  extractApiError,
  formatCurrency,
  formatDateTime,
} from "../../utils/formatters";

const STATUS_OPTIONS = [
  "PENDING_CONFIRMATION",
  "PENDING_PAYMENT",
  "CONFIRMED",
  "ASSIGNED",
  "DRIVER_ASSIGNED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLATION_REQUESTED",
  "CANCELLED",
  "REJECTED",
  "EXPIRED",
];

const QUICK_VIEWS = [
  { id: "ALL", label: "All Bookings" },
  { id: "VEHICLE_RENTAL", label: "Vehicle Rentals", category: "VEHICLE_RENTAL" },
  { id: "TOUR_PACKAGE", label: "Tour Packages", category: "TOUR_PACKAGE" },
  { id: "PENDING_PAYMENT", label: "Pending Payment", status: "PENDING_PAYMENT" },
  { id: "CONFIRMED", label: "Confirmed", status: "CONFIRMED" },
  { id: "IN_PROGRESS", label: "Active Trips", status: "IN_PROGRESS" },
  { id: "CANCELLATION_REQUESTED", label: "Cancellation Requests", status: "CANCELLATION_REQUESTED" },
  { id: "EXPIRED", label: "Expired", status: "EXPIRED" },
];

export default function AdminBookingsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const canManage = hasPermission(user, "bookings.manage");

  const [bookings, setBookings] = useState([]);
  const [stats, setStats] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [quickView, setQuickView] = useState("ALL");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 400);
  const [paymentFilter, setPaymentFilter] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [page, setPage] = useState(1);

  const [selected, setSelected] = useState(null);
  const [eligible, setEligible] = useState({ eligibleDrivers: [], eligibleVehicles: [] });
  const [newStatus, setNewStatus] = useState("");
  const [noteText, setNoteText] = useState("");
  const [driverId, setDriverId] = useState("");
  const [vehicleId, setVehicleId] = useState("");
  const [extraMinutes, setExtraMinutes] = useState("15");

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const view = QUICK_VIEWS.find((v) => v.id === quickView) || {};
      const [data, statsRes] = await Promise.all([
        adminService.listBookings({
          page,
          limit: 15,
          search: debouncedSearch || undefined,
          bookingCategory: view.category || undefined,
          bookingStatus: view.status || undefined,
          paymentStatus: paymentFilter || undefined,
          sortBy,
          sortOrder: "desc",
        }),
        adminService.getBookingStats().catch(() => null),
      ]);
      setBookings(data.bookings || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
      if (statsRes) setStats(statsRes);
    } catch (err) {
      toast.error(extractApiError(err, "Failed to load bookings"));
    } finally {
      setLoading(false);
    }
  }, [quickView, debouncedSearch, paymentFilter, sortBy, page, toast]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const openDetails = async (id) => {
    try {
      const [detail, elig] = await Promise.all([
        adminService.getBookingById(id),
        adminService.getEligibleAssignments(id).catch(() => ({ eligibleDrivers: [], eligibleVehicles: [] })),
      ]);
      setSelected(detail);
      setEligible(elig || { eligibleDrivers: [], eligibleVehicles: [] });
      setNewStatus(detail.bookingStatus);
      setDriverId(detail.driverId?._id || detail.driverId || "");
      setVehicleId(detail.vehicleId?._id || detail.vehicleId || "");
    } catch (err) {
      toast.error(extractApiError(err, "Unable to load booking details"));
    }
  };

  const handleStatusUpdate = async () => {
    try {
      const updated = await adminService.updateBookingStatus(selected._id, {
        status: newStatus,
      });
      setSelected((prev) => ({ ...prev, ...updated }));
      toast.success("Booking status updated");
      loadBookings();
    } catch (err) {
      toast.error(extractApiError(err, "Status transition failed"));
    }
  };

  const handleAssignDriver = async () => {
    if (!driverId.trim()) return;
    try {
      const updated = await adminService.assignBookingDriver(selected._id, {
        driverId: driverId.trim(),
      });
      setSelected((prev) => ({ ...prev, ...updated }));
      setDriverId("");
      toast.success("Driver assigned");
      loadBookings();
    } catch (err) {
      toast.error(extractApiError(err, "Driver assignment failed"));
    }
  };

  const handleExtendHold = async () => {
    try {
      const updated = await adminService.extendBookingHold(selected._id, {
        extraMinutes: Number(extraMinutes || 15),
      });
      setSelected((prev) => ({ ...prev, ...updated }));
      toast.success(`Hold extended by ${extraMinutes} minutes`);
      loadBookings();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to extend hold"));
    }
  };

  const handleExpireHolds = async () => {
    try {
      const res = await adminService.expireStaleHolds();
      toast.success(`Expired ${res.expiredCount || 0} stale booking hold(s)`);
      loadBookings();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to expire stale holds"));
    }
  };

  const handleAddNote = async () => {
    if (!noteText.trim()) return;
    try {
      await adminService.addBookingNote(selected._id, noteText.trim());
      setNoteText("");
      toast.success("Internal note added");
      openDetails(selected._id);
    } catch (err) {
      toast.error(extractApiError(err, "Failed to add note"));
    }
  };

  return (
    <>
      <Seo title="Booking Control Center | Admin" />
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Booking Control Center</h1>
            <p className="text-sm text-slate-600">
              Manage vehicle rentals, tour packages, allocations, holds, and cancellations.
            </p>
          </div>
          <div className="flex gap-2">
            {canManage && (
              <Button variant="outline" size="sm" onClick={handleExpireHolds}>
                Cleanup Expired Holds
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={loadBookings}>
              Refresh
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {QUICK_VIEWS.map((view) => (
            <button
              key={view.id}
              type="button"
              onClick={() => {
                setQuickView(view.id);
                setPage(1);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                quickView === view.id
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {view.label}
            </button>
          ))}
        </div>

        {stats && (
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
            {[
              ["Total", stats.totalBookings],
              ["Today", stats.todayBookings],
              ["Pending Pay", stats.pendingPayments],
              ["Confirmed", stats.confirmedBookings],
              ["Active Trips", stats.activeTrips],
              ["Refund Reqs", stats.refundRequests],
            ].map(([label, val]) => (
              <Card key={label} className="p-3">
                <p className="text-[11px] uppercase text-slate-500">{label}</p>
                <p className="mt-0.5 text-xl font-bold text-slate-900">{val ?? 0}</p>
              </Card>
            ))}
          </div>
        )}

        <Card className="p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label="Search Reference or Customer"
              placeholder="TRV-..., name, email, phone..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            <Select
              label="Payment Status"
              value={paymentFilter}
              onChange={(e) => {
                setPaymentFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Payment Statuses</option>
              <option value="UNPAID">UNPAID</option>
              <option value="PENDING">PENDING</option>
              <option value="PAID">PAID</option>
              <option value="REFUND_PENDING">REFUND_PENDING</option>
              <option value="REFUNDED">REFUNDED</option>
            </Select>
            <Select
              label="Sort By"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="createdAt">Newest Created</option>
              <option value="startAt">Travel Start Date</option>
              <option value="totalEstimatedPayable">Total Amount</option>
            </Select>
          </div>
        </Card>

        {loading ? (
          <LoadingState message="Loading bookings..." />
        ) : bookings.length === 0 ? (
          <EmptyState title="No bookings found" />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3">Category / Service</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Dates</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bookings.map((b) => (
                    <tr key={b._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-xs font-bold text-teal-700">
                        {b.bookingReference}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={b.bookingCategory === "TOUR_PACKAGE" ? "teal" : "slate"}>
                          {b.bookingCategory === "TOUR_PACKAGE" ? "TOUR" : "VEHICLE"}
                        </Badge>
                        <p className="mt-1 text-xs font-medium text-slate-900">
                          {b.bookingCategory === "TOUR_PACKAGE"
                            ? b.tourSnapshot?.name
                            : b.vehicleSnapshot?.vehicleName}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">
                          {b.contactDetails?.fullName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {b.contactDetails?.email}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {formatDateTime(b.startAt)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone="teal">{b.bookingStatus}</Badge>
                        <p className="mt-1 text-[11px] text-slate-500">{b.paymentStatus}</p>
                      </td>
                      <td className="px-4 py-3 font-semibold">
                        <div>{formatCurrency(b.totalEstimatedPayable, b.currency)}</div>
                        {(b.paymentPlanMode === "INSTALLMENTS_3" || b.paymentStatus === "PARTIALLY_PAID") && (
                          <div className="mt-0.5 text-[11px] font-medium">
                            <span className="text-emerald-700">
                              Paid: {formatCurrency(b.amountPaid || 0, b.currency)}
                            </span>
                            {" • "}
                            <span className="text-amber-700">
                              Pending:{" "}
                              {formatCurrency(
                                b.amountRemaining ??
                                  Math.max(0, (b.totalEstimatedPayable || 0) - (b.amountPaid || 0)),
                                b.currency
                              )}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openDetails(b._id)}
                        >
                          Manage
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
                <span>
                  Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
                </span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </Card>
        )}
      </div>

      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Booking ${selected?.bookingReference || ""}`}
      >
        {selected && (
          <div className="space-y-4 text-sm max-h-[75vh] overflow-y-auto pr-1">
            <div className="rounded-xl bg-slate-50 p-3 text-xs space-y-1">
              <p>
                <strong>Category:</strong> {selected.bookingCategory || "VEHICLE_RENTAL"}
              </p>
              <p>
                <strong>Customer:</strong> {selected.contactDetails?.fullName} ({selected.contactDetails?.phone}
                {selected.contactDetails?.email ? ` • ${selected.contactDetails.email}` : ""})
              </p>
              <p>
                <strong>Service:</strong>{" "}
                {selected.bookingCategory === "TOUR_PACKAGE"
                  ? selected.tourSnapshot?.name
                  : selected.vehicleSnapshot?.vehicleName}
              </p>
              <p>
                <strong>Dates:</strong> {formatDateTime(selected.startAt)} → {formatDateTime(selected.endAt)}
              </p>
              <p>
                <strong>Payable:</strong>{" "}
                {formatCurrency(selected.totalEstimatedPayable, selected.currency)} ({selected.paymentStatus})
              </p>
              {selected.specialRequests && (
                <p>
                  <strong>Special Requests:</strong> {selected.specialRequests}
                </p>
              )}
              {selected.holdExpiresAt && (
                <p>
                  <strong>Hold Expires:</strong> {formatDateTime(selected.holdExpiresAt)}
                </p>
              )}
            </div>

            {selected.bookingCategory === "TOUR_PACKAGE" && (
              <div className="space-y-3">
                {/* Travellers, Stay & Room Selection */}
                <div className="rounded-xl border border-slate-200 p-3 text-xs space-y-1.5">
                  <p className="font-semibold text-slate-900">Tour Accommodation &amp; Travellers</p>
                  <p>
                    <strong>Travellers:</strong> {selected.travellers?.adults || 1} Adults,{" "}
                    {selected.travellers?.children || 0} Children, {selected.travellers?.infants || 0} Infants
                  </p>
                  {selected.tourOptions?.selectedAccommodationDetail ? (
                    <p>
                      <strong>Selected Stay &amp; Room:</strong>{" "}
                      {selected.tourOptions.selectedAccommodationDetail.accommodationCategoryName || "Standard"}
                      {selected.tourOptions.selectedAccommodationDetail.roomCategoryName
                        ? ` • ${selected.tourOptions.selectedAccommodationDetail.roomCategoryName}`
                        : ""}{" "}
                      ({selected.accommodationAllocation?.roomsReserved || 1} room(s))
                    </p>
                  ) : selected.accommodationAllocation ? (
                    <p>
                      <strong>Room Sharing:</strong> {selected.accommodationAllocation.roomSharingOption} (
                      {selected.accommodationAllocation.roomsReserved} rooms)
                    </p>
                  ) : null}
                  {(selected.accommodationAllocation?.hotels || []).map((h, i) => (
                    <p key={i}>
                      • {h.hotelName} — {h.roomTypeName} ({h.nights}N)
                    </p>
                  ))}
                </div>

                {/* Selected Add-ons at Checkout */}
                {(selected.tourOptions?.selectedAddons || []).length > 0 && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3 text-xs space-y-1.5">
                    <p className="font-semibold text-emerald-950">
                      Customer Selected Add-ons ({selected.tourOptions.selectedAddons.length})
                    </p>
                    <div className="space-y-1">
                      {selected.tourOptions.selectedAddons.map((ad, idx) => (
                        <div key={ad.addonId || idx} className="flex items-center justify-between gap-2">
                          <span className="text-slate-700">
                            • <strong>{ad.name}</strong>
                            {ad.categoryName ? ` (${ad.categoryName})` : ""}
                            {ad.quantity > 1 ? ` × ${ad.quantity}` : ""}
                            {ad.pricingUnit ? ` [${ad.pricingUnit.replace("_", " ").toLowerCase()}]` : ""}
                          </span>
                          <span className="shrink-0 font-bold text-emerald-700">
                            +{formatCurrency(ad.totalCost || 0, selected.currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Sightseeing Included Snapshot */}
                {(selected.tourOptions?.sightseeingSnapshot || []).some(
                  (d) => (d.sightseeingPlaces || []).length > 0
                ) && (
                  <div className="rounded-xl border border-slate-200 p-3 text-xs space-y-1.5">
                    <p className="font-semibold text-slate-900">Included Sightseeing Snapshot</p>
                    {selected.tourOptions.sightseeingSnapshot.map((day, idx) =>
                      (day.sightseeingPlaces || []).length > 0 ? (
                        <p key={idx} className="text-slate-600">
                          <strong>Day {day.dayNumber}:</strong> {day.sightseeingPlaces.join(", ")}
                        </p>
                      ) : null
                    )}
                  </div>
                )}

                {/* Checkout Price Breakdown */}
                {selected.fareBreakdown && (
                  <div className="rounded-xl bg-slate-50 p-3 text-xs space-y-1">
                    <p className="font-semibold text-slate-900">Checkout Price Breakdown</p>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Base Tour Price</span>
                      <span className="font-semibold">
                        {formatCurrency(selected.fareBreakdown.basePrice ?? selected.totalEstimatedPayable, selected.currency)}
                      </span>
                    </div>
                    {Number(selected.fareBreakdown.accommodationCharge || 0) > 0 && (
                      <div className="flex justify-between">
                        <span className="text-slate-600">Stay &amp; Room Upgrade</span>
                        <span className="font-semibold text-emerald-700">
                          +{formatCurrency(selected.fareBreakdown.accommodationCharge, selected.currency)}
                        </span>
                      </div>
                    )}
                    {Number(selected.fareBreakdown.addonsTotal || 0) > 0 && (
                      <div className="flex justify-between">
                        <span className="text-slate-600">Add-ons Total</span>
                        <span className="font-semibold text-emerald-700">
                          +{formatCurrency(selected.fareBreakdown.addonsTotal, selected.currency)}
                        </span>
                      </div>
                    )}
                    {Number(selected.fareBreakdown.taxes || 0) > 0 && (
                      <div className="flex justify-between">
                        <span className="text-slate-600">Taxes ({selected.fareBreakdown.gstPercentage || 0}% GST)</span>
                        <span className="font-semibold">
                          {formatCurrency(selected.fareBreakdown.taxes, selected.currency)}
                        </span>
                      </div>
                    )}
                    {selected.couponSnapshot?.discountAmount > 0 && (
                      <div className="flex justify-between text-emerald-700">
                        <span>Coupon ({selected.couponSnapshot.code})</span>
                        <span>-{formatCurrency(selected.couponSnapshot.discountAmount, selected.currency)}</span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-slate-200 pt-1.5 font-bold text-slate-900">
                      <span>Final Payable</span>
                      <span>{formatCurrency(selected.totalEstimatedPayable, selected.currency)}</span>
                    </div>
                  </div>
                )}

                {/* 3-Term Payment Progress & Pending Balance */}
                {(selected.paymentPlanMode === "INSTALLMENTS_3" ||
                  selected.paymentStatus === "PARTIALLY_PAID" ||
                  (selected.installments || []).length > 0) && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3 text-xs space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-slate-900">
                        Payment Schedule ({selected.paymentPlanMode === "INSTALLMENTS_3" ? "3 Easy Terms" : "One-Time"})
                      </p>
                      <span className="font-bold text-amber-800">
                        Pending:{" "}
                        {formatCurrency(
                          selected.amountRemaining ??
                            Math.max(0, (selected.totalEstimatedPayable || 0) - (selected.amountPaid || 0)),
                          selected.currency
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-600">
                      <span>
                        Paid: <strong className="text-emerald-700">{formatCurrency(selected.amountPaid || 0, selected.currency)}</strong>
                      </span>
                      <span>
                        Total: <strong className="text-slate-900">{formatCurrency(selected.totalEstimatedPayable, selected.currency)}</strong>
                      </span>
                    </div>
                    {(selected.installments || []).length > 0 && (
                      <div className="space-y-1 pt-1">
                        {selected.installments.map((inst) => (
                          <div
                            key={inst.termNumber}
                            className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5"
                          >
                            <span className="text-slate-700">
                              {inst.label}
                            </span>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-bold text-slate-900">
                                {formatCurrency(inst.amount, selected.currency)}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  inst.status === "PAID"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-amber-100 text-amber-800"
                                }`}
                              >
                                {inst.status}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {canManage && (
              <>
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <Select
                      label="Update Status"
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value)}
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <Button size="sm" onClick={handleStatusUpdate}>
                    Update
                  </Button>
                </div>

                {selected.bookingCategory !== "TOUR_PACKAGE" && (
                  <div className="space-y-3 rounded-xl border border-slate-200 p-3">
                    <p className="text-xs font-bold uppercase text-slate-600">
                      Vehicle &amp; Driver Assignment
                    </p>
                    <div className="flex items-end gap-2">
                      <div className="flex-1">
                        <Select
                          label="Assign / Reassign Vehicle"
                          value={vehicleId}
                          onChange={(e) => setVehicleId(e.target.value)}
                        >
                          <option value="">Select eligible vehicle...</option>
                          {(eligible.eligibleVehicles || []).map((v) => (
                            <option key={v._id} value={v._id} disabled={v.hasConflict}>
                              {v.brand} {v.model} ({v.registrationNumber}) {v.hasConflict ? "[CONFLICT]" : ""}
                            </option>
                          ))}
                        </Select>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          if (!vehicleId) return;
                          try {
                            const updated = await adminService.assignBookingVehicle(selected._id, { vehicleId });
                            setSelected((prev) => ({ ...prev, ...updated }));
                            toast.success("Vehicle assigned");
                            loadBookings();
                          } catch (err) {
                            toast.error(extractApiError(err, "Vehicle assignment failed"));
                          }
                        }}
                      >
                        Assign Vehicle
                      </Button>
                    </div>

                    <div className="flex items-end gap-2">
                      <div className="flex-1">
                        <Select
                          label="Assign Eligible Verified Driver"
                          value={driverId}
                          onChange={(e) => setDriverId(e.target.value)}
                        >
                          <option value="">Select eligible driver...</option>
                          {(eligible.eligibleDrivers || []).map((d) => (
                            <option key={d._id} value={d._id} disabled={d.hasConflict}>
                              {d.userId?.fullName || "Driver"} ({d.licenceNumber}){" "}
                              {d.hasConflict ? "[BUSY]" : ""}
                            </option>
                          ))}
                        </Select>
                      </div>
                      <Button size="sm" variant="secondary" onClick={handleAssignDriver}>
                        Assign Driver
                      </Button>
                      {selected.driverId && (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={async () => {
                            try {
                              const updated = await adminService.unassignBookingDriver(selected._id);
                              setSelected((prev) => ({ ...prev, ...updated }));
                              setDriverId("");
                              toast.success("Driver unassigned");
                              loadBookings();
                            } catch (err) {
                              toast.error(extractApiError(err, "Failed to unassign driver"));
                            }
                          }}
                        >
                          Unassign
                        </Button>
                      )}
                    </div>
                  </div>
                )}

                {["PENDING_PAYMENT", "PENDING_CONFIRMATION"].includes(selected.bookingStatus) && (
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <Input
                        label="Extend Hold (Minutes)"
                        type="number"
                        min="5"
                        max="120"
                        value={extraMinutes}
                        onChange={(e) => setExtraMinutes(e.target.value)}
                      />
                    </div>
                    <Button size="sm" variant="outline" onClick={handleExtendHold}>
                      Extend Hold
                    </Button>
                  </div>
                )}

                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <Input
                      label="Add Internal Note"
                      placeholder="Operational note..."
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                    />
                  </div>
                  <Button size="sm" variant="outline" onClick={handleAddNote}>
                    Save Note
                  </Button>
                </div>

                <div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      try {
                        await adminService.resendBookingNotification(selected._id);
                        toast.success("Booking notification resent (In-App + FCM)");
                      } catch (err) {
                        toast.error(extractApiError(err, "Failed to resend notification"));
                      }
                    }}
                  >
                    Resend Booking Notification
                  </Button>
                </div>
              </>
            )}

            {(selected.timeline || []).length > 0 && (
              <div className="space-y-1.5 border-t border-slate-100 pt-3">
                <p className="text-xs font-bold uppercase text-slate-600">Booking Timeline</p>
                {selected.timeline.map((ev, i) => (
                  <div key={i} className="rounded bg-slate-50 px-2.5 py-1.5 text-xs">
                    <span className="font-semibold text-slate-800">{ev.eventType}</span>
                    {ev.newValue ? ` → ${ev.newValue}` : ""}
                    {ev.note ? ` (${ev.note})` : ""}
                    <span className="ml-2 text-slate-400">{formatDateTime(ev.createdAt)}</span>
                  </div>
                ))}
              </div>
            )}

            {(selected.internalNotes || []).length > 0 && (
              <div className="space-y-1 border-t border-slate-100 pt-3">
                <p className="text-xs font-bold uppercase text-slate-600">Internal Notes</p>
                {selected.internalNotes.map((n, i) => (
                  <p key={i} className="rounded bg-amber-50 px-2.5 py-1.5 text-xs text-slate-700">
                    {n.note}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
