import { useCallback, useEffect, useState } from "react";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Input from "../../components/common/Input";
import Modal from "../../components/common/Modal";
import Select from "../../components/common/Select";
import { EmptyState, ErrorState, LoadingState } from "../../components/common/StateViews";
import { useToast } from "../../context/ToastContext";
import { useDebouncedValue, useThrottledCallback } from "../../hooks/useDebounce";
import adminService from "../../services/admin.service";
import { extractApiError, formatCurrency, formatDateTime } from "../../utils/formatters";

const STATUS_TONE = {
  APPROVED: "emerald",
  ACTIVE: "emerald",
  PENDING: "amber",
  REJECTED: "rose",
  SUSPENDED: "rose",
};

export default function AdminHotelsPage() {
  const { showToast } = useToast();
  const [hotels, setHotels] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({ search: "", status: "", page: 1 });
  const debouncedSearch = useDebouncedValue(filters.search, 400);

  const [selectedHotel, setSelectedHotel] = useState(null);
  const [hotelDetails, setHotelDetails] = useState(null);
  const [inventory, setInventory] = useState([]);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [actionModal, setActionModal] = useState({ open: false, hotel: null, status: "APPROVED", remarks: "" });
  const [submitting, setSubmitting] = useState(false);

  const loadHotels = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await adminService.listHotels({
        page: filters.page,
        limit: 15,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        ...(filters.status ? { status: filters.status } : {}),
      });
      setHotels(res.items || res.hotels || res.data || (Array.isArray(res) ? res : []));
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(extractApiError(err, "Failed to load hotels"));
    } finally {
      setLoading(false);
    }
  }, [filters.page, filters.status, debouncedSearch]);

  const throttledRefresh = useThrottledCallback(loadHotels, 800);

  useEffect(() => {
    loadHotels();
  }, [loadHotels]);

  const openDetails = async (hotel) => {
    setSelectedHotel(hotel);
    setDetailsLoading(true);
    setHotelDetails(null);
    setInventory([]);
    try {
      const [detailRes, invRes] = await Promise.all([
        adminService.getHotelById(hotel._id),
        adminService.getHotelInventory(hotel._id, { limit: 20 }).catch(() => ({ data: [] })),
      ]);
      setHotelDetails(detailRes.hotel ? { ...detailRes.hotel, roomTypes: detailRes.roomTypes || detailRes.hotel.roomTypes } : detailRes.data || detailRes || hotel);
      setInventory(Array.isArray(invRes) ? invRes : invRes.data || invRes.records || []);
    } catch (err) {
      showToast(extractApiError(err, "Failed to load hotel details"), "error");
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleStatusSubmit = async (e) => {
    e.preventDefault();
    if (!actionModal.hotel) return;
    setSubmitting(true);
    try {
      await adminService.updateHotelStatus(actionModal.hotel._id, {
        status: actionModal.status,
        isActive: actionModal.status === "APPROVED",
        remarks: actionModal.remarks || undefined,
      });
      showToast(`Hotel status updated to ${actionModal.status}`, "success");
      setActionModal({ open: false, hotel: null, status: "APPROVED", remarks: "" });
      loadHotels();
    } catch (err) {
      showToast(extractApiError(err, "Failed to update hotel status"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Hotels & Rooms Management</h1>
          <p className="text-sm text-slate-600">
            Review hotel listings, approve or suspend properties, and inspect room types and inventory.
          </p>
        </div>
        <Button variant="outline" onClick={throttledRefresh}>
          Refresh
        </Button>
      </div>

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <Input
            placeholder="Search hotel name, city, or code..."
            value={filters.search}
            onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value, page: 1 }))}
          />
          <Select
            value={filters.status}
            onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value, page: 1 }))}
          >
            <option value="">All Approval Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="SUSPENDED">Suspended</option>
          </Select>
          <div className="flex items-center justify-end text-xs text-slate-500">
            Total Hotels: <span className="ml-1 font-semibold text-slate-800">{pagination.total}</span>
          </div>
        </div>
      </Card>

      {loading ? (
        <LoadingState label="Loading hotels..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadHotels} />
      ) : hotels.length === 0 ? (
        <EmptyState title="No hotels found" description="Try adjusting your search or status filter." />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="px-4 py-3">Hotel</th>
                  <th className="px-4 py-3">City / Location</th>
                  <th className="px-4 py-3">Category / Stars</th>
                  <th className="px-4 py-3">Starting Rate</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {hotels.map((hotel) => (
                  <tr key={hotel._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{hotel.name}</p>
                      <p className="text-xs text-slate-500">{hotel.slug || hotel._id}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {hotel.location?.city || hotel.city || "—"}
                      {hotel.location?.state ? `, ${hotel.location.state}` : ""}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {hotel.hotelType || "HOTEL"} • {hotel.starRating || 0}★
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {hotel.startingPrice != null ? formatCurrency(hotel.startingPrice) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={STATUS_TONE[hotel.approvalStatus || hotel.status] || "slate"}>
                        {hotel.approvalStatus || hotel.status || "PENDING"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      <Button size="sm" variant="outline" onClick={() => openDetails(hotel)}>
                        Inspect
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          setActionModal({
                            open: true,
                            hotel,
                            status: hotel.approvalStatus === "APPROVED" ? "SUSPENDED" : "APPROVED",
                            remarks: "",
                          })
                        }
                      >
                        Update Status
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
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={pagination.page <= 1}
                  onClick={() => setFilters((prev) => ({ ...prev, page: prev.page - 1 }))}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      <Modal
        isOpen={Boolean(selectedHotel)}
        onClose={() => setSelectedHotel(null)}
        title={selectedHotel ? `Hotel Details: ${selectedHotel.name}` : "Hotel Details"}
      >
        {detailsLoading ? (
          <LoadingState label="Loading hotel & room inventory..." />
        ) : hotelDetails ? (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 text-xs">
              <div>
                <span className="text-slate-500">City:</span>{" "}
                <span className="font-medium text-slate-900">{hotelDetails.location?.city || "—"}</span>
              </div>
              <div>
                <span className="text-slate-500">Supplier:</span>{" "}
                <span className="font-medium text-slate-900">
                  {hotelDetails.supplier?.businessName || hotelDetails.supplier?.name || "Platform / Direct"}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Check-in / Out:</span>{" "}
                <span className="font-medium text-slate-900">
                  {hotelDetails.checkInTime || "14:00"} / {hotelDetails.checkOutTime || "11:00"}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Updated:</span>{" "}
                <span className="font-medium text-slate-900">{formatDateTime(hotelDetails.updatedAt)}</span>
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-slate-900 mb-2">
                Room Types ({hotelDetails.roomTypes?.length || 0})
              </h4>
              {hotelDetails.roomTypes?.length ? (
                <div className="space-y-2 max-h-44 overflow-y-auto">
                  {hotelDetails.roomTypes.map((room) => (
                    <div key={room._id} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs">
                      <div>
                        <p className="font-semibold text-slate-900">{room.name}</p>
                        <p className="text-slate-500">
                          Max Guests: {room.maxGuests || room.maxAdults || 2} • Total Rooms: {room.totalRooms || 0}
                        </p>
                      </div>
                      <span className="font-semibold text-slate-900">
                        {formatCurrency(room.basePricePerNight || room.basePrice || 0)}/night
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No room types configured yet.</p>
              )}
            </div>

            <div>
              <h4 className="font-semibold text-slate-900 mb-2">
                Recent Date-Wise Inventory ({inventory.length})
              </h4>
              {inventory.length ? (
                <div className="space-y-1 max-h-40 overflow-y-auto text-xs">
                  {inventory.slice(0, 10).map((inv) => (
                    <div key={inv._id} className="flex items-center justify-between rounded border border-slate-100 px-2.5 py-1.5">
                      <span>{inv.date ? new Date(inv.date).toLocaleDateString() : "—"}</span>
                      <span>Available: {inv.availableRooms ?? inv.totalRooms ?? 0}</span>
                      <span className="font-medium">{formatCurrency(inv.overridePrice ?? inv.price ?? 0)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No date-wise inventory overrides found.</p>
              )}
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        isOpen={actionModal.open}
        onClose={() => setActionModal({ open: false, hotel: null, status: "APPROVED", remarks: "" })}
        title={`Update Hotel Status — ${actionModal.hotel?.name || ""}`}
      >
        <form onSubmit={handleStatusSubmit} className="space-y-4">
          <Select
            label="Approval Status"
            value={actionModal.status}
            onChange={(e) => setActionModal((prev) => ({ ...prev, status: e.target.value }))}
          >
            <option value="APPROVED">APPROVED</option>
            <option value="PENDING">PENDING</option>
            <option value="REJECTED">REJECTED</option>
            <option value="SUSPENDED">SUSPENDED</option>
          </Select>
          <Input
            label="Admin Remarks (Optional)"
            value={actionModal.remarks}
            onChange={(e) => setActionModal((prev) => ({ ...prev, remarks: e.target.value }))}
            placeholder="Reason for approval, rejection, or suspension"
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setActionModal({ open: false, hotel: null, status: "APPROVED", remarks: "" })}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : "Save Status"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
