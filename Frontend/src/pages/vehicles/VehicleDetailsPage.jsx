import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Check,
  Fuel,
  Luggage,
  MapPin,
  Settings2,
  Snowflake,
  Users,
} from "lucide-react";
import VehicleBookingFlow from "../../components/booking/VehicleBookingFlow";
import { PublicReviewsSection } from "../../components/reviews/PublicReviewsSection";
import Badge from "../../components/common/Badge";
import Card from "../../components/common/Card";
import Seo from "../../components/common/Seo";
import { ErrorState, LoadingState } from "../../components/common/StateViews";
import PageContainer from "../../components/layout/PageContainer";
import { vehicleService } from "../../services/vehicle.service";
import { extractApiError, formatDateTime } from "../../utils/formatters";

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1000&q=80";

export default function VehicleDetailsPage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [vehicle, setVehicle] = useState(null);
  const [availability, setAvailability] = useState(null);
  const [selectedDate, setSelectedDate] = useState(
    () => searchParams.get("pickupDate") || ""
  );
  const [showAllCalendarDays, setShowAllCalendarDays] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [veh, avail] = await Promise.all([
          vehicleService.getVehicleById(id),
          vehicleService.getVehicleAvailability(id),
        ]);
        if (!active) return;
        setVehicle(veh);
        setAvailability(avail);
      } catch (err) {
        if (active) {
          setError(extractApiError(err, "Unable to load vehicle details"));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) return <LoadingState message="Loading vehicle details..." />;
  if (error || !vehicle) {
    return (
      <PageContainer className="py-12">
        <ErrorState
          title="Vehicle unavailable"
          message={error || "Vehicle not found"}
        />
      </PageContainer>
    );
  }

  const primaryImg =
    vehicle.images?.find((i) => i.isPrimary)?.url ||
    vehicle.images?.[0]?.url ||
    FALLBACK_IMG;

  const initialParams = {
    pickupCity: searchParams.get("pickupCity") || vehicle.city,
    dropCity: searchParams.get("dropCity") || "",
    pickupDate: selectedDate || searchParams.get("pickupDate") || "",
    pickupTime: searchParams.get("pickupTime") || "10:00",
    returnDate: searchParams.get("returnDate") || "",
    returnTime: searchParams.get("returnTime") || "18:00",
    serviceType: searchParams.get("serviceType") || "",
    operatingMode: searchParams.get("operatingMode") || "",
    passengerCount: searchParams.get("passengerCount") || "2",
    estimatedDistanceKm: searchParams.get("estimatedDistanceKm") || "100",
  };

  const blockedSlots = availability?.unavailableSlots || [];
  const upcomingDays = Array.from({ length: 30 }, (_, idx) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + idx);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const iso = `${yyyy}-${mm}-${dd}`;
    const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0).getTime();
    const dayEnd = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).getTime();
    const blockingSlot = blockedSlots.find((slot) => {
      const s = new Date(slot.startAt).getTime();
      const e = new Date(slot.endAt).getTime();
      return s <= dayEnd && e >= dayStart;
    });
    return {
      iso,
      dayNum: d.getDate(),
      weekday: d.toLocaleDateString("en-IN", { weekday: "short" }),
      month: d.toLocaleDateString("en-IN", { month: "short" }),
      isBlocked: Boolean(blockingSlot),
      reason: blockingSlot?.recordType || "",
    };
  });

  const handleCalendarDateSelect = (iso) => {
    setSelectedDate(iso);
    const next = new URLSearchParams(searchParams);
    next.set("pickupDate", iso);
    setSearchParams(next, { replace: true });
  };

  return (
    <>
      <Seo
        title={vehicle.vehicleName}
        description={`${vehicle.vehicleName} (${vehicle.categoryId?.name || "Vehicle"}) available in ${vehicle.city}.`}
        canonicalPath={`/vehicles/${id}`}
      />

      <PageContainer className="py-8">
        <Link
          to="/vehicles"
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:text-teal-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to vehicle search
        </Link>

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <Card className="overflow-hidden">
              <img
                src={primaryImg}
                alt={vehicle.vehicleName}
                className="h-72 w-full object-cover sm:h-96"
              />
              {vehicle.images?.length > 1 && (
                <div className="grid grid-cols-4 gap-2 p-3">
                  {vehicle.images.slice(0, 4).map((img, i) => (
                    <img
                      key={img.url + i}
                      src={img.url}
                      alt={img.caption || vehicle.vehicleName}
                      loading="lazy"
                      className="h-20 w-full rounded-xl object-cover"
                    />
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap gap-2">
                    {vehicle.categoryId?.name && (
                      <Badge tone="teal">{vehicle.categoryId.name}</Badge>
                    )}
                    <Badge tone="slate">{vehicle.operatingMode}</Badge>
                  </div>
                  <h1 className="mt-2 text-2xl font-bold text-slate-900">
                    {vehicle.vehicleName}
                  </h1>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
                    <MapPin className="h-4 w-4 text-teal-600" />
                    {vehicle.brand} {vehicle.model} ({vehicle.manufacturingYear}) •{" "}
                    {vehicle.city}
                  </p>
                </div>
              </div>

              {vehicle.description && (
                <p className="mt-4 text-sm leading-relaxed text-slate-600">
                  {vehicle.description}
                </p>
              )}

              <div className="mt-6 grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-3">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-teal-600" />
                  <span>{vehicle.seatingCapacity} Passengers</span>
                </div>
                <div className="flex items-center gap-2">
                  <Luggage className="h-4 w-4 text-teal-600" />
                  <span>{vehicle.luggageCapacity} Luggage</span>
                </div>
                <div className="flex items-center gap-2">
                  <Settings2 className="h-4 w-4 text-teal-600" />
                  <span>{vehicle.transmissionType}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Fuel className="h-4 w-4 text-teal-600" />
                  <span>{vehicle.fuelType}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Snowflake className="h-4 w-4 text-teal-600" />
                  <span>{vehicle.acAvailable ? "AC Equipped" : "Non-AC"}</span>
                </div>
              </div>

              {vehicle.features?.length > 0 && (
                <div className="mt-6">
                  <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700">
                    Amenities &amp; Features
                  </h2>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {vehicle.features.map((f) => (
                      <span
                        key={f}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                      >
                        <Check className="h-3.5 w-3.5 text-teal-600" />
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-6">
                <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700">
                  Supported Rental Services
                </h2>
                <div className="mt-2 flex flex-wrap gap-2">
                  {vehicle.serviceTypes?.map((st) => (
                    <Badge key={st} tone="slate">
                      {st.replaceAll("_", " ")}
                    </Badge>
                  ))}
                </div>
              </div>
            </Card>

            {availability && (
              <Card className="p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                    <Calendar className="h-4 w-4 text-[#0B2559]" />
                    Availability Calendar (Next 30 Days)
                  </h2>
                  <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                      Available
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                      Blocked
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#0B2559]" />
                      Selected
                    </span>
                  </div>
                </div>

                <p className="mt-1.5 text-xs text-slate-500">
                  {blockedSlots.length === 0
                    ? "All 30 upcoming days are open — tap any date to set your pickup date."
                    : `${blockedSlots.length} blocked window(s) found. Tap an available date to select pickup.`}
                </p>

                <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-8">
                  {(showAllCalendarDays ? upcomingDays : upcomingDays.slice(0, 8)).map((day) => {
                    const isSelected = selectedDate === day.iso;
                    return (
                      <button
                        key={day.iso}
                        type="button"
                        disabled={day.isBlocked}
                        onClick={() => handleCalendarDateSelect(day.iso)}
                        title={
                          day.isBlocked
                            ? `Unavailable (${day.reason})`
                            : `Select ${day.dayNum} ${day.month}`
                        }
                        className={`flex flex-col items-center justify-center rounded-xl border px-1.5 py-2 text-center transition ${
                          day.isBlocked
                            ? "cursor-not-allowed border-rose-200 bg-rose-50 text-rose-400 line-through"
                            : isSelected
                            ? "border-[#0B2559] bg-[#0B2559] text-white shadow-xs"
                            : "border-slate-200 bg-white text-slate-800 hover:border-[#0B2559] hover:bg-[#EEF3FF]"
                        }`}
                      >
                        <span
                          className={`text-[10px] font-semibold uppercase ${
                            day.isBlocked
                              ? "text-rose-400"
                              : isSelected
                              ? "text-amber-300"
                              : "text-slate-400"
                          }`}
                        >
                          {day.weekday}
                        </span>
                        <span className="text-sm font-extrabold leading-tight">
                          {day.dayNum}
                        </span>
                        <span
                          className={`text-[10px] ${
                            day.isBlocked
                              ? "text-rose-400"
                              : isSelected
                              ? "text-sky-100"
                              : "text-emerald-600"
                          }`}
                        >
                          {day.month}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setShowAllCalendarDays((v) => !v)}
                    className="rounded-xl border border-slate-200 bg-[#F4F6FC] px-4 py-1.5 text-xs font-bold text-[#0B2559] transition hover:bg-[#EEF3FF]"
                  >
                    {showAllCalendarDays ? "Show Less" : "See More (Next 30 Days)"}
                  </button>
                </div>

                {blockedSlots.length > 0 && (
                  <ul className="mt-4 space-y-2 text-xs text-slate-600">
                    {blockedSlots.map((slot, i) => (
                      <li
                        key={i}
                        className="flex items-center justify-between rounded-xl bg-rose-50/60 px-3 py-2 text-rose-800"
                      >
                        <span className="font-semibold">Unavailable ({slot.recordType})</span>
                        <span className="font-medium">
                          {formatDateTime(slot.startAt)} →{" "}
                          {formatDateTime(slot.endAt)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            )}

            <PublicReviewsSection targetType="VEHICLE" targetId={vehicle._id || id} />
          </div>

          <div className="lg:col-span-5">
            <div className="sticky top-24">
              <VehicleBookingFlow
                vehicle={vehicle}
                initialParams={initialParams}
                selectedPickupDate={selectedDate}
              />
            </div>
          </div>
        </div>
      </PageContainer>
    </>
  );
}
