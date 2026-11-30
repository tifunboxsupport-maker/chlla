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
import { hasPermission } from "../../routes/AdminRoute";
import { adminService } from "../../services/admin.service";
import { extractApiError, formatDateTime } from "../../utils/formatters";

export default function AdminFleetPage() {
  const { user } = useAuth();
  const toast = useToast();
  const canVerifyVehicles = hasPermission(user, "vehicles.verify");
  const canVerifyDrivers = hasPermission(user, "drivers.verify");
  const canManageDrivers = hasPermission(user, "drivers.manage");
  const canVerifySuppliers = hasPermission(user, "suppliers.verify");

  const [tab, setTab] = useState("vehicles");
  const [vehicles, setVehicles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [alerts, setAlerts] = useState({ driverAlerts: [], vehicleAlerts: [] });
  const [calendar, setCalendar] = useState({ bookings: [], vehicleBlocks: [], drivers: [], vehicles: [] });
  const [calendarMode, setCalendarMode] = useState("week");
  const [calendarFilter, setCalendarFilter] = useState({ driverId: "", vehicleId: "" });
  const [loading, setLoading] = useState(true);

  const [driverModalOpen, setDriverModalOpen] = useState(false);
  const [driverForm, setDriverForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    licenceNumber: "",
    licenceIssuingState: "",
    licenceExpiryDate: "",
    experienceYears: "2",
    verifyImmediately: true,
  });
  const [savingDriver, setSavingDriver] = useState(false);
  const [b2bCommModal, setB2bCommModal] = useState({
    open: false,
    vehicle: null,
    commissionType: "PERCENTAGE",
    commissionValue: "10",
  });

  const loadTab = useCallback(async () => {
    setLoading(true);
    try {
      if (tab === "vehicles") {
        const d = await adminService.listVehicles();
        setVehicles(d.vehicles || []);
      } else if (tab === "categories") {
        setCategories((await adminService.listVehicleCategories()) || []);
      } else if (tab === "drivers") {
        const d = await adminService.listDrivers();
        setDrivers(d.drivers || []);
      } else if (tab === "suppliers") {
        const d = await adminService.listSuppliers();
        setSuppliers(d.suppliers || []);
      } else if (tab === "alerts") {
        const d = await adminService.getFleetExpiryAlerts(30);
        setAlerts(d || { driverAlerts: [], vehicleAlerts: [] });
      } else if (tab === "calendar") {
        const now = new Date();
        const days = calendarMode === "day" ? 1 : calendarMode === "month" ? 30 : 7;
        const end = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
        const d = await adminService.getFleetCalendar({
          startDate: now.toISOString(),
          endDate: end.toISOString(),
          ...(calendarFilter.driverId ? { driverId: calendarFilter.driverId } : {}),
          ...(calendarFilter.vehicleId ? { vehicleId: calendarFilter.vehicleId } : {}),
        });
        setCalendar(d || { bookings: [], vehicleBlocks: [], drivers: [], vehicles: [] });
      }
    } catch (err) {
      toast.error(extractApiError(err, "Failed to load fleet data"));
    } finally {
      setLoading(false);
    }
  }, [tab, calendarMode, calendarFilter, toast]);

  useEffect(() => {
    loadTab();
  }, [loadTab]);

  const handleVerifyVehicle = async (id, verificationStatus) => {
    try {
      await adminService.verifyVehicle(id, {
        verificationStatus,
        activateImmediately: verificationStatus === "VERIFIED",
      });
      toast.success(`Vehicle marked ${verificationStatus}`);
      loadTab();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to update vehicle"));
    }
  };

  const handleVerifyDriver = async (id, verificationStatus) => {
    try {
      await adminService.verifyDriver(id, { verificationStatus });
      toast.success(`Driver marked ${verificationStatus}`);
      loadTab();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to update driver"));
    }
  };

  const handleVerifySupplier = async (id, verificationStatus) => {
    try {
      await adminService.verifySupplier(id, { verificationStatus });
      toast.success(`Supplier marked ${verificationStatus}`);
      loadTab();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to update supplier"));
    }
  };

  const handleCreateDriver = async (e) => {
    e.preventDefault();
    setSavingDriver(true);
    try {
      await adminService.createDriver(driverForm);
      toast.success("Driver added to centralized fleet");
      setDriverModalOpen(false);
      setDriverForm({
        fullName: "",
        email: "",
        phone: "",
        licenceNumber: "",
        licenceIssuingState: "",
        licenceExpiryDate: "",
        experienceYears: "2",
        verifyImmediately: true,
      });
      if (tab === "drivers") loadTab();
      else setTab("drivers");
    } catch (err) {
      toast.error(extractApiError(err, "Failed to create driver"));
    } finally {
      setSavingDriver(false);
    }
  };

  return (
    <div className="space-y-5">
      <Seo title="Fleet, Vehicles & Drivers" canonicalPath="/admin/fleet" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Fleet, Vehicles, Drivers &amp; Suppliers
          </h1>
          <p className="text-sm text-slate-600">
            Centralized operations for vehicles, drivers, suppliers, document expiry alerts, and availability calendar.
          </p>
        </div>
        {canManageDrivers && (
          <Button size="sm" onClick={() => setDriverModalOpen(true)}>
            + Add Driver
          </Button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          ["vehicles", "Vehicles"],
          ["drivers", "Drivers"],
          ["suppliers", "Suppliers"],
          ["categories", "Categories"],
          ["alerts", "Expiry Alerts"],
          ["calendar", "Availability Calendar"],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              tab === key
                ? "bg-teal-600 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState message="Loading fleet data..." />
      ) : tab === "vehicles" ? (
        vehicles.length === 0 ? (
          <EmptyState title="No vehicles found" />
        ) : (
          <Card className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Vehicle</th>
                  <th className="px-4 py-3">Reg No</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Verification</th>
                  <th className="px-4 py-3">Operational</th>
                  <th className="px-4 py-3">B2B Commission</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {vehicles.map((v) => (
                  <tr key={v._id}>
                    <td className="px-4 py-3 font-medium">
                      {v.brand} {v.model}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{v.registrationNumber}</td>
                    <td className="px-4 py-3 text-xs">{v.categoryId?.name || "—"}</td>
                    <td className="px-4 py-3">
                      <Badge tone={v.verificationStatus === "VERIFIED" ? "emerald" : "amber"}>
                        {v.verificationStatus}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone="teal">{v.operationalStatus}</Badge>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-emerald-700">
                      {v.b2bCommissionConfig?.commissionValue
                        ? v.b2bCommissionConfig.commissionType === "FLAT"
                          ? `₹${v.b2bCommissionConfig.commissionValue}`
                          : `${v.b2bCommissionConfig.commissionValue}%`
                        : "Plan Default"}
                    </td>
                    <td className="px-4 py-3 flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setB2bCommModal({
                            open: true,
                            vehicle: v,
                            commissionType: v.b2bCommissionConfig?.commissionType || "PERCENTAGE",
                            commissionValue: String(v.b2bCommissionConfig?.commissionValue ?? 10),
                          })
                        }
                      >
                        B2B Comm.
                      </Button>
                      {canVerifyVehicles && v.verificationStatus !== "VERIFIED" && (
                        <Button
                          size="sm"
                          onClick={() => handleVerifyVehicle(v._id, "VERIFIED")}
                        >
                          Verify
                        </Button>
                      )}
                      {canVerifyVehicles && v.verificationStatus !== "REJECTED" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleVerifyVehicle(v._id, "REJECTED")}
                        >
                          Reject
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )
      ) : tab === "categories" ? (
        <div className="grid gap-3 sm:grid-cols-3">
          {categories.map((c) => (
            <Card key={c._id} className="p-4">
              <p className="font-bold text-slate-900">{c.name}</p>
              <p className="text-xs text-slate-500">
                {c.vehicleType} • Default {c.defaultSeatingCapacity} seats
              </p>
            </Card>
          ))}
        </div>
      ) : tab === "drivers" ? (
        drivers.length === 0 ? (
          <EmptyState title="No drivers registered" />
        ) : (
          <Card className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Driver</th>
                  <th className="px-4 py-3">Licence No</th>
                  <th className="px-4 py-3">Licence Expiry</th>
                  <th className="px-4 py-3">Verification</th>
                  <th className="px-4 py-3">Availability</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {drivers.map((d) => (
                  <tr key={d._id}>
                    <td className="px-4 py-3 font-medium">
                      {d.userId?.fullName || "Driver"}
                      <p className="text-xs font-normal text-slate-500">{d.userId?.phone || ""}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{d.licenceNumber}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {d.licenceExpiryDate ? new Date(d.licenceExpiryDate).toLocaleDateString() : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={d.verificationStatus === "VERIFIED" ? "emerald" : "amber"}>
                        {d.verificationStatus}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone="slate">{d.availabilityStatus}</Badge>
                    </td>
                    <td className="px-4 py-3 flex gap-2">
                      {canVerifyDrivers && d.verificationStatus !== "VERIFIED" && (
                        <Button
                          size="sm"
                          onClick={() => handleVerifyDriver(d._id, "VERIFIED")}
                        >
                          Verify
                        </Button>
                      )}
                      {canVerifyDrivers && d.verificationStatus !== "SUSPENDED" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleVerifyDriver(d._id, "SUSPENDED")}
                        >
                          Suspend
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )
      ) : tab === "alerts" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-5 space-y-3">
            <h2 className="font-bold text-slate-900">
              Driver Licence Expiry Alerts ({alerts.driverAlerts?.length || 0})
            </h2>
            {!alerts.driverAlerts?.length ? (
              <p className="text-xs text-slate-500">All driver licences are valid beyond 30 days.</p>
            ) : (
              <div className="space-y-2">
                {alerts.driverAlerts.map((a) => (
                  <div key={a.driverId} className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-xs">
                    <div>
                      <p className="font-semibold text-slate-900">{a.driverName}</p>
                      <p className="text-slate-500">Licence: {a.licenceNumber}</p>
                    </div>
                    <Badge tone={a.isExpired ? "rose" : "amber"}>
                      {a.isExpired ? "EXPIRED" : "EXPIRING"} ({new Date(a.expiryDate).toLocaleDateString()})
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-5 space-y-3">
            <h2 className="font-bold text-slate-900">
              Vehicle Document Expiry Alerts ({alerts.vehicleAlerts?.length || 0})
            </h2>
            {!alerts.vehicleAlerts?.length ? (
              <p className="text-xs text-slate-500">All vehicle RC/Insurance/Permit documents are valid.</p>
            ) : (
              <div className="space-y-2">
                {alerts.vehicleAlerts.map((a, idx) => (
                  <div key={idx} className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-xs">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {a.vehicleName} ({a.registrationNumber})
                      </p>
                      <p className="text-slate-500">Document: {a.docType}</p>
                    </div>
                    <Badge tone={a.isExpired ? "rose" : "amber"}>
                      {a.isExpired ? "EXPIRED" : "EXPIRING"} ({new Date(a.expiryDate).toLocaleDateString()})
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      ) : tab === "calendar" ? (
        <div className="space-y-4">
          <Card className="p-4 flex flex-wrap items-end justify-between gap-3">
            <div className="flex gap-1.5">
              {[
                ["day", "Daily"],
                ["week", "Weekly"],
                ["month", "Monthly"],
              ].map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setCalendarMode(m)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    calendarMode === m ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-3">
              <Select
                label="Filter Driver"
                value={calendarFilter.driverId}
                onChange={(e) => setCalendarFilter((p) => ({ ...p, driverId: e.target.value }))}
              >
                <option value="">All Drivers</option>
                {(calendar.drivers || []).map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.userId?.fullName || d.licenceNumber}
                  </option>
                ))}
              </Select>
              <Select
                label="Filter Vehicle"
                value={calendarFilter.vehicleId}
                onChange={(e) => setCalendarFilter((p) => ({ ...p, vehicleId: e.target.value }))}
              >
                <option value="">All Vehicles</option>
                {(calendar.vehicles || []).map((v) => (
                  <option key={v._id} value={v._id}>
                    {v.brand} {v.model} ({v.registrationNumber})
                  </option>
                ))}
              </Select>
            </div>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5 space-y-3">
              <h2 className="font-bold text-slate-900">
                Scheduled Trips &amp; Assignments ({calendar.bookings?.length || 0})
              </h2>
              {!calendar.bookings?.length ? (
                <p className="text-xs text-slate-500">No active trips scheduled in this window.</p>
              ) : (
                <div className="space-y-2">
                  {calendar.bookings.map((b) => (
                    <div key={b._id} className="rounded-lg border border-slate-200 p-3 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-teal-700">{b.bookingReference}</span>
                        <Badge tone="teal">{b.bookingStatus}</Badge>
                      </div>
                      <p className="font-semibold text-slate-900">{b.vehicleSnapshot?.vehicleName}</p>
                      <p className="text-slate-600">
                        {formatDateTime(b.startAt)} → {formatDateTime(b.endAt)}
                      </p>
                      <p className="text-slate-500">
                        Driver: {b.driverId?.licenceNumber || "Unassigned"}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-5 space-y-3">
              <h2 className="font-bold text-slate-900">
                Vehicle Availability &amp; Maintenance Blocks ({calendar.vehicleBlocks?.length || 0})
              </h2>
              {!calendar.vehicleBlocks?.length ? (
                <p className="text-xs text-slate-500">No maintenance or availability blocks in this window.</p>
              ) : (
                <div className="space-y-2">
                  {calendar.vehicleBlocks.map((blk) => (
                    <div key={blk._id} className="rounded-lg border border-slate-200 p-3 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900">
                          {blk.vehicleId?.brand} {blk.vehicleId?.model} ({blk.vehicleId?.registrationNumber})
                        </span>
                        <Badge tone={blk.status === "MAINTENANCE" ? "rose" : "amber"}>
                          {blk.recordType} • {blk.status}
                        </Badge>
                      </div>
                      <p className="text-slate-600">
                        {formatDateTime(blk.startAt)} → {formatDateTime(blk.endAt)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      ) : suppliers.length === 0 ? (
        <EmptyState title="No suppliers registered" />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Business</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">City</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {suppliers.map((s) => (
                <tr key={s._id}>
                  <td className="px-4 py-3 font-medium">{s.businessName}</td>
                  <td className="px-4 py-3 text-xs">{s.supplierType}</td>
                  <td className="px-4 py-3">{s.city}</td>
                  <td className="px-4 py-3">
                    <Badge tone="teal">{s.verificationStatus}</Badge>
                  </td>
                  <td className="px-4 py-3 flex gap-2">
                    {canVerifySuppliers && s.verificationStatus !== "APPROVED" && (
                      <Button
                        size="sm"
                        onClick={() => handleVerifySupplier(s._id, "APPROVED")}
                      >
                        Approve
                      </Button>
                    )}
                    {canVerifySuppliers && s.verificationStatus !== "SUSPENDED" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleVerifySupplier(s._id, "SUSPENDED")}
                      >
                        Suspend
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal
        isOpen={driverModalOpen}
        onClose={() => setDriverModalOpen(false)}
        title="Add Driver to Centralized Fleet"
      >
        <form onSubmit={handleCreateDriver} className="space-y-3">
          <Input
            label="Full Name"
            required
            value={driverForm.fullName}
            onChange={(e) => setDriverForm({ ...driverForm, fullName: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Email"
              type="email"
              required
              value={driverForm.email}
              onChange={(e) => setDriverForm({ ...driverForm, email: e.target.value })}
            />
            <Input
              label="Phone"
              required
              value={driverForm.phone}
              onChange={(e) => setDriverForm({ ...driverForm, phone: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Driving Licence Number"
              required
              value={driverForm.licenceNumber}
              onChange={(e) => setDriverForm({ ...driverForm, licenceNumber: e.target.value })}
            />
            <Input
              label="Issuing State"
              value={driverForm.licenceIssuingState}
              onChange={(e) => setDriverForm({ ...driverForm, licenceIssuingState: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Licence Expiry Date"
              type="date"
              required
              value={driverForm.licenceExpiryDate}
              onChange={(e) => setDriverForm({ ...driverForm, licenceExpiryDate: e.target.value })}
            />
            <Input
              label="Experience (Years)"
              type="number"
              min="0"
              value={driverForm.experienceYears}
              onChange={(e) => setDriverForm({ ...driverForm, experienceYears: e.target.value })}
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={driverForm.verifyImmediately}
              onChange={(e) => setDriverForm({ ...driverForm, verifyImmediately: e.target.checked })}
            />
            Mark driver as VERIFIED &amp; AVAILABLE immediately
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDriverModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingDriver}>
              {savingDriver ? "Creating..." : "Create Driver"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={b2bCommModal.open}
        onClose={() => setB2bCommModal((p) => ({ ...p, open: false }))}
        title={`Set B2B Commission — ${b2bCommModal.vehicle?.brand || ""} ${b2bCommModal.vehicle?.model || ""}`}
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await adminService.updateVehicleB2BCommission(b2bCommModal.vehicle._id, {
                commissionType: b2bCommModal.commissionType,
                commissionValue: Number(b2bCommModal.commissionValue || 0),
              });
              toast.success("Vehicle B2B commission updated");
              setB2bCommModal((p) => ({ ...p, open: false }));
              loadTab();
            } catch (err) {
              toast.error(extractApiError(err, "Failed to update vehicle commission"));
            }
          }}
          className="space-y-3"
        >
          <Select
            label="Commission Type"
            value={b2bCommModal.commissionType}
            onChange={(e) => setB2bCommModal((p) => ({ ...p, commissionType: e.target.value }))}
          >
            <option value="PERCENTAGE">Percentage (%)</option>
            <option value="FLAT">Flat Amount (₹)</option>
          </Select>
          <Input
            label="Commission Value"
            type="number"
            min="0"
            step="0.01"
            value={b2bCommModal.commissionValue}
            onChange={(e) => setB2bCommModal((p) => ({ ...p, commissionValue: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setB2bCommModal((p) => ({ ...p, open: false }))}>
              Cancel
            </Button>
            <Button type="submit">Save Commission</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
