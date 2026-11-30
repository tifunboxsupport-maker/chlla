import { Link } from "react-router-dom";
import { Fuel, Luggage, Settings2, Snowflake, Users } from "lucide-react";
import { formatCurrency } from "../../utils/formatters";
import Badge from "../common/Badge";
import Button from "../common/Button";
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

  return (
    <Card className="group flex flex-col overflow-hidden transition-shadow hover:shadow-md">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        <img
          src={primaryImage}
          alt={vehicle.vehicleName}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {vehicle.category?.name && (
            <Badge tone="teal" className="bg-white/95 backdrop-blur-xs">
              {vehicle.category.name}
            </Badge>
          )}
          <Badge tone="slate" className="bg-white/95 backdrop-blur-xs">
            {vehicle.operatingMode === "BOTH"
              ? "Driver / Self-Drive"
              : vehicle.operatingMode === "SELF_DRIVE"
              ? "Self-Drive"
              : "With Driver"}
          </Badge>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {vehicle.vehicleName}
            </h3>
            <p className="text-xs text-slate-500">
              {vehicle.brand} {vehicle.model} • {vehicle.city}
            </p>
          </div>
          {vehicle.availabilityStatus === "AVAILABLE" && (
            <Badge tone="emerald">Available</Badge>
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-600">
          <span className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-teal-600" />
            {vehicle.seatingCapacity} Seats
          </span>
          <span className="flex items-center gap-1.5">
            <Luggage className="h-3.5 w-3.5 text-teal-600" />
            {vehicle.luggageCapacity ?? 2} Bags
          </span>
          <span className="flex items-center gap-1.5">
            <Settings2 className="h-3.5 w-3.5 text-teal-600" />
            {vehicle.transmissionType}
          </span>
          <span className="flex items-center gap-1.5">
            <Fuel className="h-3.5 w-3.5 text-teal-600" />
            {vehicle.fuelType}
          </span>
          {vehicle.acAvailable && (
            <span className="flex items-center gap-1.5">
              <Snowflake className="h-3.5 w-3.5 text-teal-600" />
              AC Equipped
            </span>
          )}
        </div>

        {vehicle.features?.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {vehicle.features.slice(0, 3).map((feat) => (
              <span
                key={feat}
                className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
              >
                {feat}
              </span>
            ))}
          </div>
        )}

        <div className="mt-auto border-t border-slate-100 pt-4">
          {hasPrice ? (
            <div className="mb-3">
              <p className="text-xs text-slate-500">Estimated Fare</p>
              <p className="text-xl font-bold text-slate-900">
                {formatCurrency(
                  estimate.breakdown.nonRefundableEstimatedTotal,
                  estimate.currency
                )}
              </p>
              {estimate.policies?.excludedCharges?.length > 0 && (
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Excludes:{" "}
                  {estimate.policies.excludedCharges
                    .map((c) => c.item)
                    .join(", ")}
                </p>
              )}
            </div>
          ) : (
            <p className="mb-3 text-xs text-slate-500">
              {estimate?.reason || "Select trip & distance for fare estimate"}
            </p>
          )}

          <Link to={detailUrl} className="block">
            <Button className="w-full">View Details &amp; Book</Button>
          </Link>
        </div>
      </div>
    </Card>
  );
}
