import { useCallback, useEffect, useState } from "react";
import { Edit2, Plus, Sliders, Trash2 } from "lucide-react";
import Badge from "../common/Badge";
import Button from "../common/Button";
import Card from "../common/Card";
import Input from "../common/Input";
import Modal from "../common/Modal";
import Select from "../common/Select";
import { EmptyState, LoadingState } from "../common/StateViews";
import { useToast } from "../../context/ToastContext";
import adminService from "../../services/admin.service";
import { extractApiError, formatCurrency } from "../../utils/formatters";

const PRICING_UNITS = [
  { value: "PER_BOOKING", label: "Per Booking" },
  { value: "PER_PERSON", label: "Per Person" },
  { value: "PER_ROOM", label: "Per Room" },
  { value: "PER_VEHICLE", label: "Per Vehicle" },
  { value: "PER_DAY", label: "Per Day" },
];

const UNIT_BADGE = {
  PER_BOOKING: "per booking",
  PER_PERSON: "per person",
  PER_ROOM: "per room",
  PER_VEHICLE: "per vehicle",
  PER_DAY: "per day",
};

export default function AdminTourAddonsTab({ tours = [] }) {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [addons, setAddons] = useState([]);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [catModal, setCatModal] = useState({
    open: false,
    editingId: null,
    name: "",
    description: "",
    displayOrder: "0",
    isActive: true,
  });

  const EMPTY_ADDON = {
    open: false,
    editingId: null,
    categoryId: "",
    name: "",
    displayName: "",
    code: "",
    description: "",
    defaultPrice: "0",
    pricingUnit: "PER_BOOKING",
    maxQuantity: "10",
    allowQuantity: true,
    scope: "GLOBAL",
    tourPackageIds: [],
    displayOrder: "0",
    isActive: true,
  };
  const [addonModal, setAddonModal] = useState(EMPTY_ADDON);

  const [overrideModal, setOverrideModal] = useState({
    open: false,
    addon: null,
    tourPackageId: "",
    price: "",
    maxQuantity: "",
    isEnabled: true,
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cats, list] = await Promise.all([
        adminService.listAddonCategories(),
        adminService.listTourAddons(),
      ]);
      setCategories(cats || []);
      setAddons(list || []);
    } catch (err) {
      showToast(extractApiError(err, "Failed to load add-ons"), "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        name: catModal.name,
        description: catModal.description,
        displayOrder: Number(catModal.displayOrder || 0),
        isActive: catModal.isActive,
      };
      if (catModal.editingId) {
        await adminService.updateAddonCategory(catModal.editingId, payload);
        showToast("Add-on category updated", "success");
      } else {
        await adminService.createAddonCategory(payload);
        showToast("Add-on category created", "success");
      }
      setCatModal({ open: false, editingId: null, name: "", description: "", displayOrder: "0", isActive: true });
      loadAll();
    } catch (err) {
      showToast(extractApiError(err, "Failed to save category"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCategory = async (id) => {
    try {
      await adminService.deleteAddonCategory(id);
      showToast("Category deleted", "success");
      loadAll();
    } catch (err) {
      showToast(extractApiError(err, "Cannot delete category"), "error");
    }
  };

  const handleSaveAddon = async (e) => {
    e.preventDefault();
    if (!addonModal.categoryId) {
      showToast("Select an add-on category", "error");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        categoryId: addonModal.categoryId,
        name: addonModal.name,
        displayName: addonModal.displayName || addonModal.name,
        ...(addonModal.code.trim() ? { code: addonModal.code.trim().toUpperCase() } : {}),
        description: addonModal.description,
        defaultPrice: Number(addonModal.defaultPrice || 0),
        pricingUnit: addonModal.pricingUnit,
        maxQuantity: Number(addonModal.maxQuantity || 1),
        allowQuantity: Boolean(addonModal.allowQuantity),
        scope: addonModal.scope,
        tourPackageIds: addonModal.scope === "TOUR_SPECIFIC" ? addonModal.tourPackageIds : [],
        displayOrder: Number(addonModal.displayOrder || 0),
        isActive: Boolean(addonModal.isActive),
      };
      if (addonModal.editingId) {
        await adminService.updateTourAddon(addonModal.editingId, payload);
        showToast("Add-on updated", "success");
      } else {
        await adminService.createTourAddon(payload);
        showToast("Add-on created", "success");
      }
      setAddonModal(EMPTY_ADDON);
      loadAll();
    } catch (err) {
      showToast(extractApiError(err, "Failed to save add-on"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleAddonActive = async (addon) => {
    try {
      await adminService.updateTourAddon(addon._id, { isActive: !addon.isActive });
      showToast(`${addon.displayName || addon.name} ${addon.isActive ? "disabled" : "enabled"}`, "success");
      loadAll();
    } catch (err) {
      showToast(extractApiError(err, "Failed to update add-on status"), "error");
    }
  };

  const handleDeleteAddon = async (id) => {
    try {
      await adminService.deleteTourAddon(id);
      showToast("Add-on deleted", "success");
      loadAll();
    } catch (err) {
      showToast(extractApiError(err, "Failed to delete add-on"), "error");
    }
  };

  const handleSaveOverride = async (e) => {
    e.preventDefault();
    if (!overrideModal.addon || !overrideModal.tourPackageId) return;
    setSubmitting(true);
    try {
      const existing = (overrideModal.addon.tourOverrides || []).filter(
        (ov) => String(ov.tourPackageId) !== String(overrideModal.tourPackageId)
      );
      existing.push({
        tourPackageId: overrideModal.tourPackageId,
        price: overrideModal.price === "" ? null : Number(overrideModal.price),
        maxQuantity: overrideModal.maxQuantity === "" ? null : Number(overrideModal.maxQuantity),
        isEnabled: overrideModal.isEnabled,
      });
      await adminService.updateTourAddon(overrideModal.addon._id, {
        tourOverrides: existing,
      });
      showToast("Package-specific pricing override saved", "success");
      setOverrideModal({ open: false, addon: null, tourPackageId: "", price: "", maxQuantity: "", isEnabled: true });
      loadAll();
    } catch (err) {
      showToast(extractApiError(err, "Failed to save override"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveOverride = async (addon, tourId) => {
    try {
      const next = (addon.tourOverrides || []).filter(
        (ov) => String(ov.tourPackageId) !== String(tourId)
      );
      await adminService.updateTourAddon(addon._id, { tourOverrides: next });
      showToast("Override removed", "success");
      loadAll();
    } catch (err) {
      showToast(extractApiError(err, "Failed to remove override"), "error");
    }
  };

  if (loading) return <LoadingState message="Loading tour add-ons and pricing..." />;

  const filteredAddons = selectedCategoryFilter
    ? addons.filter((a) => (a.categoryId?._id || a.categoryId) === selectedCategoryFilter)
    : addons;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Tour Add-ons & Dynamic Pricing</h2>
          <p className="text-sm text-slate-600">
            Configure optional services, pricing units, max quantities, and package-specific price overrides.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              setCatModal({
                open: true,
                editingId: null,
                name: "",
                description: "",
                displayOrder: String(categories.length + 1),
                isActive: true,
              })
            }
          >
            <Plus className="mr-1 h-4 w-4" /> Add Category
          </Button>
          <Button
            size="sm"
            onClick={() =>
              setAddonModal({
                ...EMPTY_ADDON,
                open: true,
                categoryId: categories[0]?._id || "",
                displayOrder: String(addons.length + 1),
              })
            }
          >
            <Plus className="mr-1 h-4 w-4" /> Add Service / Add-on
          </Button>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedCategoryFilter("")}
          className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
            !selectedCategoryFilter
              ? "bg-emerald-600 text-white"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          All Categories ({addons.length})
        </button>
        {categories.map((cat) => (
          <div key={cat._id} className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white pr-1">
            <button
              type="button"
              onClick={() => setSelectedCategoryFilter(cat._id)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                selectedCategoryFilter === cat._id
                  ? "bg-emerald-600 text-white"
                  : "text-slate-700 hover:bg-slate-50"
              }`}
            >
              {cat.name}
            </button>
            <button
              type="button"
              title="Edit Category"
              onClick={() =>
                setCatModal({
                  open: true,
                  editingId: cat._id,
                  name: cat.name,
                  description: cat.description || "",
                  displayOrder: String(cat.displayOrder || 0),
                  isActive: cat.isActive !== false,
                })
              }
              className="rounded-full p-1 text-slate-400 hover:text-slate-700"
            >
              <Edit2 className="h-3 w-3" />
            </button>
            <button
              type="button"
              title="Delete Category"
              onClick={() => handleDeleteCategory(cat._id)}
              className="rounded-full p-1 text-slate-400 hover:text-rose-600"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>

      {filteredAddons.length === 0 ? (
        <EmptyState
          title="No add-ons found"
          description="Create add-on services to let customers customize their tour packages."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredAddons.map((addon) => (
            <Card key={addon._id} className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-slate-900">
                      {addon.displayName || addon.name}
                    </h3>
                    <Badge tone={addon.isActive ? "emerald" : "slate"}>
                      {addon.isActive ? "Active" : "Disabled"}
                    </Badge>
                    <Badge tone={addon.scope === "GLOBAL" ? "teal" : "amber"}>
                      {addon.scope === "GLOBAL" ? "Global" : "Tour Specific"}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {addon.categoryId?.name || "Uncategorized"} • Code: {addon.code} • Order: {addon.displayOrder}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-base font-bold text-emerald-700">
                    +{formatCurrency(addon.defaultPrice)}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500">
                    {UNIT_BADGE[addon.pricingUnit] || addon.pricingUnit}
                  </p>
                </div>
              </div>

              {addon.description && (
                <p className="text-xs text-slate-600">{addon.description}</p>
              )}

              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span>Max Qty: <strong>{addon.maxQuantity}</strong></span>
                <span>•</span>
                <span>Control: <strong>{addon.allowQuantity ? "Quantity Stepper" : "Checkbox"}</strong></span>
              </div>

              {/* Package-specific overrides summary */}
              {(addon.tourOverrides || []).length > 0 && (
                <div className="rounded-lg bg-slate-50 p-2.5 text-xs">
                  <p className="mb-1 font-semibold text-slate-700">Package Overrides:</p>
                  <div className="space-y-1">
                    {addon.tourOverrides.map((ov) => {
                      const matchedTour = tours.find((t) => String(t._id) === String(ov.tourPackageId));
                      return (
                        <div key={ov.tourPackageId} className="flex items-center justify-between gap-2">
                          <span className="truncate text-slate-700">
                            {matchedTour?.name || ov.tourPackageId}:{" "}
                            {ov.isEnabled === false ? (
                              <span className="text-rose-600">Disabled</span>
                            ) : (
                              <span className="font-semibold text-emerald-700">
                                {ov.price !== null && ov.price !== undefined
                                  ? formatCurrency(ov.price)
                                  : "Default"}
                              </span>
                            )}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveOverride(addon, ov.tourPackageId)}
                            className="text-rose-500 hover:text-rose-700"
                          >
                            Remove
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setAddonModal({
                      open: true,
                      editingId: addon._id,
                      categoryId: addon.categoryId?._id || addon.categoryId || "",
                      name: addon.name,
                      displayName: addon.displayName || addon.name,
                      code: addon.code,
                      description: addon.description || "",
                      defaultPrice: String(addon.defaultPrice ?? 0),
                      pricingUnit: addon.pricingUnit || "PER_BOOKING",
                      maxQuantity: String(addon.maxQuantity ?? 10),
                      allowQuantity: addon.allowQuantity !== false,
                      scope: addon.scope || "GLOBAL",
                      tourPackageIds: (addon.tourPackageIds || []).map((t) => t._id || t),
                      displayOrder: String(addon.displayOrder ?? 0),
                      isActive: addon.isActive !== false,
                    })
                  }
                >
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setOverrideModal({
                      open: true,
                      addon,
                      tourPackageId: tours[0]?._id || "",
                      price: String(addon.defaultPrice ?? 0),
                      maxQuantity: String(addon.maxQuantity ?? 10),
                      isEnabled: true,
                    })
                  }
                >
                  <Sliders className="mr-1 h-3.5 w-3.5" /> Tour Price Override
                </Button>
                <Button
                  size="sm"
                  variant={addon.isActive ? "outline" : "primary"}
                  onClick={() => handleToggleAddonActive(addon)}
                >
                  {addon.isActive ? "Disable" : "Enable"}
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => handleDeleteAddon(addon._id)}
                >
                  Delete
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add-on Category Modal */}
      <Modal
        isOpen={catModal.open}
        onClose={() => setCatModal({ open: false, editingId: null, name: "", description: "", displayOrder: "0", isActive: true })}
        title={catModal.editingId ? "Edit Add-on Category" : "New Add-on Category"}
      >
        <form onSubmit={handleSaveCategory} className="space-y-3">
          <Input
            label="Category Name"
            required
            value={catModal.name}
            onChange={(e) => setCatModal((p) => ({ ...p, name: e.target.value }))}
          />
          <Input
            label="Description"
            value={catModal.description}
            onChange={(e) => setCatModal((p) => ({ ...p, description: e.target.value }))}
          />
          <Input
            label="Display Order"
            type="number"
            value={catModal.displayOrder}
            onChange={(e) => setCatModal((p) => ({ ...p, displayOrder: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCatModal((p) => ({ ...p, open: false }))}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : "Save Category"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add-on Service Modal */}
      <Modal
        isOpen={addonModal.open}
        onClose={() => setAddonModal(EMPTY_ADDON)}
        title={addonModal.editingId ? "Edit Tour Add-on" : "Create Tour Add-on"}
      >
        <form onSubmit={handleSaveAddon} className="max-h-[75vh] space-y-3 overflow-y-auto pr-1">
          <Select
            label="Category"
            value={addonModal.categoryId}
            onChange={(e) => setAddonModal((p) => ({ ...p, categoryId: e.target.value }))}
            options={categories.map((c) => ({ value: c._id, label: c.name }))}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Internal Name"
              required
              value={addonModal.name}
              onChange={(e) => setAddonModal((p) => ({ ...p, name: e.target.value }))}
            />
            <Input
              label="Display Name (Customer)"
              required
              value={addonModal.displayName}
              onChange={(e) => setAddonModal((p) => ({ ...p, displayName: e.target.value }))}
            />
          </div>
          <Input
            label="Description"
            value={addonModal.description}
            onChange={(e) => setAddonModal((p) => ({ ...p, description: e.target.value }))}
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Input
              label="Default Price (₹)"
              type="number"
              min="0"
              required
              value={addonModal.defaultPrice}
              onChange={(e) => setAddonModal((p) => ({ ...p, defaultPrice: e.target.value }))}
            />
            <Select
              label="Pricing Unit"
              value={addonModal.pricingUnit}
              onChange={(e) => setAddonModal((p) => ({ ...p, pricingUnit: e.target.value }))}
              options={PRICING_UNITS}
            />
            <Input
              label="Max Quantity"
              type="number"
              min="1"
              value={addonModal.maxQuantity}
              onChange={(e) => setAddonModal((p) => ({ ...p, maxQuantity: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Availability Scope"
              value={addonModal.scope}
              onChange={(e) => setAddonModal((p) => ({ ...p, scope: e.target.value }))}
              options={[
                { value: "GLOBAL", label: "Global (All Tours)" },
                { value: "TOUR_SPECIFIC", label: "Specific Tours Only" },
              ]}
            />
            <Input
              label="Display Order"
              type="number"
              value={addonModal.displayOrder}
              onChange={(e) => setAddonModal((p) => ({ ...p, displayOrder: e.target.value }))}
            />
          </div>

          {addonModal.scope === "TOUR_SPECIFIC" && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Assign to Tour Packages
              </label>
              <div className="max-h-36 space-y-1 overflow-y-auto rounded-lg border border-slate-200 p-2">
                {tours.map((t) => {
                  const checked = addonModal.tourPackageIds.includes(t._id);
                  return (
                    <label key={t._id} className="flex items-center gap-2 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setAddonModal((p) => ({
                            ...p,
                            tourPackageIds: e.target.checked
                              ? [...p.tourPackageIds, t._id]
                              : p.tourPackageIds.filter((id) => id !== t._id),
                          }))
                        }
                      />
                      {t.name}
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={addonModal.allowQuantity}
                onChange={(e) => setAddonModal((p) => ({ ...p, allowQuantity: e.target.checked }))}
              />
              Allow Quantity Selection
            </label>
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={addonModal.isActive}
                onChange={(e) => setAddonModal((p) => ({ ...p, isActive: e.target.checked }))}
              />
              Active (Visible to customers)
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAddonModal(EMPTY_ADDON)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : "Save Add-on"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Package Override Modal */}
      <Modal
        isOpen={overrideModal.open}
        onClose={() => setOverrideModal({ open: false, addon: null, tourPackageId: "", price: "", maxQuantity: "", isEnabled: true })}
        title={`Package Override: ${overrideModal.addon?.displayName || overrideModal.addon?.name || ""}`}
      >
        <form onSubmit={handleSaveOverride} className="space-y-3">
          <Select
            label="Tour Package"
            value={overrideModal.tourPackageId}
            onChange={(e) => setOverrideModal((p) => ({ ...p, tourPackageId: e.target.value }))}
            options={tours.map((t) => ({ value: t._id, label: t.name }))}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Package-Specific Price (₹)"
              type="number"
              min="0"
              value={overrideModal.price}
              onChange={(e) => setOverrideModal((p) => ({ ...p, price: e.target.value }))}
            />
            <Input
              label="Max Quantity Override"
              type="number"
              min="1"
              value={overrideModal.maxQuantity}
              onChange={(e) => setOverrideModal((p) => ({ ...p, maxQuantity: e.target.value }))}
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={overrideModal.isEnabled}
              onChange={(e) => setOverrideModal((p) => ({ ...p, isEnabled: e.target.checked }))}
            />
            Enable this add-on for selected package
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOverrideModal((p) => ({ ...p, open: false }))}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : "Save Override"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
