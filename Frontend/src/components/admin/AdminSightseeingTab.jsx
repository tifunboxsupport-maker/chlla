import { useCallback, useEffect, useState } from "react";
import { MapPin, Plus, Trash2 } from "lucide-react";
import Badge from "../common/Badge";
import Button from "../common/Button";
import Card from "../common/Card";
import Input from "../common/Input";
import Modal from "../common/Modal";
import Select from "../common/Select";
import { EmptyState, LoadingState } from "../common/StateViews";
import { useToast } from "../../context/ToastContext";
import { useDebouncedValue } from "../../hooks/useDebounce";
import adminService from "../../services/admin.service";
import { extractApiError } from "../../utils/formatters";

const SIGHTSEEING_CATEGORIES = [
  "TEMPLE",
  "GHAT",
  "HERITAGE",
  "MUSEUM",
  "NATURE",
  "WILDLIFE",
  "SPIRITUAL",
  "MARKET",
  "OTHER",
];

export default function AdminSightseeingTab() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [locations, setLocations] = useState([]);
  const [cities, setCities] = useState([]);
  const [cityFilter, setCityFilter] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 350);
  const [submitting, setSubmitting] = useState(false);

  const EMPTY_MODAL = {
    open: false,
    editingId: null,
    city: "Varanasi",
    state: "Uttar Pradesh",
    name: "",
    category: "TEMPLE",
    defaultDuration: "1-2 hrs",
    bestTimeToVisit: "Morning",
    shortDescription: "",
    imageUrl: "",
    isActive: true,
  };
  const [modal, setModal] = useState(EMPTY_MODAL);

  const loadLocations = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminService.listSightseeing({
        ...(cityFilter ? { city: cityFilter } : {}),
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
      });
      setLocations(data.locations || []);
      setCities(data.cities || []);
    } catch (err) {
      showToast(extractApiError(err, "Failed to load sightseeing database"), "error");
    } finally {
      setLoading(false);
    }
  }, [cityFilter, debouncedSearch, showToast]);

  useEffect(() => {
    loadLocations();
  }, [loadLocations]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        city: modal.city.trim(),
        state: modal.state.trim() || "Uttar Pradesh",
        name: modal.name.trim(),
        category: modal.category,
        defaultDuration: modal.defaultDuration,
        bestTimeToVisit: modal.bestTimeToVisit,
        shortDescription: modal.shortDescription,
        imageUrl: modal.imageUrl,
        isActive: modal.isActive,
      };
      if (modal.editingId) {
        await adminService.updateSightseeing(modal.editingId, payload);
        showToast("Sightseeing location updated", "success");
      } else {
        await adminService.createSightseeing(payload);
        showToast("Sightseeing location added", "success");
      }
      setModal(EMPTY_MODAL);
      loadLocations();
    } catch (err) {
      showToast(extractApiError(err, "Failed to save sightseeing location"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await adminService.deleteSightseeing(id);
      showToast("Location deleted", "success");
      loadLocations();
    } catch (err) {
      showToast(extractApiError(err, "Failed to delete location"), "error");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Uttar Pradesh Sightseeing Database</h2>
          <p className="text-sm text-slate-600">
            City-wise reusable sightseeing places for building day-wise tour itineraries.
          </p>
        </div>
        <Button size="sm" onClick={() => setModal({ ...EMPTY_MODAL, open: true, city: cityFilter || "Varanasi" })}>
          <Plus className="mr-1 h-4 w-4" /> Add Sightseeing Place
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Select
          label="Filter by City"
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          options={[
            { value: "", label: `All Cities (${cities.length})` },
            ...cities.map((c) => ({ value: c, label: c })),
          ]}
        />
        <div className="sm:col-span-2">
          <Input
            label="Search Sightseeing"
            placeholder="Search temple, ghat, fort, park..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading sightseeing locations..." />
      ) : locations.length === 0 ? (
        <EmptyState title="No sightseeing places found" description="Add a sightseeing location or clear filters." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {locations.map((loc) => (
            <Card key={loc._id} className="space-y-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <MapPin className="h-3.5 w-3.5" /> {loc.city}
                  </p>
                  <h3 className="font-semibold text-slate-900">{loc.name}</h3>
                </div>
                <Badge tone={loc.isActive ? "emerald" : "slate"}>{loc.category}</Badge>
              </div>
              <p className="text-xs text-slate-500">
                Duration: {loc.defaultDuration || "1-2 hrs"}
                {loc.bestTimeToVisit ? ` • Best: ${loc.bestTimeToVisit}` : ""}
              </p>
              {loc.shortDescription && (
                <p className="line-clamp-2 text-xs text-slate-600">{loc.shortDescription}</p>
              )}
              <div className="flex gap-2 pt-1">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setModal({
                      open: true,
                      editingId: loc._id,
                      city: loc.city,
                      state: loc.state || "Uttar Pradesh",
                      name: loc.name,
                      category: loc.category || "TEMPLE",
                      defaultDuration: loc.defaultDuration || "1-2 hrs",
                      bestTimeToVisit: loc.bestTimeToVisit || "",
                      shortDescription: loc.shortDescription || "",
                      imageUrl: loc.imageUrl || "",
                      isActive: loc.isActive !== false,
                    })
                  }
                >
                  Edit
                </Button>
                <Button size="sm" variant="danger" onClick={() => handleDelete(loc._id)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={modal.open}
        onClose={() => setModal(EMPTY_MODAL)}
        title={modal.editingId ? "Edit Sightseeing Place" : "Add Sightseeing Place"}
      >
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="City"
              required
              value={modal.city}
              onChange={(e) => setModal((p) => ({ ...p, city: e.target.value }))}
            />
            <Input
              label="State"
              value={modal.state}
              onChange={(e) => setModal((p) => ({ ...p, state: e.target.value }))}
            />
          </div>
          <Input
            label="Location Name"
            required
            value={modal.name}
            onChange={(e) => setModal((p) => ({ ...p, name: e.target.value }))}
          />
          <div className="grid grid-cols-3 gap-3">
            <Select
              label="Category"
              value={modal.category}
              onChange={(e) => setModal((p) => ({ ...p, category: e.target.value }))}
              options={SIGHTSEEING_CATEGORIES.map((c) => ({ value: c, label: c }))}
            />
            <Input
              label="Duration"
              value={modal.defaultDuration}
              onChange={(e) => setModal((p) => ({ ...p, defaultDuration: e.target.value }))}
            />
            <Input
              label="Best Time"
              value={modal.bestTimeToVisit}
              onChange={(e) => setModal((p) => ({ ...p, bestTimeToVisit: e.target.value }))}
            />
          </div>
          <Input
            label="Short Description"
            value={modal.shortDescription}
            onChange={(e) => setModal((p) => ({ ...p, shortDescription: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModal(EMPTY_MODAL)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : "Save Location"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
