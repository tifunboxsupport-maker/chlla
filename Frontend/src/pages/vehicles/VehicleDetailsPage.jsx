import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  Check,
  ChevronLeft,
  Clock,
  Fuel,
  Luggage,
  MapPin,
  Settings2,
  Share2,
  Snowflake,
  Users,
} from "lucide-react";
import VehicleBookingFlow from "../../components/booking/VehicleBookingFlow";
import { PublicReviewsSection } from "../../components/reviews/PublicReviewsSection";
import Badge from "../../components/common/Badge";
import Seo from "../../components/common/Seo";
import { ErrorState, LoadingState } from "../../components/common/StateViews";
import PageContainer from "../../components/layout/PageContainer";
import { useToast } from "../../context/ToastContext";
import { vehicleService } from "../../services/vehicle.service";
import { extractApiError } from "../../utils/formatters";

const FALLBACK_IMG = "/images/vehicles/sedan.jpg";

export default function VehicleDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const [vehicle, setVehicle] = useState(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [expandedDesc, setExpandedDesc] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const veh = await vehicleService.getVehicleById(id);
        if (!active) return;
        setVehicle(veh);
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

  const gallery =
    vehicle.images?.length > 0
      ? vehicle.images.map((i) => i.url).filter(Boolean)
      : [FALLBACK_IMG];
  const heroImage = gallery[activeImageIdx] || gallery[0] || FALLBACK_IMG;

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: vehicle.vehicleName, url: shareUrl });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Vehicle link copied to clipboard");
    } catch {
      toast.info("Share this URL: " + shareUrl);
    }
  };

  const initialParams = {
    pickupCity: searchParams.get("pickupCity") || vehicle.city,
    dropCity: searchParams.get("dropCity") || "",
    pickupDate: searchParams.get("pickupDate") || "",
    pickupTime: searchParams.get("pickupTime") || "10:00",
    returnDate: searchParams.get("returnDate") || "",
    returnTime: searchParams.get("returnTime") || "18:00",
    serviceType: searchParams.get("serviceType") || "",
    operatingMode: searchParams.get("operatingMode") || "",
    passengerCount: searchParams.get("passengerCount") || "2",
    estimatedDistanceKm: searchParams.get("estimatedDistanceKm") || "100",
  };

  return (
    <>
      <Seo
        title={vehicle.vehicleName}
        description={`${vehicle.vehicleName} (${vehicle.categoryId?.name || "Vehicle"}) available in ${vehicle.city}.`}
        canonicalPath={`/vehicles/${id}`}
      />

      <div className="min-h-screen bg-slate-50 pb-28 sm:py-6">
        <div className="mx-auto max-w-5xl">
          {/* Top Hero Image (Edge-to-Edge on Mobile, Rounded on Desktop) */}
          <div className="relative h-[300px] w-full overflow-hidden bg-slate-900 sm:h-[380px] sm:rounded-3xl">
            <img
              src={heroImage}
              alt={vehicle.vehicleName}
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/35" />

            {/* Floating Top Controls */}
            <div className="absolute inset-x-4 top-4 flex items-center justify-between">
              <button
                type="button"
                onClick={() =>
                  window.history.length > 1 ? navigate(-1) : navigate("/vehicles")
                }
                aria-label="Back"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-slate-900 shadow-md backdrop-blur-xs transition hover:bg-white"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={handleShare}
                aria-label="Share vehicle"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-slate-900 shadow-md backdrop-blur-xs transition hover:bg-white"
              >
                <Share2 className="h-4 w-4" />
              </button>
            </div>

            {gallery.length > 1 && (
              <div className="absolute bottom-10 right-4 flex items-center gap-1.5">
                {gallery.slice(0, 4).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    aria-label={`Photo ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all ${
                      activeImageIdx === idx ? "w-5 bg-white" : "w-1.5 bg-white/55"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Overlapping Rounded-Top White Content Sheet */}
          <div className="relative z-10 -mt-7 rounded-t-[28px] bg-white px-4 pb-8 pt-6 shadow-sm sm:mt-4 sm:rounded-3xl sm:border sm:border-slate-200/80 sm:p-7">
            <div className="grid gap-8 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                {/* Title & Specs Header */}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    {vehicle.categoryId?.name && (
                      <Badge tone="teal">{vehicle.categoryId.name}</Badge>
                    )}
                    <Badge tone="emerald">Available</Badge>
                  </div>
                  <h1 className="mt-2 font-display text-xl font-black tracking-tight text-slate-900 sm:text-2xl">
                    {vehicle.vehicleName}
                  </h1>
                  <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-500 sm:text-sm">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0B2559]" />
                    {vehicle.brand} {vehicle.model} • {vehicle.city}
                  </p>
                </div>

                {/* Photo Thumbnails */}
                {gallery.length > 1 && (
                  <div className="grid grid-cols-4 gap-2.5">
                    {gallery.slice(0, 4).map((url, idx) => (
                      <button
                        key={url + idx}
                        type="button"
                        onClick={() => setActiveImageIdx(idx)}
                        className={`overflow-hidden rounded-2xl border-2 transition ${
                          activeImageIdx === idx
                            ? "border-[#0B2559]"
                            : "border-transparent opacity-80 hover:opacity-100"
                        }`}
                      >
                        <img
                          src={url}
                          alt={vehicle.vehicleName}
                          loading="lazy"
                          className="h-16 w-full object-cover sm:h-20"
                        />
                      </button>
                    ))}
                  </div>
                )}

                {vehicle.description && (
                  <div>
                    <p
                      className={`text-sm leading-relaxed text-slate-600 ${
                        !expandedDesc ? "line-clamp-3" : ""
                      }`}
                    >
                      {vehicle.description}
                    </p>
                    {vehicle.description.length > 140 && (
                      <button
                        type="button"
                        onClick={() => setExpandedDesc((v) => !v)}
                        className="mt-1 text-xs font-bold text-[#0B2559] hover:underline"
                      >
                        {expandedDesc ? "Show less" : "Read more"}
                      </button>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4 text-xs font-medium text-slate-700 sm:grid-cols-3 sm:text-sm">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-[#0B2559]" />
                    <span>{vehicle.seatingCapacity} Seats</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Luggage className="h-4 w-4 text-[#0B2559]" />
                    <span>{vehicle.luggageCapacity} Bags</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Settings2 className="h-4 w-4 text-[#0B2559]" />
                    <span>{vehicle.transmissionType}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Fuel className="h-4 w-4 text-[#0B2559]" />
                    <span>{vehicle.fuelType}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Snowflake className="h-4 w-4 text-[#0B2559]" />
                    <span>{vehicle.acAvailable ? "AC Equipped" : "Non-AC"}</span>
                  </div>
                </div>

                {vehicle.features?.length > 0 && (
                  <div>
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Amenities &amp; Features
                    </h2>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {vehicle.features.map((f) => (
                        <span
                          key={f}
                          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700"
                        >
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          {f}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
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

                <div className="flex items-start gap-2.5 rounded-2xl border border-teal-100 bg-teal-50/70 px-3.5 py-3 text-xs text-teal-900">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                  <span>
                    Vehicle registration number and driver contact details are assigned and shared{" "}
                    <strong>4 hours before your pickup time</strong>.
                  </span>
                </div>

                <PublicReviewsSection targetType="VEHICLE" targetId={vehicle._id || id} />
              </div>

              <div id="vehicle-booking-section" className="hidden lg:col-span-5 lg:block">
                <div className="sticky top-24">
                  <VehicleBookingFlow
                    vehicle={vehicle}
                    initialParams={initialParams}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Mobile/Tablet Bottom Book Bar (Matching TourDetailsPage) */}
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden">
          <div className="mx-auto flex max-w-md items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">
                {vehicle.brand} {vehicle.model}
              </p>
              <p className="font-display text-base font-black text-slate-900">
                {vehicle.seatingCapacity} Seater • {vehicle.city}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const qs = searchParams.toString();
                navigate(`/vehicles/${id}/book${qs ? `?${qs}` : ""}`);
              }}
              className="rounded-2xl bg-[#0B2559] px-6 py-3 text-sm font-bold text-white shadow-md transition active:scale-95"
            >
              Book Now
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
