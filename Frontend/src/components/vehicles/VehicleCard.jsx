import { Link } from "react-router-dom";
import { ArrowRight, Fuel, Luggage, Snowflake, Users } from "lucide-react";
import { formatCurrency } from "../../utils/formatters";
import Card from "../common/Card";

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

  // Clean short name for CTA (e.g., "Dzire", "Baleno", "Innova")
  const shortModel =
    vehicle.model?.split(" ")[0] ||
    vehicle.vehicleName?.split(" ").slice(-1)[0] ||
    "Vehicle";

  const categoryName = vehicle.category?.name || vehicle.categoryId?.name || "";
  const fuelLabel =
    vehicle.fuelType === "CNG"
      ? "CNG"
      : vehicle.fuelType
      ? vehicle.fuelType.charAt(0) + vehicle.fuelType.slice(1).toLowerCase()
      : "AC";

  return (
    <Card className="group min-w-0 rounded-2xl border-slate-200/90 p-3.5 transition-shadow hover:shadow-md sm:p-4">
      {/* Top Row: Thumbnail + Category/Status + Title + Subtitle */}
      <div className="flex items-start gap-3 sm:gap-3.5">
        <Link
          to={detailUrl}
          className="h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-24 sm:w-32"
        >
          <img
            src={primaryImage}
            alt={vehicle.vehicleName}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            {categoryName ? (
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                {categoryName}
              </span>
            ) : (
              <span />
            )}

            {(vehicle.availabilityStatus === "AVAILABLE" ||
              vehicle.availableCount > 0) && (
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                {vehicle.availableCount > 1
                  ? `${vehicle.availableCount} Available`
                  : "Available"}
              </span>
            )}
          </div>

          <Link to={detailUrl} className="mt-1.5 block">
            <h3 className="truncate font-display text-sm font-extrabold text-slate-900 group-hover:text-[#0D5C53] sm:text-base">
              {vehicle.vehicleName}
            </h3>
          </Link>
          <p className="mt-0.5 truncate text-xs text-slate-500">
            {vehicle.model || vehicle.brand} • {vehicle.city}
          </p>
        </div>
      </div>

      {/* Middle Row: Responsive Specs Strip */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 rounded-xl bg-slate-50 px-3 py-2 text-[11px] font-medium text-slate-600">
        <span className="inline-flex items-center gap-1">
          <Users className="h-3.5 w-3.5 shrink-0 text-[#0D5C53]" />
          {vehicle.seatingCapacity} Seats
        </span>
        <span className="inline-flex items-center gap-1">
          <Luggage className="h-3.5 w-3.5 shrink-0 text-[#0D5C53]" />
          {vehicle.luggageCapacity ?? 2} Bags
        </span>
        <span className="inline-flex items-center gap-1">
          <Fuel className="h-3.5 w-3.5 shrink-0 text-[#0D5C53]" />
          {fuelLabel}
        </span>
        <span className="inline-flex items-center gap-1">
          <Snowflake className="h-3.5 w-3.5 shrink-0 text-[#0D5C53]" />
          {vehicle.acAvailable !== false ? "AC" : "Non-AC"}
        </span>
      </div>

      {/* Bottom Row: Rate / Fare + Book CTA */}
      <div className="mt-3.5 flex items-center justify-between gap-3">
        <div>
          {hasPrice ? (
            <>
              <p className="text-[11px] font-medium text-slate-500">
                Estimated fare
              </p>
              <p className="font-display text-base font-black text-slate-900">
                {formatCurrency(
                  estimate.breakdown.nonRefundableEstimatedTotal,
                  estimate.currency
                )}
              </p>
            </>
          ) : vehicle.perKmRate > 0 ? (
            <>
              <p className="text-[11px] font-medium text-slate-500">
                Verified rate
              </p>
              <p className="font-display text-base font-black text-slate-900">
                From ₹{vehicle.perKmRate}/km
              </p>
            </>
          ) : vehicle.baseFare > 0 ? (
            <>
              <p className="text-[11px] font-medium text-slate-500">
                Verified rate
              </p>
              <p className="font-display text-base font-black text-slate-900">
                From {formatCurrency(vehicle.baseFare)}
              </p>
            </>
          ) : (
            <>
              <p className="text-[11px] font-medium text-slate-500">
                Verified rate
              </p>
              <p className="text-xs font-bold text-[#0D5C53]">
                Check live fare
              </p>
            </>
          )}
        </div>

        <Link
          to={detailUrl}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#0D5C53] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#094740] active:scale-95"
        >
          Book {shortModel}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </Card>
  );
}
