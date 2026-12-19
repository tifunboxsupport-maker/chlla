import { Link } from "react-router-dom";
import { formatCurrency } from "../../utils/formatters";

const FALLBACK_CAR_IMG = "/images/vehicles/sedan.jpg";

export default function VehicleCard({ vehicle, searchQueryString = "" }) {
  const id = vehicle.id || vehicle._id;
  const primaryImage =
    vehicle.images?.find((img) => img.isPrimary)?.url ||
    vehicle.images?.[0]?.url ||
    FALLBACK_CAR_IMG;

  const estimate = vehicle.pricingEstimate;
  const hasPrice = estimate?.available && estimate?.breakdown;
  const detailUrl = `/vehicles/${id}${searchQueryString ? `?${searchQueryString}` : ""}`;

  const categoryName = vehicle.category?.name || vehicle.categoryId?.name || "";
  const fuelLabel =
    vehicle.fuelType === "CNG"
      ? "CNG"
      : vehicle.fuelType
      ? vehicle.fuelType.charAt(0) + vehicle.fuelType.slice(1).toLowerCase()
      : "AC";

  return (
    <Link
      to={detailUrl}
      className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#E5D8D5] bg-white shadow-2xs transition hover:-translate-y-0.5 hover:border-[#6B1D2F]/40 hover:shadow-md"
    >
      <div className="aspect-[16/10] w-full overflow-hidden bg-[#F8F4F1]">
        <img
          src={primaryImage}
          alt={vehicle.vehicleName}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          {categoryName ? (
            <span className="rounded-full border border-[#E5D8D5] bg-[#FBF7F5] px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
              {categoryName}
            </span>
          ) : (
            <span />
          )}

          {(vehicle.availabilityStatus === "AVAILABLE" ||
            vehicle.availableCount > 0) && (
            <span className="rounded-full border border-[#D4E2D9] bg-[#F4F9F6] px-2.5 py-0.5 text-[11px] font-bold text-[#2F684E]">
              {vehicle.availableCount > 1
                ? `${vehicle.availableCount} Available`
                : "Available"}
            </span>
          )}
        </div>

        <h3 className="mt-2.5 truncate font-display text-base font-bold text-slate-900 group-hover:text-[#6B1D2F]">
          {vehicle.vehicleName}
        </h3>
        <p className="mt-0.5 truncate text-xs text-slate-500">
          {vehicle.model || vehicle.brand} • {vehicle.city}
        </p>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#E5D8D5]/70 pt-3 text-xs">
          <span className="truncate font-medium text-slate-500">
            {hasPrice
              ? formatCurrency(
                  estimate.breakdown.nonRefundableEstimatedTotal,
                  estimate.currency
                )
              : vehicle.perKmRate > 0
              ? `₹${vehicle.perKmRate}/km • ${vehicle.seatingCapacity} Seats`
              : `${vehicle.seatingCapacity}-Seater • ${fuelLabel}`}
          </span>
          <span className="shrink-0 font-bold text-[#6B1D2F] group-hover:underline">
            View &amp; Book →
          </span>
        </div>
      </div>
    </Link>
  );
}
