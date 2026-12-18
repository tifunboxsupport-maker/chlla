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

  const [openSections, setOpenSections] = useState({ stay: true });

  const toggleSection = (key, defaultOpen = false) => {
    setOpenSections((prev) => ({
      ...prev,
      [key]: prev[key] === undefined ? !defaultOpen : !prev[key],
    }));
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

  return (
    <div className="space-y-4">
      {/* 1. Travellers */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
            <Users className="h-4 w-4 text-[#6B1D2F]" /> Travellers
          </p>
          <span className="rounded-full border border-slate-200 bg-[#FDFBF9] px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
            {Number(adults) + Number(childrenCount) + Number(infants)} Guests
          </span>
        </div>
        <div className="divide-y divide-slate-100">
          {[
            { key: "adults", label: "Adults", sub: "Age 12+ • Full fare", val: adults, min: 1 },
            { key: "children", label: "Children", sub: "Age 2–11 • 70% fare", val: childrenCount, min: 0 },
            { key: "infants", label: "Infants", sub: "Under 2 • Complimentary", val: infants, min: 0 },
          ].map((t) => (
            <div key={t.key} className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-1">
              <div>
                <p className="text-xs font-bold text-slate-900">{t.label}</p>
                <p className="text-[11px] text-slate-500">{t.sub}</p>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onChangeTravellers(t.key, Math.max(t.min, Number(t.val) - 1))}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 text-[#6B1D2F] transition hover:bg-slate-50"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-5 text-center text-xs font-extrabold text-slate-900">{t.val}</span>
                <button
                  type="button"
                  onClick={() => onChangeTravellers(t.key, Number(t.val) + 1)}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 text-[#6B1D2F] transition hover:bg-slate-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="font-display text-base font-extrabold text-slate-900">
          Customize your tour
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Select stay tier, room type, and optional add-ons for your group.
        </p>
      </div>

      {/* 2. Stay & Room Category */}
      {accommodationOptions.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <button
            type="button"
            onClick={() => toggleSection("stay", true)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
          >
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
                <Building2 className="h-4 w-4 text-[#6B1D2F]" /> Stay &amp; Room Category
              </p>
              <p className="mt-0.5 truncate pl-6 text-[11px] text-slate-500">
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
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Stay Tier
                </p>
                <div className="space-y-2">
                  {accommodationOptions.map((acc) => {
                    const selected = acc._id === (selectedAccId || activeAcc?._id);
                    return (
                      <button
                        key={acc._id}
                        type="button"
                        onClick={() => onSelectAcc(acc)}
                        className={`flex w-full items-start justify-between gap-3 rounded-xl border p-3 text-left transition ${
                          selected
                            ? "border-[#6B1D2F] bg-[#FDFBF9] ring-1 ring-[#6B1D2F]"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div className="flex min-w-0 items-start gap-2.5">
                          <span
                            className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                              selected ? "border-[#6B1D2F]" : "border-slate-300"
                            }`}
                          >
                            {selected && (
                              <span className="h-2 w-2 rounded-full bg-[#6B1D2F]" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900">{acc.name}</p>
                            {acc.description && (
                              <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                                {acc.description}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <span
                            className={`whitespace-nowrap text-xs font-extrabold ${
                              acc.additionalPrice > 0 ? "text-[#6B1D2F]" : "text-emerald-700"
                            }`}
                          >
                            {acc.additionalPrice > 0
                              ? `+${formatCurrency(acc.additionalPrice)}/${acc.pricingUnit?.replace("PER_", "").toLowerCase()}`
                              : "Included"}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {availableRooms.length > 0 && (
                <div>
                  <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <BedDouble className="h-3.5 w-3.5 text-[#6B1D2F]" /> Room Type
                  </p>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                    {availableRooms.map((room) => {
                      const selected = room._id === (selectedRoomId || availableRooms[0]?._id);
                      return (
                        <button
                          key={room._id}
                          type="button"
                          onClick={() => onSelectRoom(room._id)}
                          className={`rounded-xl border px-2.5 py-2 text-left text-xs transition ${
                            selected
                              ? "border-[#6B1D2F] bg-[#6B1D2F] text-white"
                              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <p className="truncate font-bold">{room.name}</p>
                          <p
                            className={`mt-0.5 text-[10px] font-semibold ${
                              selected ? "text-rose-100" : "text-[#6B1D2F]"
                            }`}
                          >
                            {room.additionalPrice > 0
                              ? `+${formatCurrency(room.additionalPrice)}`
                              : "Included"}
                          </p>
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

      {/* 3. Optional Add-on Categories */}
      {groupedAddons.map((group) => {
        const Icon = getCategoryIcon(group.name);
        const isOpen = Boolean(openSections[group._id]);
        const selectedItems = group.items.filter(
          (i) => (selectedAddonsMap[i._id] || 0) > 0
        );
        const subtitle =
          selectedItems.length > 0
            ? selectedItems.map((i) => i.displayName || i.name).join(" • ")
            : group.description || "Tap to add optional upgrades";

        return (
          <div
            key={group._id}
            className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs"
          >
            <button
              type="button"
              onClick={() => toggleSection(group._id, false)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4 shrink-0 text-[#6B1D2F]" />
                  <span className="truncate text-xs font-extrabold text-slate-900">
                    {group.name}
                  </span>
                  {selectedItems.length > 0 && (
                    <span className="rounded-full bg-[#6B1D2F] px-2 py-0.5 text-[10px] font-bold text-white">
                      {selectedItems.length}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate pl-6 text-[11px] text-slate-500">
                  {subtitle}
                </p>
              </div>
              {isOpen ? (
                <ChevronUp className="h-4 w-4 shrink-0 text-slate-500" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
              )}
            </button>

            {isOpen && (
              <div className="divide-y divide-slate-100">
                {group.items.map((addon) => {
                  const qty = selectedAddonsMap[addon._id] || 0;
                  const isSelected = qty > 0;
                  return (
                    <div
                      key={addon._id}
                      className={`flex items-center justify-between gap-3 px-4 py-3 transition ${
                        isSelected ? "bg-[#FDFBF9]" : "bg-white"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-slate-900">
                          {addon.displayName || addon.name}
                        </p>
                        {addon.description && (
                          <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-500">
                            {addon.description}
                          </p>
                        )}
                        <p className="mt-1 text-[11px] font-extrabold text-[#6B1D2F]">
                          +{formatCurrency(addon.price)}{" "}
                          <span className="font-medium text-slate-400">
                            {UNIT_LABEL[addon.pricingUnit] || ""}
                          </span>
                        </p>
                      </div>

                      <div className="shrink-0">
                        {!isSelected ? (
                          <button
                            type="button"
                            onClick={() => onToggleAddon(addon)}
                            className="inline-flex items-center gap-1 rounded-full bg-[#6B1D2F] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#541524] active:scale-95"
                          >
                            <Plus className="h-3.5 w-3.5" /> Add
                          </button>
                        ) : addon.allowQuantity ? (
                          <div className="flex items-center gap-1.5 rounded-full border border-[#6B1D2F] bg-white px-2 py-1 shadow-xs">
                            <button
                              type="button"
                              onClick={() => onChangeAddonQty(addon, qty - 1)}
                              className="p-0.5 text-[#6B1D2F] hover:text-[#541524]"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-4 text-center text-xs font-extrabold text-slate-900">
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
                              className="p-0.5 text-[#6B1D2F] hover:text-[#541524]"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onToggleAddon(addon)}
                            className="inline-flex items-center gap-1 rounded-full border border-[#6B1D2F] bg-[#FDFBF9] px-3 py-1.5 text-xs font-bold text-[#6B1D2F] transition hover:bg-rose-50"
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
        <div className="rounded-2xl border border-[#6B1D2F]/20 bg-white p-4 text-xs shadow-xs">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-extrabold text-slate-900">Live Price Breakdown</span>
            {estimating && (
              <span className="text-[11px] font-medium text-[#6B1D2F]">Updating...</span>
            )}
          </div>
          <div className="space-y-1.5 text-slate-700">
            <div className="flex justify-between gap-2">
              <span>
                Base Tour Price ({adults}A{childrenCount > 0 ? `, ${childrenCount}C` : ""})
              </span>
              <span className="shrink-0 font-semibold">
                {formatCurrency(estimate.breakdown.basePrice)}
              </span>
            </div>

            {estimate.selectedAccommodationDetail && (
              <div className="flex justify-between gap-2">
                <span>
                  Stay: {estimate.selectedAccommodationDetail.accommodationCategoryName || "Standard"}
                  {estimate.selectedAccommodationDetail.roomCategoryName
                    ? ` (${estimate.selectedAccommodationDetail.roomCategoryName})`
                    : ""}
                </span>
                <span className="shrink-0 font-semibold text-[#6B1D2F]">
                  +{formatCurrency(estimate.breakdown.accommodationCharge || 0)}
                </span>
              </div>
            )}

            {(estimate.selectedAddonsDetails || []).map((ad) => (
              <div key={ad.addonId} className="flex justify-between gap-2">
                <span>
                  {ad.name} {ad.quantity > 1 ? `× ${ad.quantity}` : ""}
                </span>
                <span className="shrink-0 font-semibold text-[#6B1D2F]">
                  +{formatCurrency(ad.totalCost)}
                </span>
              </div>
            ))}

            {estimate.breakdown.taxes > 0 && (
              <div className="flex justify-between gap-2">
                <span>Taxes ({estimate.breakdown.gstPercentage || 0}% GST)</span>
                <span className="shrink-0 font-semibold">
                  {formatCurrency(estimate.breakdown.taxes)}
                </span>
              </div>
            )}

            <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-black text-slate-900">
              <span>Final Total Price</span>
              <span>{formatCurrency(estimate.breakdown.finalEstimatedAmount)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
