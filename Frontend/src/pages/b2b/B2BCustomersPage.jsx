import { useCallback, useEffect, useState } from "react";
import { Edit2, Eye, Plus, Search, Users, X } from "lucide-react";
import Seo from "../../components/common/Seo";
import { ErrorState, LoadingState } from "../../components/common/StateViews";
import { useToast } from "../../context/ToastContext";
import { useDebouncedValue } from "../../hooks/useDebounce";
import { b2bService } from "../../services/b2b.service";
import { extractApiError, formatCurrency, formatDateTime } from "../../utils/formatters";

export default function B2BCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 400);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [form, setForm] = useState({ fullName: "", phone: "", email: "", address: "", notes: "" });
  const [saving, setSaving] = useState(false);
  const [detailData, setDetailData] = useState(null);
  const toast = useToast();

  const loadCustomers = useCallback(async (q = debouncedSearch) => {
    setLoading(true);
    setError("");
    try {
      const res = await b2bService.listCustomers(q ? { search: q } : {});
      setCustomers(res.customers || []);
    } catch (err) {
      setError(extractApiError(err, "Unable to load customers"));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const openCreate = () => {
    setEditingCustomer(null);
    setForm({ fullName: "", phone: "", email: "", address: "", notes: "" });
    setModalOpen(true);
  };

  const openEdit = (c) => {
    setEditingCustomer(c);
    setForm({
      fullName: c.fullName || "",
      phone: c.phone || "",
      email: c.email || "",
      address: c.address || "",
      notes: c.notes || "",
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingCustomer) {
        await b2bService.updateCustomer(editingCustomer._id, form);
        toast.success("Customer updated");
      } else {
        await b2bService.createCustomer(form);
        toast.success("Customer added");
      }
      setModalOpen(false);
      loadCustomers();
    } catch (err) {
      toast.error(extractApiError(err, "Unable to save customer"));
    } finally {
      setSaving(false);
    }
  };

  const openDetails = async (id) => {
    try {
      const res = await b2bService.getCustomerDetails(id);
      setDetailData(res);
    } catch (err) {
      toast.error(extractApiError(err, "Unable to load customer history"));
    }
  };

  return (
    <>
      <Seo title="B2B Customers" canonicalPath="/b2b/customers" />
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-black text-slate-900">Customer CRM</h1>
            <p className="text-xs text-slate-500">
              Manage your agency customers, view their booking history, and reuse saved details during booking.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B2559] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#081B42]"
          >
            <Plus className="h-4 w-4" />
            Add Customer
          </button>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 max-w-md">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, phone, or email..."
            className="w-full text-xs focus:outline-none"
          />
        </div>

        {loading ? (
          <LoadingState message="Loading customers..." />
        ) : error ? (
          <ErrorState title="Customers Unavailable" message={error} />
        ) : customers.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            <Users className="mx-auto mb-2 h-8 w-8 text-slate-300" />
            No customers saved yet. Add your first customer to speed up B2B bookings.
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="space-y-3 md:hidden">
              {customers.map((c) => (
                <div
                  key={c._id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-2.5"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900">{c.fullName}</p>
                    <p className="text-xs text-slate-600">{c.phone}</p>
                    {c.email && <p className="text-[11px] text-slate-500">{c.email}</p>}
                    {c.address && <p className="mt-1 text-[11px] text-slate-500">{c.address}</p>}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openDetails(c._id)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0B2559] py-2 text-xs font-bold text-white"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      History
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(c)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2 text-xs font-bold text-[#0B2559]"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="px-4 py-3 font-bold">Full Name</th>
                  <th className="px-4 py-3 font-bold">Phone</th>
                  <th className="px-4 py-3 font-bold">Email</th>
                  <th className="px-4 py-3 font-bold">Address</th>
                  <th className="px-4 py-3 font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-bold text-slate-900">{c.fullName}</td>
                    <td className="px-4 py-3 text-slate-700">{c.phone}</td>
                    <td className="px-4 py-3 text-slate-600">{c.email || "—"}</td>
                    <td className="px-4 py-3 text-slate-600">{c.address || "—"}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openDetails(c._id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          History
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-[#0B2559] hover:bg-blue-50"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                          Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-display text-lg font-extrabold text-slate-900">
                {editingCustomer ? "Edit Customer" : "Add New Customer"}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Phone Number *</label>
                <input
                  type="text"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Address</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Notes</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#0B2559] px-5 py-2 text-xs font-bold text-white disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Customer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Customer Booking History Modal */}
      {detailData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="font-display text-lg font-extrabold text-slate-900">
                  {detailData.customer?.fullName}
                </h2>
                <p className="text-xs text-slate-500">
                  {detailData.customer?.phone} • {detailData.customer?.email || "No email"}
                </p>
              </div>
              <button type="button" onClick={() => setDetailData(null)} className="text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div>
                <h3 className="font-bold uppercase tracking-wider text-slate-500">
                  Upcoming Travel ({detailData.upcomingTrips?.length || 0})
                </h3>
                {detailData.upcomingTrips?.length === 0 ? (
                  <p className="mt-1 text-slate-500">No upcoming travel scheduled.</p>
                ) : (
                  <div className="mt-2 space-y-2">
                    {detailData.upcomingTrips.map((b) => (
                      <div key={b._id} className="rounded-xl bg-amber-50/70 p-3 border border-amber-200">
                        <p className="font-bold text-slate-900">
                          {b.bookingReference} • {b.bookingType}
                        </p>
                        <p className="text-slate-600">
                          {formatDateTime(b.startAt)} • {b.pickupLocation?.city} → {b.dropLocation?.city}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3 className="font-bold uppercase tracking-wider text-slate-500">
                  All Bookings ({detailData.bookings?.length || 0})
                </h3>
                {detailData.bookings?.length === 0 ? (
                  <p className="mt-1 text-slate-500">No bookings recorded for this customer yet.</p>
                ) : (
                  <div className="mt-2 space-y-2">
                    {detailData.bookings.map((b) => (
                      <div
                        key={b._id}
                        className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3"
                      >
                        <div>
                          <p className="font-bold text-[#0B2559]">{b.bookingReference}</p>
                          <p className="text-slate-500">
                            {b.bookingCategory} • {formatDateTime(b.startAt)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-slate-900">
                            {formatCurrency(b.b2bSnapshot?.customerSellingPrice ?? b.b2bSnapshot?.b2bPurchasePrice)}
                          </p>
                          <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold">
                            {b.bookingStatus}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
