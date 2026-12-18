import { useEffect, useState } from "react";
import { Building2, Hotel, Plus, Sparkles } from "lucide-react";
import adminService from "../../services/admin.service";

const PRICING_UNITS = [
  { value: "PER_BOOKING", label: "Per Booking" },
  { value: "PER_PERSON", label: "Per Person" },
  { value: "PER_ROOM", label: "Per Room" },
  { value: "PER_DAY", label: "Per Day" },
];

export default function AdminTourCustomizationEditor({
  editingTourId = null,
  accommodationOptions = [],
  onChangeAccommodationOptions,
  linkedHotelIds = [],
  onChangeLinkedHotelIds,
  addonOverridesMap = {},
  onChangeAddonOverridesMap,
}) {
  const [accCategories, setAccCategories] = useState([]);
  const [roomCategories, setRoomCategories] = useState([]);
  const [addons, setAddons] = useState([]);
  const [addonCategories, setAddonCategories] = useState([]);
  const [hotels, setHotels] = useState([]);

  const [showNewStay, setShowNewStay] = useState(false);
  const [newStay, setNewStay] = useState({ name: "", defaultPrice: "0", pricingUnit: "PER_ROOM" });
  const [savingStay, setSavingStay] = useState(false);

  const [showNewAddon, setShowNewAddon] = useState(false);
  const [newAddon, setNewAddon] = useState({
    categoryId: "",
    name: "",
    defaultPrice: "0",
    pricingUnit: "PER_BOOKING",
    maxQuantity: "5",
  });
  const [savingAddon, setSavingAddon] = useState(false);

  useEffect(() => {
    Promise.all([
      adminService.listAccommodationCategories().catch(() => []),
      adminService.listRoomCategories().catch(() => []),
      adminService.listTourAddons().catch(() => []),
      adminService.listAddonCategories().catch(() => []),
      adminService.listHotels({ limit: 50 }).catch(() => ({ hotels: [] })),
    ]).then(([accs, rooms, addonList, addonCats, hotelRes]) => {
      setAccCategories(accs || []);
      setRoomCategories(rooms || []);
      setAddons(addonList || []);
      setAddonCategories(addonCats || []);
      if (addonCats?.length) {
        setNewAddon((p) => ({ ...p, categoryId: p.categoryId || addonCats[0]._id }));
      }
      setHotels(hotelRes?.hotels || hotelRes?.items || []);
    });
  }, []);

  const handleQuickCreateStay = async () => {
    if (!newStay.name.trim()) return;
    setSavingStay(true);
    try {
      const created = await adminService.createAccommodationCategory({
        name: newStay.name.trim(),
        defaultPrice: Number(newStay.defaultPrice || 0),
        pricingUnit: newStay.pricingUnit,
        isActive: true,
      });
      setAccCategories((prev) => [...prev, created]);
      onChangeAccommodationOptions([
        ...accommodationOptions,
        {
          accommodationCategoryId: created._id,
          additionalPrice: Number(created.defaultPrice || 0),
          pricingUnit: created.pricingUnit || "PER_ROOM",
          roomCategoryIds: roomCategories.slice(0, 6).map((r) => r._id),
          isDefault: accommodationOptions.length === 0,
          isEnabled: true,
        },
      ]);
      setNewStay({ name: "", defaultPrice: "0", pricingUnit: "PER_ROOM" });
      setShowNewStay(false);
    } finally {
      setSavingStay(false);
    }
  };

  const handleQuickCreateAddon = async () => {
    if (!newAddon.name.trim() || !newAddon.categoryId) return;
    setSavingAddon(true);
    try {
      const created = await adminService.createTourAddon({
        categoryId: newAddon.categoryId,
        name: newAddon.name.trim(),
        displayName: newAddon.name.trim(),
        defaultPrice: Number(newAddon.defaultPrice || 0),
        pricingUnit: newAddon.pricingUnit,
        maxQuantity: Number(newAddon.maxQuantity || 5),
        allowQuantity: Number(newAddon.maxQuantity || 1) > 1,
        scope: "GLOBAL",
        isActive: true,
      });
      setAddons((prev) => [...prev, created]);
      onChangeAddonOverridesMap({
        ...addonOverridesMap,
        [created._id]: {
          enabled: true,
          price: String(created.defaultPrice ?? 0),
          maxQuantity: String(created.maxQuantity ?? 5),
          _addon: created,
        },
      });
      setNewAddon((p) => ({ ...p, name: "", defaultPrice: "0", maxQuantity: "5" }));
      setShowNewAddon(false);
    } finally {
      setSavingAddon(false);
    }
  };

  const accMap = new Map(
    (accommodationOptions || []).map((o) => [String(o.accommodationCategoryId), o])
  );

  const toggleAcc = (acc) => {
    const exists = accMap.get(String(acc._id));
    if (exists) {
      onChangeAccommodationOptions(
        accommodationOptions.filter(
          (o) => String(o.accommodationCategoryId) !== String(acc._id)
        )
      );
    } else {
      onChangeAccommodationOptions([
        ...accommodationOptions,
        {
          accommodationCategoryId: acc._id,
          additionalPrice: Number(acc.defaultPrice || 0),
          pricingUnit: acc.pricingUnit || "PER_ROOM",
          roomCategoryIds: roomCategories.slice(0, 6).map((r) => r._id),
          isDefault: accommodationOptions.length === 0,
          isEnabled: true,
        },
      ]);
    }
  };

  const updateAccField = (accId, patch) => {
    onChangeAccommodationOptions(
      accommodationOptions.map((o) =>
        String(o.accommodationCategoryId) === String(accId) ? { ...o, ...patch } : o
      )
    );
  };

  const setDefaultAcc = (accId) => {
    onChangeAccommodationOptions(
      accommodationOptions.map((o) =>
        String(o.accommodationCategoryId) === String(accId)
          ? { ...o, isDefault: true, additionalPrice: 0 }
          : { ...o, isDefault: false }
      )
    );
  };

  const toggleAccRoom = (accId, roomId) => {
    const current = accMap.get(String(accId));
    if (!current) return;
    const ids = (current.roomCategoryIds || []).map(String);
    const next = ids.includes(String(roomId))
      ? ids.filter((id) => id !== String(roomId))
      : [...ids, String(roomId)];
    updateAccField(accId, { roomCategoryIds: next });
  };

  const getAddonState = (addon) => {
    if (addonOverridesMap[addon._id]) return addonOverridesMap[addon._id];
    const existingOv = editingTourId
      ? (addon.tourOverrides || []).find(
          (ov) => String(ov.tourPackageId) === String(editingTourId)
        )
      : null;
    const isIncluded =
      addon.scope === "GLOBAL"
        ? existingOv?.isEnabled !== false
        : Boolean(
            editingTourId &&
              (addon.tourPackageIds || []).some(
                (id) => String(id._id || id) === String(editingTourId)
              )
          ) && existingOv?.isEnabled !== false;
    return {
      enabled: isIncluded,
      price:
        existingOv && existingOv.price !== null && existingOv.price !== undefined
          ? String(existingOv.price)
          : String(addon.defaultPrice ?? 0),
      maxQuantity: String(existingOv?.maxQuantity || addon.maxQuantity || 10),
    };
  };

  const updateAddonState = (addon, patch) => {
    const prev = getAddonState(addon);
    onChangeAddonOverridesMap({
      ...addonOverridesMap,
      [addon._id]: { ...prev, ...patch, _addon: addon },
    });
  };

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
      {/* 1. Accommodation / Stay Tiers & Rooms */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700">
            <Building2 className="h-3.5 w-3.5 text-emerald-600" /> Hotels, Stay Tiers &amp; Room Options
          </p>
          <button
            type="button"
            onClick={() => setShowNewStay((v) => !v)}
            className="inline-flex items-center gap-1 rounded-full border border-emerald-600 bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50"
          >
            <Plus className="h-3 w-3" /> {showNewStay ? "Close" : "Add Stay Tier"}
          </button>
        </div>

        {showNewStay && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-emerald-200 bg-white p-2.5">
            <input
              type="text"
              placeholder="Stay Tier Name (e.g., Heritage Haveli)"
              value={newStay.name}
              onChange={(e) => setNewStay((p) => ({ ...p, name: e.target.value }))}
              className="min-w-[160px] flex-1 rounded border border-slate-300 px-2 py-1 text-xs"
            />
            <input
              type="number"
              min="0"
              placeholder="Price ₹"
              value={newStay.defaultPrice}
              onChange={(e) => setNewStay((p) => ({ ...p, defaultPrice: e.target.value }))}
              className="w-24 rounded border border-slate-300 px-2 py-1 text-xs"
            />
            <select
              value={newStay.pricingUnit}
              onChange={(e) => setNewStay((p) => ({ ...p, pricingUnit: e.target.value }))}
              className="rounded border border-slate-300 px-2 py-1 text-xs"
            >
              {PRICING_UNITS.map((u) => (
                <option key={u.value} value={u.value}>
                  {u.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleQuickCreateStay}
              disabled={savingStay}
              className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {savingStay ? "Adding..." : "Save & Add"}
            </button>
          </div>
        )}
        <p className="text-[11px] text-slate-500">
          Select stay tiers &amp; room types available for this tour (leave all unchecked to allow all active stay categories).
        </p>

        <div className="space-y-2">
          {accCategories.map((acc) => {
            const cfg = accMap.get(String(acc._id));
            const checked = Boolean(cfg);
            return (
              <div
                key={acc._id}
                className={`rounded-lg border p-2.5 text-xs ${
                  checked ? "border-emerald-300 bg-white" : "border-slate-200 bg-white/70"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 font-semibold text-slate-800">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleAcc(acc)}
                    />
                    {acc.name}
                  </label>
                  {checked && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDefaultAcc(acc._id)}
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                          cfg.isDefault
                            ? "bg-emerald-600 text-white"
                            : "border border-slate-300 bg-white text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        {cfg.isDefault ? "✓ Default (Included)" : "Set as Default"}
                      </button>
                      <input
                        type="number"
                        min="0"
                        value={cfg.additionalPrice ?? 0}
                        onChange={(e) =>
                          updateAccField(acc._id, {
                            additionalPrice: Number(e.target.value || 0),
                          })
                        }
                        className="w-24 rounded border border-slate-300 px-2 py-1 text-xs"
                        placeholder="Price (₹)"
                      />
                      <select
                        value={cfg.pricingUnit || "PER_ROOM"}
                        onChange={(e) =>
                          updateAccField(acc._id, { pricingUnit: e.target.value })
                        }
                        className="rounded border border-slate-300 px-2 py-1 text-xs"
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

                {checked && roomCategories.length > 0 && (
                  <div className="mt-2 space-y-2 border-t border-slate-100 pt-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-bold uppercase text-slate-500">
                        Initial / Default Room:
                      </span>
                      <select
                        value={cfg.defaultRoomCategoryId || ""}
                        onChange={(e) =>
                          updateAccField(acc._id, {
                            defaultRoomCategoryId: e.target.value || null,
                          })
                        }
                        className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-800"
                      >
                        <option value="">First selected room</option>
                        {roomCategories
                          .filter((rc) =>
                            (cfg.roomCategoryIds || []).map(String).includes(String(rc._id))
                          )
                          .map((rc) => (
                            <option key={rc._id} value={rc._id}>
                              {rc.name}
                            </option>
                          ))}
                      </select>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                    {roomCategories.map((rc) => {
                      const roomChecked = (cfg.roomCategoryIds || [])
                        .map(String)
                        .includes(String(rc._id));
                      return (
                        <button
                          key={rc._id}
                          type="button"
                          onClick={() => toggleAccRoom(acc._id, rc._id)}
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium transition ${
                            roomChecked
                              ? "bg-emerald-600 text-white"
                              : "border border-slate-200 bg-slate-50 text-slate-600"
                          }`}
                        >
                          {roomChecked ? "✓ " : "+ "}
                          {rc.name}
                        </button>
                      );
                    })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Partner Hotels Link */}
      {hotels.length > 0 && (
        <div className="space-y-1.5 border-t border-slate-200 pt-3">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700">
            <Hotel className="h-3.5 w-3.5 text-emerald-600" /> Link Partner Hotels (Optional)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {hotels.map((h) => {
              const selected = linkedHotelIds.includes(h._id);
              return (
                <button
                  key={h._id}
                  type="button"
                  onClick={() =>
                    onChangeLinkedHotelIds(
                      selected
                        ? linkedHotelIds.filter((id) => id !== h._id)
                        : [...linkedHotelIds, h._id]
                    )
                  }
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    selected
                      ? "bg-[#0B2559] text-white"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {selected ? "✓ " : "+ "}
                  {h.name} ({h.city})
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Tour Add-ons & Package Pricing */}
      <div className="space-y-2 border-t border-slate-200 pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700">
            <Sparkles className="h-3.5 w-3.5 text-emerald-600" /> Add-ons &amp; Package-Specific Pricing
          </p>
          <button
            type="button"
            onClick={() => setShowNewAddon((v) => !v)}
            className="inline-flex items-center gap-1 rounded-full border border-emerald-600 bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50"
          >
            <Plus className="h-3 w-3" /> {showNewAddon ? "Close" : "Add New Add-on"}
          </button>
        </div>

        {showNewAddon && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-emerald-200 bg-white p-2.5">
            {addonCategories.length > 0 && (
              <select
                value={newAddon.categoryId}
                onChange={(e) => setNewAddon((p) => ({ ...p, categoryId: e.target.value }))}
                className="rounded border border-slate-300 px-2 py-1 text-xs"
              >
                {addonCategories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
            <input
              type="text"
              placeholder="Add-on Name (e.g., Special Puja Pass)"
              value={newAddon.name}
              onChange={(e) => setNewAddon((p) => ({ ...p, name: e.target.value }))}
              className="min-w-[160px] flex-1 rounded border border-slate-300 px-2 py-1 text-xs"
            />
            <input
              type="number"
              min="0"
              placeholder="Price ₹"
              value={newAddon.defaultPrice}
              onChange={(e) => setNewAddon((p) => ({ ...p, defaultPrice: e.target.value }))}
              className="w-24 rounded border border-slate-300 px-2 py-1 text-xs"
            />
            <select
              value={newAddon.pricingUnit}
              onChange={(e) => setNewAddon((p) => ({ ...p, pricingUnit: e.target.value }))}
              className="rounded border border-slate-300 px-2 py-1 text-xs"
            >
              {PRICING_UNITS.map((u) => (
                <option key={u.value} value={u.value}>
                  {u.label}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="1"
              placeholder="Max"
              value={newAddon.maxQuantity}
              onChange={(e) => setNewAddon((p) => ({ ...p, maxQuantity: e.target.value }))}
              className="w-16 rounded border border-slate-300 px-2 py-1 text-xs"
            />
            <button
              type="button"
              onClick={handleQuickCreateAddon}
              disabled={savingAddon}
              className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {savingAddon ? "Adding..." : "Save & Add"}
            </button>
          </div>
        )}

        <div className="grid gap-2 sm:grid-cols-2">
            {addons.map((addon) => {
              const state = getAddonState(addon);
              return (
                <div
                  key={addon._id}
                  className={`rounded-lg border p-2 text-xs ${
                    state.enabled
                      ? "border-emerald-300 bg-white"
                      : "border-slate-200 bg-slate-100/60 opacity-75"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-1.5 font-semibold text-slate-800">
                      <input
                        type="checkbox"
                        checked={state.enabled}
                        onChange={(e) =>
                          updateAddonState(addon, { enabled: e.target.checked })
                        }
                      />
                      <span className="truncate">{addon.displayName || addon.name}</span>
                    </label>
                    <span className="shrink-0 text-[10px] text-slate-500">
                      {addon.pricingUnit?.replace("_", " ").toLowerCase()}
                    </span>
                  </div>
                  {state.enabled && (
                    <div className="mt-1.5 flex items-center gap-2">
                      <label className="flex items-center gap-1 text-[10px] text-slate-500">
                        ₹
                        <input
                          type="number"
                          min="0"
                          value={state.price}
                          onChange={(e) =>
                            updateAddonState(addon, { price: e.target.value })
                          }
                          className="w-20 rounded border border-slate-300 px-2 py-0.5 text-[11px] text-slate-900"
                        />
                      </label>
                      <label className="flex items-center gap-1 text-[10px] text-slate-500">
                        Max
                        <input
                          type="number"
                          min="1"
                          value={state.maxQuantity}
                          onChange={(e) =>
                            updateAddonState(addon, { maxQuantity: e.target.value })
                          }
                          className="w-14 rounded border border-slate-300 px-2 py-0.5 text-[11px] text-slate-900"
                        />
                      </label>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
      </div>
    </div>
  );
}
