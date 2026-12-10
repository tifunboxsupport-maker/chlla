import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, MapPin, Plus, Trash2 } from "lucide-react";
import Button from "../common/Button";
import adminService from "../../services/admin.service";

export default function AdminTourItineraryBuilder({ days = [], onChange }) {
  const [sightseeing, setSightseeing] = useState([]);
  const [cities, setCities] = useState([]);
  const [selectedCity, setSelectedCity] = useState("Varanasi");

  useEffect(() => {
    adminService
      .listSightseeing({ isActive: true })
      .then((data) => {
        setSightseeing(data.locations || []);
        setCities(data.cities || []);
        if (data.cities?.length && !data.cities.includes("Varanasi")) {
          setSelectedCity(data.cities[0]);
        }
      })
      .catch(() => {});
  }, []);

  const updateDay = (idx, patch) => {
    onChange(days.map((d, i) => (i === idx ? { ...d, ...patch } : d)));
  };

  const addDay = () => {
    onChange([
      ...days,
      {
        dayNumber: days.length + 1,
        title: `Day ${days.length + 1} – Sightseeing & Stay`,
        description: "",
        approximateTimings: "",
        activityItems: [],
        activities: [],
        sightseeingIds: [],
        sightseeingPlaces: [],
        inclusions: [],
        exclusions: [],
        images: [],
        specialInstructions: "",
      },
    ]);
  };

  const removeDay = (idx) => {
    const next = days
      .filter((_, i) => i !== idx)
      .map((d, i) => ({ ...d, dayNumber: i + 1 }));
    onChange(next);
  };

  const moveDay = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= days.length) return;
    const copy = [...days];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    onChange(copy.map((d, i) => ({ ...d, dayNumber: i + 1 })));
  };

  const addActivity = (dayIdx) => {
    const day = days[dayIdx];
    const items = [...(day.activityItems || []), { title: "", time: "", description: "" }];
    updateDay(dayIdx, { activityItems: items });
  };

  const updateActivity = (dayIdx, actIdx, patch) => {
    const day = days[dayIdx];
    const items = (day.activityItems || []).map((a, i) => (i === actIdx ? { ...a, ...patch } : a));
    updateDay(dayIdx, {
      activityItems: items,
      activities: items.map((a) => (a.time ? `${a.time} – ${a.title}` : a.title)).filter(Boolean),
    });
  };

  const removeActivity = (dayIdx, actIdx) => {
    const day = days[dayIdx];
    const items = (day.activityItems || []).filter((_, i) => i !== actIdx);
    updateDay(dayIdx, {
      activityItems: items,
      activities: items.map((a) => (a.time ? `${a.time} – ${a.title}` : a.title)).filter(Boolean),
    });
  };

  const moveActivity = (dayIdx, actIdx, dir) => {
    const day = days[dayIdx];
    const items = [...(day.activityItems || [])];
    const target = actIdx + dir;
    if (target < 0 || target >= items.length) return;
    [items[actIdx], items[target]] = [items[target], items[actIdx]];
    updateDay(dayIdx, {
      activityItems: items,
      activities: items.map((a) => (a.time ? `${a.time} – ${a.title}` : a.title)).filter(Boolean),
    });
  };

  const toggleSightseeing = (dayIdx, place) => {
    const day = days[dayIdx];
    const currentIds = (day.sightseeingIds || []).map((s) => String(s._id || s));
    const currentNames = day.sightseeingPlaces || [];
    const exists = currentIds.includes(String(place._id));
    if (exists) {
      updateDay(dayIdx, {
        sightseeingIds: currentIds.filter((id) => id !== String(place._id)),
        sightseeingPlaces: currentNames.filter((n) => n !== place.name),
      });
    } else {
      updateDay(dayIdx, {
        sightseeingIds: [...currentIds, place._id],
        sightseeingPlaces: [...currentNames, place.name],
      });
    }
  };

  const cityPlaces = sightseeing.filter((s) => !selectedCity || s.city === selectedCity);

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
            Day-Wise Tour Itinerary ({days.length} Days)
          </p>
          <p className="text-[11px] text-slate-500">
            Add unlimited days, activities with optional timings, day images, and reusable sightseeing places.
          </p>
        </div>
        <Button type="button" size="sm" onClick={addDay}>
          <Plus className="mr-1 h-3.5 w-3.5" /> Add Day
        </Button>
      </div>

      {days.map((day, idx) => (
        <div key={idx} className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
              Day {idx + 1}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => moveDay(idx, -1)}
                disabled={idx === 0}
                className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                title="Move Day Up"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => moveDay(idx, 1)}
                disabled={idx === days.length - 1}
                className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                title="Move Day Down"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => removeDay(idx)}
                className="rounded p-1 text-rose-500 hover:bg-rose-50"
                title="Delete Day"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <input
              type="text"
              placeholder="Day Title (e.g., Varanasi Arrival & Ganga Aarti)"
              value={day.title || ""}
              onChange={(e) => updateDay(idx, { title: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
            />
            <input
              type="text"
              placeholder="Approx Timings (e.g., 08:00 AM – 08:00 PM)"
              value={day.approximateTimings || ""}
              onChange={(e) => updateDay(idx, { approximateTimings: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
            />
          </div>

          <textarea
            rows={2}
            placeholder="Day description & overview..."
            value={day.description || ""}
            onChange={(e) => updateDay(idx, { description: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
          />

          {/* Activities */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-600">Activities</span>
              <button
                type="button"
                onClick={() => addActivity(idx)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline"
              >
                <Plus className="h-3 w-3" /> Add Activity
              </button>
            </div>
            {(day.activityItems || []).map((act, actIdx) => (
              <div key={actIdx} className="flex flex-wrap items-center gap-1.5">
                <input
                  type="text"
                  placeholder="Time (opt)"
                  value={act.time || ""}
                  onChange={(e) => updateActivity(idx, actIdx, { time: e.target.value })}
                  className="w-24 rounded border border-slate-300 px-2 py-1 text-xs"
                />
                <input
                  type="text"
                  placeholder="Activity title..."
                  value={act.title || ""}
                  onChange={(e) => updateActivity(idx, actIdx, { title: e.target.value })}
                  className="min-w-[160px] flex-1 rounded border border-slate-300 px-2 py-1 text-xs"
                />
                <button
                  type="button"
                  onClick={() => moveActivity(idx, actIdx, -1)}
                  className="rounded p-1 text-slate-400 hover:text-slate-700"
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => moveActivity(idx, actIdx, 1)}
                  className="rounded p-1 text-slate-400 hover:text-slate-700"
                >
                  <ArrowDown className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => removeActivity(idx, actIdx)}
                  className="rounded p-1 text-rose-500 hover:text-rose-700"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>

          {/* Sightseeing Picker */}
          {sightseeing.length > 0 && (
            <div className="rounded-lg bg-slate-50 p-2">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-700">
                  <MapPin className="h-3 w-3 text-emerald-600" /> Sightseeing Locations
                </span>
                <select
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px]"
                >
                  {cities.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
                {cityPlaces.map((place) => {
                  const selected = (day.sightseeingIds || []).some(
                    (id) => String(id._id || id) === String(place._id)
                  );
                  return (
                    <button
                      key={place._id}
                      type="button"
                      onClick={() => toggleSightseeing(idx, place)}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                        selected
                          ? "bg-emerald-600 text-white"
                          : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {selected ? "✓ " : "+ "}
                      {place.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Day Image & Notes */}
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              type="text"
              placeholder="Day Image URL (optional)"
              value={(day.images && day.images[0]) || ""}
              onChange={(e) =>
                updateDay(idx, { images: e.target.value ? [e.target.value] : [] })
              }
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
            />
            <input
              type="text"
              placeholder="Notes / Inclusions (e.g., Breakfast & Ganga Aarti included)"
              value={day.specialInstructions || ""}
              onChange={(e) => updateDay(idx, { specialInstructions: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
            />
          </div>
        </div>
      ))}
    </div>
  );
}
