import { useState } from "react";
import {
  BedDouble,
  Building2,
  Car,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Minus,
  Plus,
  Sparkles,
  Users,
  Utensils,
} from "lucide-react";
import { formatCurrency } from "../../utils/formatters";

const UNIT_LABEL = {
  PER_BOOKING: "per booking",
  PER_PERSON: "per person",
  PER_ROOM: "per room",
  PER_VEHICLE: "per vehicle",
  PER_DAY: "per day",
};

const getCategoryIcon = (name = "") => {
  const lower = name.toLowerCase();
  if (lower.includes("vehicle") || lower.includes("transport")) return Car;
  if (lower.includes("sightseeing") || lower.includes("experience")) return Compass;
  if (lower.includes("meal") || lower.includes("stay")) return Utensils;
  return Sparkles;
};

export default function TourCustomizationPanel({
  customization,
  adults,
  childrenCount,
  infants,
  onChangeTravellers,
  selectedAccId,
  onSelectAcc,
  selectedRoomId,
  onSelectRoom,
  selectedAddonsMap,
  onToggleAddon,
  onChangeAddonQty,
  estimate,
  estimating,
}) {
  const accommodationOptions = customization?.accommodationOptions || [];
  const addonCategories = customization?.addonCategories || [];
  const addons = customization?.addons || [];

  const [activeFilter, setActiveFilter] = useState("ALL");
  const [openSections, setOpenSections] = useState({ stay: true });

  const toggleSection = (key) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const activeAcc =
    accommodationOptions.find((a) => a._id === selectedAccId) ||
    accommodationOptions[0] ||
    null;
  const availableRooms = activeAcc?.rooms || [];
  const activeRoom =
    availableRooms.find((r) => r._id === selectedRoomId) ||
    availableRooms[0] ||
    null;

  const groupedAddons = addonCategories
    .map((cat) => ({
      ...cat,
      items: addons.filter((a) => String(a.categoryId) === String(cat._id)),
    }))
    .filter((g) => g.items.length > 0);

  const showStay = activeFilter === "ALL" || activeFilter === "STAY";

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-base font-extrabold text-slate-900">
          Customize your tour
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Choose a category below to customize stay, rooms, and add-on services.
        </p>
      </div>

      {/* Category Filter Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setActiveFilter("ALL")}
          className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            activeFilter === "ALL"
              ? "bg-[#0B2559] text-white shadow-xs"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          All Options
        </button>
        {accommodationOptions.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setActiveFilter("STAY");
              setOpenSections((p) => ({ ...p, stay: true }));
            }}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              activeFilter === "STAY"
                ? "bg-[#0B2559] text-white shadow-xs"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            Stay &amp; Rooms
          </button>
        )}
        {groupedAddons.map((cat) => {
          const selectedCount = cat.items.filter(
            (item) => (selectedAddonsMap[item._id] || 0) > 0
          ).length;
          return (
            <button
              key={cat._id}
              type="button"
              onClick={() => {
                setActiveFilter(cat._id);
                setOpenSections((p) => ({ ...p, [cat._id]: true }));
              }}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                activeFilter === cat._id
                  ? "bg-[#0B2559] text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {cat.name.split("&")[0].trim()}
              {selectedCount > 0 ? ` (${selectedCount})` : ""}
            </button>
          );
        })}
      </div>

      {/* 1. Travellers (Always Visible) */}
      <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
        <p className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-slate-800">
          <Users className="h-4 w-4 text-emerald-600" /> Travellers
        </p>
        <div className="grid grid-cols-3 gap-2">
          {[
            { key: "adults", label: "Adults (12+)", val: adults, min: 1 },
            { key: "children", label: "Children", val: childrenCount, min: 0 },
            { key: "infants", label: "Infants", val: infants, min: 0 },
          ].map((t) => (
            <div key={t.key} className="rounded-xl border border-slate-200 bg-white p-2 text-center">
              <p className="text-[11px] font-semibold text-slate-600">{t.label}</p>
              <div className="mt-1.5 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => onChangeTravellers(t.key, Math.max(t.min, Number(t.val) - 1))}
                  className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 text-slate-700 hover:bg-slate-100"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <span className="w-5 text-xs font-extrabold text-slate-900">{t.val}</span>
                <button
                  type="button"
                  onClick={() => onChangeTravellers(t.key, Number(t.val) + 1)}
                  className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 text-slate-700 hover:bg-slate-100"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Stay & Room Category (Collapsible Category Card) */}
      {showStay && accommodationOptions.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <button
            type="button"
            onClick={() => toggleSection("stay")}
            className="flex w-full items-center justify-between gap-3 bg-slate-50/80 px-4 py-3 text-left"
          >
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                <Building2 className="h-4 w-4 text-emerald-600" /> Stay &amp; Room Category
              </p>
              <p className="mt-0.5 truncate text-[11px] text-slate-500">
                {activeAcc?.name || "Select stay"}
                {activeRoom ? ` • ${activeRoom.name}` : ""}
              </p>
            </div>
            {openSections.stay ? (
              <ChevronUp className="h-4 w-4 shrink-0 text-slate-500" />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
            )}
          </button>

          {openSections.stay && (
            <div className="space-y-4 p-3.5">
              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  1. Choose Stay Tier
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {accommodationOptions.map((acc) => {
                    const selected = acc._id === (selectedAccId || activeAcc?._id);
                    return (
                      <button
                        key={acc._id}
                        type="button"
                        onClick={() => onSelectAcc(acc)}
                        className={`flex items-center justify-between rounded-xl border p-2.5 text-left transition ${
                          selected
                            ? "border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <span className="truncate pr-2 text-xs font-bold text-slate-900">
                          {acc.name}
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block text-xs font-extrabold text-emerald-700">
                            {acc.additionalPrice > 0
                              ? `+${formatCurrency(acc.additionalPrice)}`
                              : "Included"}
                          </span>
                          {acc.additionalPrice > 0 && (
                            <span className="block text-[10px] text-slate-500">
                              {UNIT_LABEL[acc.pricingUnit] || ""}
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {availableRooms.length > 0 && (
                <div>
                  <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    <BedDouble className="h-3.5 w-3.5 text-emerald-600" /> 2. Choose Room Type
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {availableRooms.map((room) => {
                      const selected = room._id === (selectedRoomId || availableRooms[0]?._id);
                      return (
                        <button
                          key={room._id}
                          type="button"
                          onClick={() => onSelectRoom(room._id)}
                          className={`rounded-xl border px-3 py-1.5 text-left text-xs transition ${
                            selected
                              ? "border-emerald-600 bg-emerald-600 text-white"
                              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <span className="font-bold">{room.name}</span>
                          <span
                            className={`ml-1.5 text-[11px] ${
                              selected ? "text-emerald-100" : "text-emerald-700"
                            }`}
                          >
                            {room.additionalPrice > 0
                              ? `+${formatCurrency(room.additionalPrice)}`
                              : "Base"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 3. Optional Add-on Categories (Each as Clean Collapsible Category Card) */}
      {groupedAddons
        .filter((g) => activeFilter === "ALL" || activeFilter === g._id)
        .map((group) => {
          const Icon = getCategoryIcon(group.name);
          const isOpen = activeFilter === group._id || Boolean(openSections[group._id]);
          const selectedCount = group.items.filter(
            (i) => (selectedAddonsMap[i._id] || 0) > 0
          ).length;

          return (
            <div
              key={group._id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
            >
              <button
                type="button"
                onClick={() => toggleSection(group._id)}
                className="flex w-full items-center justify-between gap-3 bg-slate-50/80 px-4 py-3 text-left"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span className="truncate text-xs font-extrabold text-slate-900">
                      {group.name}
                    </span>
                    {selectedCount > 0 && (
                      <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        {selectedCount} selected
                      </span>
                    )}
                  </div>
                  {group.description && (
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">
                      {group.description}
                    </p>
                  )}
                </div>
                {isOpen ? (
                  <ChevronUp className="h-4 w-4 shrink-0 text-slate-500" />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
                )}
              </button>

              {isOpen && (
                <div className="space-y-2 p-3.5">
                  {group.items.map((addon) => {
                    const qty = selectedAddonsMap[addon._id] || 0;
                    const isSelected = qty > 0;
                    return (
                      <div
                        key={addon._id}
                        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-2.5 transition ${
                          isSelected
                            ? "border-emerald-300 bg-emerald-50/50"
                            : "border-slate-100 bg-slate-50/50"
                        }`}
                      >
                        <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5">
                          <span
                            onClick={(e) => {
                              e.preventDefault();
                              onToggleAddon(addon);
                            }}
                            className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                              isSelected
                                ? "border-emerald-600 bg-emerald-600 text-white"
                                : "border-slate-300 bg-white"
                            }`}
                          >
                            {isSelected && <Check className="h-3 w-3" />}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900">
                              {addon.displayName || addon.name}
                            </p>
                            {addon.description && (
                              <p className="text-[11px] text-slate-500">{addon.description}</p>
                            )}
                          </div>
                        </label>

                        <div className="flex shrink-0 items-center gap-2.5">
                          <div className="text-right">
                            <p className="text-xs font-extrabold text-emerald-700">
                              +{formatCurrency(addon.price)}
                            </p>
                            <p className="text-[10px] text-slate-500">
                              {UNIT_LABEL[addon.pricingUnit] || ""}
                            </p>
                          </div>

                          {!isSelected ? (
                            <button
                              type="button"
                              onClick={() => onToggleAddon(addon)}
                              className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 active:scale-95"
                            >
                              <Plus className="h-3.5 w-3.5" /> Add
                            </button>
                          ) : addon.allowQuantity ? (
                            <div className="flex items-center gap-1.5 rounded-full border border-emerald-500 bg-white px-2 py-1">
                              <button
                                type="button"
                                onClick={() => onChangeAddonQty(addon, qty - 1)}
                                className="p-0.5 text-emerald-700 hover:text-emerald-900"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="w-4 text-center text-xs font-bold text-slate-900">
                                {qty}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onChangeAddonQty(
                                    addon,
                                    Math.min(addon.maxQuantity || 10, qty + 1)
                                  )
                                }
                                className="p-0.5 text-emerald-700 hover:text-emerald-900"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onToggleAddon(addon)}
                              className="inline-flex items-center gap-1 rounded-full border border-emerald-600 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
                            >
                              <Check className="h-3.5 w-3.5" /> Added
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

      {/* 4. Real-time Backend-Validated Price Breakdown */}
      {estimate?.breakdown && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 text-xs">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-bold text-slate-900">Live Price Breakdown</span>
            {estimating && (
              <span className="text-[11px] font-medium text-emerald-700">Updating...</span>
            )}
          </div>
          <div className="space-y-1.5 text-slate-700">
            <div className="flex justify-between">
              <span>
                Base Tour Price ({adults}A{childrenCount > 0 ? `, ${childrenCount}C` : ""})
              </span>
              <span className="font-semibold">
                {formatCurrency(estimate.breakdown.basePrice)}
              </span>
            </div>

            {estimate.selectedAccommodationDetail && (
              <div className="flex justify-between">
                <span>
                  Stay:{" "}
                  {estimate.selectedAccommodationDetail.accommodationCategoryName || "Standard"}
                  {estimate.selectedAccommodationDetail.roomCategoryName
                    ? ` (${estimate.selectedAccommodationDetail.roomCategoryName})`
                    : ""}
                </span>
                <span className="font-semibold text-emerald-700">
                  +{formatCurrency(estimate.breakdown.accommodationCharge || 0)}
                </span>
              </div>
            )}

            {(estimate.selectedAddonsDetails || []).map((ad) => (
              <div key={ad.addonId} className="flex justify-between">
                <span>
                  {ad.name} {ad.quantity > 1 ? `× ${ad.quantity}` : ""}
                </span>
                <span className="font-semibold text-emerald-700">
                  +{formatCurrency(ad.totalCost)}
                </span>
              </div>
            ))}

            {estimate.breakdown.taxes > 0 && (
              <div className="flex justify-between">
                <span>Taxes ({estimate.breakdown.gstPercentage || 0}% GST)</span>
                <span className="font-semibold">
                  {formatCurrency(estimate.breakdown.taxes)}
                </span>
              </div>
            )}

            <div className="flex justify-between border-t border-emerald-200 pt-2 text-sm font-black text-slate-900">
              <span>Final Total Price</span>
              <span>{formatCurrency(estimate.breakdown.finalEstimatedAmount)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
