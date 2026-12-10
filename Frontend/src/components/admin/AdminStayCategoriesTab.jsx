import { useCallback, useEffect, useState } from "react";
import { BedDouble, Building2, Plus, Save, Trash2 } from "lucide-react";
import Badge from "../common/Badge";
import Button from "../common/Button";
import Card from "../common/Card";
import Input from "../common/Input";
import Modal from "../common/Modal";
import Select from "../common/Select";
import { LoadingState } from "../common/StateViews";
import { useToast } from "../../context/ToastContext";
import adminService from "../../services/admin.service";
import { extractApiError, formatCurrency } from "../../utils/formatters";

const PRICING_UNITS = [
  { value: "PER_BOOKING", label: "Per Booking" },
  { value: "PER_PERSON", label: "Per Person" },
  { value: "PER_ROOM", label: "Per Room" },
  { value: "PER_DAY", label: "Per Day" },
];

export default function AdminStayCategoriesTab({ tours = [], onTourUpdated }) {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [accCategories, setAccCategories] = useState([]);
  const [roomCategories, setRoomCategories] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const [accModal, setAccModal] = useState({
    open: false,
    editingId: null,
    name: "",
    description: "",
    defaultPrice: "0",
    pricingUnit: "PER_BOOKING",
    displayOrder: "0",
    isActive: true,
  });

  const [roomModal, setRoomModal] = useState({
    open: false,
    editingId: null,
    name: "",
    description: "",
    maxOccupancy: "2",
    defaultPrice: "0",
    pricingUnit: "PER_ROOM",
    displayOrder: "0",
    isActive: true,
  });

  // Per-tour accommodation & room assignment
  const [selectedTourId, setSelectedTourId] = useState(tours[0]?._id || "");
  const [tourAccRows, setTourAccRows] = useState([]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [accs, rooms] = await Promise.all([
        adminService.listAccommodationCategories(),
        adminService.listRoomCategories(),
      ]);
      setAccCategories(accs || []);
      setRoomCategories(rooms || []);
    } catch (err) {
      showToast(extractApiError(err, "Failed to load stay categories"), "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!selectedTourId && tours.length > 0) {
      setSelectedTourId(tours[0]._id);
    }
  }, [tours, selectedTourId]);

  // Sync tourAccRows whenever selectedTourId or categories change
  useEffect(() => {
    const tour = tours.find((t) => t._id === selectedTourId);
    if (!tour || accCategories.length === 0) return;

    const existingMap = new Map(
      (tour.accommodationOptions || []).map((o) => [String(o.accommodationCategoryId), o])
    );

    const rows = accCategories.map((ac) => {
      const existing = existingMap.get(String(ac._id));
      return {
        accommodationCategoryId: ac._id,
        name: ac.name,
        enabled: existing ? existing.isEnabled !== false : false,
        additionalPrice: String(existing ? existing.additionalPrice ?? ac.defaultPrice ?? 0 : ac.defaultPrice ?? 0),
        pricingUnit: existing?.pricingUnit || ac.pricingUnit || "PER_BOOKING",
        roomCategoryIds: existing?.roomCategoryIds?.length
          ? existing.roomCategoryIds.map(String)
          : roomCategories.slice(0, 4).map((r) => String(r._id)),
        isDefault: Boolean(existing?.isDefault),
      };
    });
    setTourAccRows(rows);
  }, [selectedTourId, tours, accCategories, roomCategories]);

  const handleSaveAcc = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        name: accModal.name,
        description: accModal.description,
        defaultPrice: Number(accModal.defaultPrice || 0),
        pricingUnit: accModal.pricingUnit,
        displayOrder: Number(accModal.displayOrder || 0),
        isActive: accModal.isActive,
      };
      if (accModal.editingId) {
        await adminService.updateAccommodationCategory(accModal.editingId, payload);
        showToast("Accommodation category updated", "success");
      } else {
        await adminService.createAccommodationCategory(payload);
        showToast("Accommodation category created", "success");
      }
      setAccModal((p) => ({ ...p, open: false }));
      loadAll();
    } catch (err) {
      showToast(extractApiError(err, "Failed to save accommodation category"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveRoom = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        name: roomModal.name,
        description: roomModal.description,
        maxOccupancy: Number(roomModal.maxOccupancy || 2),
        defaultPrice: Number(roomModal.defaultPrice || 0),
        pricingUnit: roomModal.pricingUnit,
        displayOrder: Number(roomModal.displayOrder || 0),
        isActive: roomModal.isActive,
      };
      if (roomModal.editingId) {
        await adminService.updateRoomCategory(roomModal.editingId, payload);
        showToast("Room category updated", "success");
      } else {
        await adminService.createRoomCategory(payload);
        showToast("Room category created", "success");
      }
      setRoomModal((p) => ({ ...p, open: false }));
      loadAll();
    } catch (err) {
      showToast(extractApiError(err, "Failed to save room category"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveTourAssignment = async () => {
    if (!selectedTourId) return;
    setSubmitting(true);
    try {
      const enabledOptions = tourAccRows
        .filter((r) => r.enabled)
        .map((r) => ({
          accommodationCategoryId: r.accommodationCategoryId,
          additionalPrice: Number(r.additionalPrice || 0),
          pricingUnit: r.pricingUnit,
          roomCategoryIds: r.roomCategoryIds,
          isDefault: r.isDefault,
          isEnabled: true,
        }));
      await adminService.updateTourAccommodationOptions(selectedTourId, {
        accommodationOptions: enabledOptions,
      });
      showToast("Tour accommodation options saved", "success");
      onTourUpdated?.();
    } catch (err) {
      showToast(extractApiError(err, "Failed to save tour accommodation options"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState message="Loading accommodation and room categories..." />;

  return (
    <div className="space-y-8">
      {/* Accommodation Categories */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <Building2 className="h-5 w-5 text-emerald-600" /> Accommodation Categories
            </h2>
            <p className="text-xs text-slate-500">
              Manage reusable stay tiers (Dormitory, Dharamshala, Budget, Premium, Luxury, 5-Star, Resorts).
            </p>
          </div>
          <Button
            size="sm"
            onClick={() =>
              setAccModal({
                open: true,
                editingId: null,
                name: "",
                description: "",
                defaultPrice: "0",
                pricingUnit: "PER_BOOKING",
                displayOrder: String(accCategories.length + 1),
                isActive: true,
              })
            }
          >
            <Plus className="mr-1 h-4 w-4" /> Add Stay Category
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {accCategories.map((ac) => (
            <Card key={ac._id} className="space-y-2 p-3.5">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">{ac.name}</h3>
                <Badge tone={ac.isActive ? "emerald" : "slate"}>{ac.isActive ? "Active" : "Off"}</Badge>
              </div>
              <p className="text-sm font-bold text-emerald-700">
                +{formatCurrency(ac.defaultPrice)}{" "}
                <span className="text-[11px] font-normal text-slate-500">
                  ({ac.pricingUnit?.replace("_", " ").toLowerCase()})
                </span>
              </p>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setAccModal({
                      open: true,
                      editingId: ac._id,
                      name: ac.name,
                      description: ac.description || "",
                      defaultPrice: String(ac.defaultPrice ?? 0),
                      pricingUnit: ac.pricingUnit || "PER_BOOKING",
                      displayOrder: String(ac.displayOrder ?? 0),
                      isActive: ac.isActive !== false,
                    })
                  }
                >
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={async () => {
                    await adminService.deleteAccommodationCategory(ac._id);
                    loadAll();
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Room Categories */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <BedDouble className="h-5 w-5 text-emerald-600" /> Room Categories
            </h2>
            <p className="text-xs text-slate-500">
              Standard, Deluxe, Super Deluxe, Executive, Family, Suite, Villa/Cottage, etc.
            </p>
          </div>
          <Button
            size="sm"
            onClick={() =>
              setRoomModal({
                open: true,
                editingId: null,
                name: "",
                description: "",
                maxOccupancy: "2",
                defaultPrice: "0",
                pricingUnit: "PER_ROOM",
                displayOrder: String(roomCategories.length + 1),
                isActive: true,
              })
            }
          >
            <Plus className="mr-1 h-4 w-4" /> Add Room Type
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {roomCategories.map((rc) => (
            <Card key={rc._id} className="space-y-2 p-3.5">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">{rc.name}</h3>
                <Badge tone={rc.isActive ? "emerald" : "slate"}>{rc.maxOccupancy} Pax</Badge>
              </div>
              <p className="text-sm font-bold text-emerald-700">
                +{formatCurrency(rc.defaultPrice)}{" "}
                <span className="text-[11px] font-normal text-slate-500">
                  ({rc.pricingUnit?.replace("_", " ").toLowerCase()})
                </span>
              </p>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setRoomModal({
                      open: true,
                      editingId: rc._id,
                      name: rc.name,
                      description: rc.description || "",
                      maxOccupancy: String(rc.maxOccupancy ?? 2),
                      defaultPrice: String(rc.defaultPrice ?? 0),
                      pricingUnit: rc.pricingUnit || "PER_ROOM",
                      displayOrder: String(rc.displayOrder ?? 0),
                      isActive: rc.isActive !== false,
                    })
                  }
                >
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={async () => {
                    await adminService.deleteRoomCategory(rc._id);
                    loadAll();
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Tour-Wise Accommodation Assignment */}
      {tours.length > 0 && (
        <Card className="space-y-4 p-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-[240px] flex-1">
              <Select
                label="Assign Accommodation & Room Options to Tour Package"
                value={selectedTourId}
                onChange={(e) => setSelectedTourId(e.target.value)}
                options={tours.map((t) => ({ value: t._id, label: t.name }))}
              />
            </div>
            <Button onClick={handleSaveTourAssignment} disabled={submitting}>
              <Save className="mr-1.5 h-4 w-4" /> {submitting ? "Saving..." : "Save Tour Stay Config"}
            </Button>
          </div>
          <p className="text-xs text-slate-500">
            Check the stay tiers available for this tour. If none are checked, all active stay categories are offered with default prices.
          </p>

          <div className="space-y-3">
            {tourAccRows.map((row, idx) => (
              <div
                key={row.accommodationCategoryId}
                className={`rounded-xl border p-3 transition ${
                  row.enabled ? "border-emerald-300 bg-emerald-50/40" : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <input
                      type="checkbox"
                      checked={row.enabled}
                      onChange={(e) =>
                        setTourAccRows((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, enabled: e.target.checked } : r))
                        )
                      }
                    />
                    {row.name}
                  </label>

                  {row.enabled && (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="number"
                        min="0"
                        value={row.additionalPrice}
                        onChange={(e) =>
                          setTourAccRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, additionalPrice: e.target.value } : r))
                          )
                        }
                        className="w-28 rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
                        placeholder="Price (₹)"
                      />
                      <select
                        value={row.pricingUnit}
                        onChange={(e) =>
                          setTourAccRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, pricingUnit: e.target.value } : r))
                          )
                        }
                        className="rounded-lg border border-slate-300 px-2 py-1 text-xs"
                      >
                        {PRICING_UNITS.map((u) => (
                          <option key={u.value} value={u.value}>
                            {u.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {row.enabled && (
                  <div className="mt-2 border-t border-emerald-200/60 pt-2">
                    <p className="mb-1 text-[11px] font-semibold text-slate-600">Allowed Room Types:</p>
                    <div className="flex flex-wrap gap-2">
                      {roomCategories.map((rc) => {
                        const checked = row.roomCategoryIds.includes(String(rc._id));
                        return (
                          <label
                            key={rc._id}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-700"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                setTourAccRows((prev) =>
                                  prev.map((r, i) =>
                                    i === idx
                                      ? {
                                          ...r,
                                          roomCategoryIds: e.target.checked
                                            ? [...r.roomCategoryIds, String(rc._id)]
                                            : r.roomCategoryIds.filter((id) => id !== String(rc._id)),
                                        }
                                      : r
                                  )
                                )
                              }
                            />
                            {rc.name}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Modals */}
      <Modal
        isOpen={accModal.open}
        onClose={() => setAccModal((p) => ({ ...p, open: false }))}
        title={accModal.editingId ? "Edit Accommodation Category" : "New Accommodation Category"}
      >
        <form onSubmit={handleSaveAcc} className="space-y-3">
          <Input
            label="Category Name"
            required
            value={accModal.name}
            onChange={(e) => setAccModal((p) => ({ ...p, name: e.target.value }))}
          />
          <Input
            label="Description"
            value={accModal.description}
            onChange={(e) => setAccModal((p) => ({ ...p, description: e.target.value }))}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Default Additional Price (₹)"
              type="number"
              min="0"
              value={accModal.defaultPrice}
              onChange={(e) => setAccModal((p) => ({ ...p, defaultPrice: e.target.value }))}
            />
            <Select
              label="Pricing Unit"
              value={accModal.pricingUnit}
              onChange={(e) => setAccModal((p) => ({ ...p, pricingUnit: e.target.value }))}
              options={PRICING_UNITS}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAccModal((p) => ({ ...p, open: false }))}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>Save</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={roomModal.open}
        onClose={() => setRoomModal((p) => ({ ...p, open: false }))}
        title={roomModal.editingId ? "Edit Room Category" : "New Room Category"}
      >
        <form onSubmit={handleSaveRoom} className="space-y-3">
          <Input
            label="Room Category Name"
            required
            value={roomModal.name}
            onChange={(e) => setRoomModal((p) => ({ ...p, name: e.target.value }))}
          />
          <div className="grid grid-cols-3 gap-3">
            <Input
              label="Max Occupancy"
              type="number"
              min="1"
              value={roomModal.maxOccupancy}
              onChange={(e) => setRoomModal((p) => ({ ...p, maxOccupancy: e.target.value }))}
            />
            <Input
              label="Default Price (₹)"
              type="number"
              min="0"
              value={roomModal.defaultPrice}
              onChange={(e) => setRoomModal((p) => ({ ...p, defaultPrice: e.target.value }))}
            />
            <Select
              label="Pricing Unit"
              value={roomModal.pricingUnit}
              onChange={(e) => setRoomModal((p) => ({ ...p, pricingUnit: e.target.value }))}
              options={PRICING_UNITS}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setRoomModal((p) => ({ ...p, open: false }))}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>Save</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
