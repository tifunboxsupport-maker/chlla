import { BedDouble, Building2, Check, Minus, Plus, Sparkles, Users } from "lucide-react";
import { formatCurrency } from "../../utils/formatters";

const UNIT_LABEL = {
  PER_BOOKING: "per booking",
  PER_PERSON: "per person",
  PER_ROOM: "per room",
  PER_VEHICLE: "per vehicle",
  PER_DAY: "per day",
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

  const activeAcc =
    accommodationOptions.find((a) => a._id === selectedAccId) ||
    accommodationOptions[0] ||
    null;
  const availableRooms = activeAcc?.rooms || [];

  const groupedAddons = addonCategories
    .map((cat) => ({
      ...cat,
      items: addons.filter((a) => String(a.categoryId) === String(cat._id)),
    }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="mt-6 space-y-5 border-t border-slate-100 pt-5">
      <div>
        <h2 className="font-display text-base font-extrabold text-slate-900">
          Customize your tour & calculate instant price
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Select travellers, preferred stay, room type, and optional add-on services.
        </p>
      </div>

      {/* Travellers */}
      <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
        <p className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-slate-800">
          <Users className="h-4 w-4 text-emerald-600" /> Travellers
        </p>
        <div className="grid grid-cols-3 gap-2.5">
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

      {/* Accommodation Category */}
      {accommodationOptions.length > 0 && (
        <div className="space-y-2.5">
          <p className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
            <Building2 className="h-4 w-4 text-emerald-600" /> Accommodation Category
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {accommodationOptions.map((acc) => {
              const selected = acc._id === (selectedAccId || activeAcc?._id);
              return (
                <button
                  key={acc._id}
                  type="button"
                  onClick={() => onSelectAcc(acc)}
                  className={`flex items-center justify-between rounded-2xl border p-3 text-left transition ${
                    selected
                      ? "border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <p className="truncate text-xs font-bold text-slate-900">{acc.name}</p>
                    {acc.description && (
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                        {acc.description}
                      </p>
                    )}
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-xs font-extrabold text-emerald-700">
                      {acc.additionalPrice > 0 ? `+${formatCurrency(acc.additionalPrice)}` : "Included"}
                    </p>
                    {acc.additionalPrice > 0 && (
                      <p className="text-[10px] text-slate-500">
                        {UNIT_LABEL[acc.pricingUnit] || ""}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Room Category */}
      {availableRooms.length > 0 && (
        <div className="space-y-2">
          <p className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
            <BedDouble className="h-4 w-4 text-emerald-600" /> Room Category
          </p>
          <div className="flex flex-wrap gap-2">
            {availableRooms.map((room) => {
              const selected = room._id === (selectedRoomId || availableRooms[0]?._id);
              return (
                <button
                  key={room._id}
                  type="button"
                  onClick={() => onSelectRoom(room._id)}
                  className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                    selected
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span className="font-bold">{room.name}</span>
                  <span className={`ml-1.5 text-[11px] ${selected ? "text-emerald-100" : "text-emerald-700"}`}>
                    {room.additionalPrice > 0 ? `+${formatCurrency(room.additionalPrice)}` : "Base"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Optional Add-ons */}
      {groupedAddons.length > 0 && (
        <div className="space-y-3">
          <p className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
            <Sparkles className="h-4 w-4 text-emerald-600" /> Optional Add-on Services
          </p>
          {groupedAddons.map((group) => (
            <div key={group._id} className="space-y-2 rounded-2xl border border-slate-200/80 bg-white p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                {group.name}
              </p>
              <div className="space-y-2">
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

                      <div className="flex shrink-0 items-center gap-3">
                        <div className="text-right">
                          <p className="text-xs font-extrabold text-emerald-700">
                            +{formatCurrency(addon.price)}
                          </p>
                          <p className="text-[10px] text-slate-500">
                            {UNIT_LABEL[addon.pricingUnit] || ""}
                          </p>
                        </div>

                        {addon.allowQuantity && isSelected && (
                          <div className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-1.5 py-0.5">
                            <button
                              type="button"
                              onClick={() => onChangeAddonQty(addon, qty - 1)}
                              className="p-0.5 text-slate-600 hover:text-slate-900"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-4 text-center text-xs font-bold text-slate-900">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => onChangeAddonQty(addon, Math.min(addon.maxQuantity || 10, qty + 1))}
                              className="p-0.5 text-slate-600 hover:text-slate-900"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Real-time Backend-Validated Price Breakdown */}
      {estimate?.breakdown && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 text-xs">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-bold text-slate-900">Live Price Breakdown</span>
            {estimating && <span className="text-[11px] font-medium text-emerald-700">Updating...</span>}
          </div>
          <div className="space-y-1.5 text-slate-700">
            <div className="flex justify-between">
              <span>Base Tour Price ({adults}A{childrenCount > 0 ? `, ${childrenCount}C` : ""})</span>
              <span className="font-semibold">{formatCurrency(estimate.breakdown.basePrice)}</span>
            </div>

            {estimate.selectedAccommodationDetail && (
              <div className="flex justify-between">
                <span>
                  Stay: {estimate.selectedAccommodationDetail.accommodationCategoryName || "Standard"}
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
                <span className="font-semibold text-emerald-700">+{formatCurrency(ad.totalCost)}</span>
              </div>
            ))}

            {estimate.breakdown.taxes > 0 && (
              <div className="flex justify-between">
                <span>Taxes ({estimate.breakdown.gstPercentage || 0}% GST)</span>
                <span className="font-semibold">{formatCurrency(estimate.breakdown.taxes)}</span>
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
