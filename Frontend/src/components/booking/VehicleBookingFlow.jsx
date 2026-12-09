import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Fuel,
  Mail,
  MapPin,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { SERVICE_TYPES } from "../../constants/travel";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useDebouncedValue } from "../../hooks/useDebounce";
import { bookingService } from "../../services/booking.service";
import { pricingService } from "../../services/pricing.service";
import promotionService from "../../services/promotion.service";
import { vehicleService } from "../../services/vehicle.service";
import {
  buildIsoDateTime,
  extractApiError,
  formatCurrency,
} from "../../utils/formatters";
import Button from "../common/Button";
import Card from "../common/Card";
import Input from "../common/Input";

const FALLBACK_IMG = "/images/vehicles/sedan.jpg";
const DISTANCE_PRESETS = ["50", "100", "250"];
const QUICK_SERVICE_TABS = [
  { value: "ONE_WAY", label: "One-Way" },
  { value: "ROUND_TRIP", label: "Round Trip" },
  { value: "LOCAL_RENTAL", label: "Local" },
];

export default function VehicleBookingFlow({
  vehicle,
  initialParams = {},
  selectedPickupDate = "",
  standalonePage = false,
}) {
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const supportedServices = SERVICE_TYPES.filter((s) =>
    vehicle.serviceTypes?.includes(s.value)
  );
  const servicePills = QUICK_SERVICE_TABS.filter(
    (q) =>
      supportedServices.length === 0 ||
      supportedServices.some((s) => s.value === q.value)
  );
  const pillsToRender =
    servicePills.length > 0
      ? servicePills
      : supportedServices.slice(0, 3).map((s) => ({
          value: s.value,
          label: s.label.replace(" Trip", "").replace(" Rental", ""),
        }));

  const [step, setStep] = useState(1);
  const [loadingEstimate, setLoadingEstimate] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [availabilityResult, setAvailabilityResult] = useState(null);
  const [estimate, setEstimate] = useState(null);
  const [liveFare, setLiveFare] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  const todayIso = new Date().toISOString().slice(0, 10);

  const [trip, setTrip] = useState({
    serviceType:
      initialParams.serviceType || supportedServices[0]?.value || "ONE_WAY",
    operatingMode: "WITH_DRIVER",
    pickupCity: initialParams.pickupCity || vehicle.city || "",
    pickupAddress: "",
    dropCity: initialParams.dropCity || "",
    dropAddress: "",
    pickupDate: initialParams.pickupDate || todayIso,
    pickupTime: initialParams.pickupTime || "10:00",
    returnDate: initialParams.returnDate || "",
    returnTime: initialParams.returnTime || "18:00",
    estimatedDistanceKm: initialParams.estimatedDistanceKm || "100",
    passengerCount: initialParams.passengerCount || "2",
    luggageCount: "1",
    specialRequests: "",
  });

  useEffect(() => {
    if (selectedPickupDate) {
      setTrip((prev) =>
        prev.pickupDate === selectedPickupDate
          ? prev
          : { ...prev, pickupDate: selectedPickupDate }
      );
    }
  }, [selectedPickupDate]);

  const [contact, setContact] = useState({
    fullName: user?.fullName || "",
    email: user?.email || "",
    phone: user?.phone || "",
  });

  // Debounced background fare preview for the sticky bottom Est. Fare bar
  const debouncedPreviewParams = useDebouncedValue(
    {
      serviceType: trip.serviceType,
      pickupCity: trip.pickupCity,
      pickupDate: trip.pickupDate,
      pickupTime: trip.pickupTime,
      returnDate: trip.returnDate,
      returnTime: trip.returnTime,
      estimatedDistanceKm: trip.estimatedDistanceKm,
    },
    450
  );

  useEffect(() => {
    let active = true;
    const startAt = buildIsoDateTime(
      debouncedPreviewParams.pickupDate,
      debouncedPreviewParams.pickupTime
    );
    const endAt = buildIsoDateTime(
      debouncedPreviewParams.returnDate || debouncedPreviewParams.pickupDate,
      debouncedPreviewParams.returnTime
    );
    if (!startAt || !endAt || new Date(endAt) <= new Date(startAt)) return;

    pricingService
      .estimateFare({
        vehicleId: vehicle._id,
        serviceType: debouncedPreviewParams.serviceType,
        operatingMode: "WITH_DRIVER",
        city: debouncedPreviewParams.pickupCity || vehicle.city,
        estimatedDistanceKm: Number(
          debouncedPreviewParams.estimatedDistanceKm || 0
        ),
        startDateTime: startAt,
        endDateTime: endAt,
      })
      .then((res) => {
        if (active && res?.breakdown) {
          setLiveFare(res);
        }
      })
      .catch(() => {
        if (active) setLiveFare(null);
      });

    return () => {
      active = false;
    };
  }, [debouncedPreviewParams, vehicle._id, vehicle.city]);

  const handleCheckAndEstimate = async (e) => {
    e?.preventDefault();
    setErrorMsg("");

    const startAt = buildIsoDateTime(trip.pickupDate, trip.pickupTime);
    const endAt = buildIsoDateTime(
      trip.returnDate || trip.pickupDate,
      trip.returnTime
    );

    if (!startAt || !endAt || new Date(endAt) <= new Date(startAt)) {
      setErrorMsg("Please provide valid pickup and return date/time.");
      return;
    }

    setLoadingEstimate(true);
    try {
      const avail = await vehicleService.checkAvailability({
        vehicleId: vehicle._id,
        startAt,
        endAt,
        serviceType: trip.serviceType,
        operatingMode: trip.operatingMode,
        city: trip.pickupCity,
        estimatedDistanceKm: Number(trip.estimatedDistanceKm || 0),
      });
      setAvailabilityResult(avail);

      if (!avail.available) {
        setErrorMsg(avail.reason || "Vehicle is unavailable for these dates.");
        setLoadingEstimate(false);
        return;
      }

      const est = await pricingService.estimateFare({
        vehicleId: vehicle._id,
        serviceType: trip.serviceType,
        operatingMode: trip.operatingMode,
        city: trip.pickupCity,
        estimatedDistanceKm: Number(trip.estimatedDistanceKm || 0),
        startDateTime: startAt,
        endDateTime: endAt,
      });
      setEstimate(est);
      setLiveFare(est);
      setStep(2);
    } catch (err) {
      setErrorMsg(extractApiError(err, "Unable to calculate fare estimate"));
    } finally {
      setLoadingEstimate(false);
    }
  };

  const handleConfirmBooking = async () => {
    if (!isAuthenticated) {
      toast.info("Please sign in to confirm your booking.");
      navigate("/login");
      return;
    }

    setErrorMsg("");
    setSubmittingBooking(true);
    try {
      const startAt = buildIsoDateTime(trip.pickupDate, trip.pickupTime);
      const endAt = buildIsoDateTime(
        trip.returnDate || trip.pickupDate,
        trip.returnTime
      );

      const { booking } = await bookingService.createBooking({
        vehicleId: vehicle._id,
        serviceType: trip.serviceType,
        operatingMode: trip.operatingMode,
        pickupLocation: {
          city: trip.pickupCity,
          address: trip.pickupAddress || trip.pickupCity,
        },
        dropLocation: trip.dropCity
          ? { city: trip.dropCity, address: trip.dropAddress || trip.dropCity }
          : undefined,
        startAt,
        endAt,
        passengerCount: Number(trip.passengerCount),
        luggageCount: Number(trip.luggageCount || 0),
        contactDetails: {
          fullName: contact.fullName || user?.fullName,
          email: contact.email || user?.email,
          phone: contact.phone || user?.phone,
        },
        specialRequests: trip.specialRequests,
        estimatedDistanceKm: Number(trip.estimatedDistanceKm || 0),
        couponCode: appliedCoupon?.code || undefined,
        idempotencyKey: `web-${vehicle._id}-${startAt}-${Date.now()}`,
      });

      toast.success(`Booking ${booking.bookingReference} created!`);
      navigate(`/account/bookings/${booking._id}`);
    } catch (err) {
      setErrorMsg(extractApiError(err, "Failed to create booking"));
    } finally {
      setSubmittingBooking(false);
    }
  };

  const thumb =
    vehicle.images?.find((i) => i.isPrimary)?.url ||
    vehicle.images?.[0]?.url ||
    FALLBACK_IMG;

  const stepTitle =
    step === 1
      ? "Trip Details"
      : step === 2
      ? "Passenger Details"
      : "Review & Confirm";

  const maxSeats = Math.max(1, Number(vehicle.seatingCapacity || 4));
  const passengerOptions =
    maxSeats <= 4
      ? Array.from({ length: maxSeats }, (_, i) => i + 1)
      : [1, 2, 4, maxSeats];

  const luggagePresets = [
    { value: "0", label: "Cabin Only" },
    { value: "2", label: "1-2 Bags" },
    { value: "3", label: "3+ Bags" },
  ];

  const formattedPickupDate = trip.pickupDate
    ? new Date(`${trip.pickupDate}T00:00:00`).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "";

  const handleStep2Continue = (e) => {
    e?.preventDefault();
    setErrorMsg("");
    if (!contact.fullName?.trim() || !contact.phone?.trim() || !contact.email?.trim()) {
      setErrorMsg("Please enter passenger full name, mobile number, and email address.");
      return;
    }
    setStep(3);
  };

  const previewAmount =
    appliedCoupon?.finalPayableAmount ??
    estimate?.breakdown?.nonRefundableEstimatedTotal ??
    liveFare?.breakdown?.nonRefundableEstimatedTotal;

  const showReturnDate =
    trip.serviceType === "ROUND_TRIP" ||
    trip.serviceType === "MULTI_DAY_RENTAL";

  return (
    <div className={standalonePage ? "pb-24" : ""}>
      {/* Top App Header + 3-Step Progress Bar */}
      <div className="mb-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {standalonePage && (
              <button
                type="button"
                onClick={() => {
                  if (step > 1) {
                    setStep(step - 1);
                  } else if (window.history.length > 1) {
                    navigate(-1);
                  } else {
                    navigate(`/vehicles/${vehicle._id}`);
                  }
                }}
                aria-label="Back"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-800 shadow-xs transition active:scale-95"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <div>
              <h1 className="font-display text-lg font-black text-slate-900 sm:text-xl">
                {stepTitle}
              </h1>
              <p className="text-xs text-slate-500">
                Live availability • Server-verified pricing
              </p>
            </div>
          </div>

          <span className="shrink-0 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-[#0D5C53]">
            Step {step}/3
          </span>
        </div>

        {/* 3-Segment Progress Bar */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1 rounded-full transition-colors ${
                step >= s ? "bg-[#0D5C53]" : "bg-slate-200"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Compact Selected Vehicle Card (Shown in Standalone Page) */}
      {standalonePage && step === 1 && (
        <div className="mb-4 flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
          <img
            src={thumb}
            alt={vehicle.vehicleName}
            className="h-14 w-20 shrink-0 rounded-xl object-cover"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-sm font-extrabold text-slate-900">
                {vehicle.vehicleName}
              </p>
              {vehicle.categoryId?.name && (
                <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                  {vehicle.categoryId.name}
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Users className="h-3.5 w-3.5 text-[#0D5C53]" />
                {vehicle.seatingCapacity} Seater
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Fuel className="h-3.5 w-3.5 text-[#0D5C53]" />
                {vehicle.fuelType}
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#0D5C53]" />
                {vehicle.city}
              </span>
            </div>
          </div>
        </div>
      )}

      {standalonePage && step > 1 && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src={thumb}
              alt={vehicle.vehicleName}
              className="h-12 w-16 shrink-0 rounded-xl object-cover"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold text-slate-900">
                {vehicle.vehicleName}
              </p>
              <p className="truncate text-xs text-slate-500">
                {trip.pickupCity || vehicle.city} • {trip.estimatedDistanceKm || 0} km
                {formattedPickupDate ? ` • ${formattedPickupDate}` : ""}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setStep(1)}
            className="shrink-0 text-xs font-bold text-[#0D5C53] hover:underline"
          >
            Edit
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 sm:text-sm">
          {errorMsg}
        </div>
      )}

      {step === 1 && (
        <form
          id="vehicle-step1-form"
          onSubmit={handleCheckAndEstimate}
          className="space-y-4"
        >
          {/* Card 1: Route & Pickup with Timeline */}
          <Card className="rounded-2xl p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-slate-900">
                Route &amp; Pickup
              </h2>
              <span className="text-[11px] font-medium text-slate-400">
                {vehicle.model || vehicle.brand} Base: {vehicle.city}
              </span>
            </div>

            <div className="relative pl-6">
              {/* Vertical Dotted Timeline */}
              <span className="absolute left-1.5 top-8 h-3 w-3 rounded-full bg-[#0D5C53]" />
              <span className="absolute bottom-7 left-[11px] top-11 border-l-2 border-dashed border-slate-200" />
              <span className="absolute bottom-5 left-1.5 h-3 w-3 rounded-full border-2 border-amber-600 bg-white" />

              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Pickup City
                  </label>
                  <input
                    type="text"
                    required
                    value={trip.pickupCity}
                    onChange={(e) =>
                      setTrip({ ...trip, pickupCity: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-[#0D5C53] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Pickup Address
                  </label>
                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 focus-within:border-[#0D5C53]">
                    <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Landmark / Airport / Hotel"
                      value={trip.pickupAddress}
                      onChange={(e) =>
                        setTrip({ ...trip, pickupAddress: e.target.value })
                      }
                      className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-600">
                      Drop City
                    </label>
                    <span className="text-[11px] text-slate-400">Optional</span>
                  </div>
                  <input
                    type="text"
                    placeholder="e.g. Prayagraj, Ayodhya, or local"
                    value={trip.dropCity}
                    onChange={(e) =>
                      setTrip({ ...trip, dropCity: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0D5C53]"
                  />
                </div>
              </div>
            </div>
          </Card>

          {/* Card 2: Schedule & Distance */}
          <Card className="rounded-2xl p-4 sm:p-5">
            <h2 className="mb-3 text-sm font-extrabold text-slate-900">
              Schedule &amp; Distance
            </h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Pickup Date
                </label>
                <input
                  type="date"
                  required
                  value={trip.pickupDate}
                  onChange={(e) =>
                    setTrip({ ...trip, pickupDate: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-[#0D5C53]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Est. Distance (km)
                </label>
                <div className="flex items-center rounded-xl border border-slate-200 bg-white px-3 py-2.5 focus-within:border-[#0D5C53]">
                  <input
                    type="number"
                    min="0"
                    value={trip.estimatedDistanceKm}
                    onChange={(e) =>
                      setTrip({
                        ...trip,
                        estimatedDistanceKm: e.target.value,
                      })
                    }
                    className="w-full bg-transparent text-sm font-semibold text-slate-900 outline-none"
                  />
                  <span className="text-xs font-medium text-slate-400">km</span>
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">
                Quick presets:
              </span>
              <div className="flex gap-1.5">
                {DISTANCE_PRESETS.map((km) => {
                  const active = String(trip.estimatedDistanceKm) === km;
                  return (
                    <button
                      key={km}
                      type="button"
                      onClick={() =>
                        setTrip({ ...trip, estimatedDistanceKm: km })
                      }
                      className={`rounded-lg px-3 py-1 text-xs font-bold transition ${
                        active
                          ? "bg-[#0D5C53] text-white shadow-xs"
                          : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {km}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Pickup Time
                </label>
                <input
                  type="time"
                  required
                  value={trip.pickupTime}
                  onChange={(e) =>
                    setTrip({ ...trip, pickupTime: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-[#0D5C53]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Passengers
                </label>
                <input
                  type="number"
                  min="1"
                  max={vehicle.seatingCapacity}
                  required
                  value={trip.passengerCount}
                  onChange={(e) =>
                    setTrip({ ...trip, passengerCount: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-[#0D5C53]"
                />
              </div>
            </div>

            {showReturnDate && (
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="min-w-0">
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Return Date
                  </label>
                  <input
                    type="date"
                    required
                    value={trip.returnDate}
                    onChange={(e) =>
                      setTrip({ ...trip, returnDate: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-[#0D5C53]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Return Time
                  </label>
                  <input
                    type="time"
                    required
                    value={trip.returnTime}
                    onChange={(e) =>
                      setTrip({ ...trip, returnTime: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-[#0D5C53]"
                  />
                </div>
              </div>
            )}
          </Card>

          {/* Card 3: Trip Options */}
          <Card className="rounded-2xl p-4 sm:p-5">
            <h2 className="mb-3 text-sm font-extrabold text-slate-900">
              Trip Options
            </h2>

            <div>
              <p className="mb-2 text-xs font-semibold text-slate-600">
                Service Type
              </p>
              <div className="grid grid-cols-3 gap-2">
                {pillsToRender.map((pill) => {
                  const active = trip.serviceType === pill.value;
                  return (
                    <button
                      key={pill.value}
                      type="button"
                      onClick={() =>
                        setTrip({ ...trip, serviceType: pill.value })
                      }
                      className={`rounded-xl border px-2 py-2.5 text-xs font-bold transition ${
                        active
                          ? "border-[#0D5C53] bg-[#0D5C53] text-white shadow-xs"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {pill.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-3">
              <p className="mb-2 text-xs font-semibold text-slate-600">
                Driver Included
              </p>
              <div className="inline-flex items-center gap-2 rounded-xl bg-[#0D5C53] px-4 py-2 text-xs font-bold text-white">
                <UserCheck className="h-3.5 w-3.5" />
                With Experienced Chauffeur
              </div>
            </div>
          </Card>

          {!standalonePage && (
            <Button type="submit" className="w-full" disabled={loadingEstimate}>
              {loadingEstimate
                ? "Checking Availability & Fare..."
                : "Continue to Step 2 →"}
            </Button>
          )}
        </form>
      )}

      {step === 2 && (
        <form
          id="vehicle-step2-form"
          onSubmit={handleStep2Continue}
          className="space-y-4"
        >
          {/* Card 1: Lead Passenger */}
          <Card className="rounded-2xl p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-slate-900">
                Lead Passenger
              </h2>
              <span className="text-[11px] font-medium text-slate-400">
                Driver updates sent here
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Aarav Sharma"
                  value={contact.fullName}
                  onChange={(e) =>
                    setContact({ ...contact, fullName: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0D5C53]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Mobile Number
                </label>
                <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 focus-within:border-[#0D5C53]">
                  <span className="text-sm font-semibold text-slate-500">
                    +91
                  </span>
                  <input
                    type="tel"
                    required
                    placeholder="98765 43210"
                    value={contact.phone}
                    onChange={(e) =>
                      setContact({ ...contact, phone: e.target.value })
                    }
                    className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Email Address
                </label>
                <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 focus-within:border-[#0D5C53]">
                  <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                  <input
                    type="email"
                    required
                    placeholder="aarav.sharma@email.com"
                    value={contact.email}
                    onChange={(e) =>
                      setContact({ ...contact, email: e.target.value })
                    }
                    className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 outline-none"
                  />
                </div>
              </div>
            </div>
          </Card>

          {/* Card 2: Passengers & Luggage */}
          <Card className="rounded-2xl p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-slate-900">
                Passengers &amp; Luggage
              </h2>
              <span className="text-[11px] font-medium text-slate-400">
                Max {maxSeats} seats
              </span>
            </div>

            <div className="space-y-3.5">
              <div>
                <p className="mb-2 text-xs font-semibold text-slate-600">
                  Number of Passengers
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {passengerOptions.map((num) => {
                    const active = Number(trip.passengerCount) === num;
                    return (
                      <button
                        key={num}
                        type="button"
                        onClick={() =>
                          setTrip({ ...trip, passengerCount: String(num) })
                        }
                        className={`rounded-xl border py-2 text-xs font-bold transition ${
                          active
                            ? "border-[#0D5C53] bg-[#0D5C53] text-white shadow-xs"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {num}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-slate-600">
                  Luggage
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {luggagePresets.map((lug) => {
                    const active = String(trip.luggageCount) === lug.value;
                    return (
                      <button
                        key={lug.value}
                        type="button"
                        onClick={() =>
                          setTrip({ ...trip, luggageCount: lug.value })
                        }
                        className={`rounded-xl border px-2 py-2 text-xs font-bold transition ${
                          active
                            ? "border-[#0D5C53] bg-[#0D5C53] text-white shadow-xs"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {lug.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-600">
                    Special Requests
                  </label>
                  <span className="text-[11px] text-slate-400">Optional</span>
                </div>
                <input
                  type="text"
                  placeholder="Flight number, child seat, or extra stop"
                  value={trip.specialRequests}
                  onChange={(e) =>
                    setTrip({ ...trip, specialRequests: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0D5C53]"
                />
              </div>
            </div>
          </Card>

          {!standalonePage && (
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep(1)}
                className="flex-1"
              >
                Edit Trip
              </Button>
              <Button type="submit" className="flex-1">
                Review &amp; Confirm →
              </Button>
            </div>
          )}
        </form>
      )}

      {step === 3 && estimate && (
        <Card className="space-y-4 rounded-2xl p-4 sm:p-5">
          {!isAuthenticated && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              You must{" "}
              <Link to="/login" className="font-semibold underline">
                sign in
              </Link>{" "}
              or{" "}
              <Link to="/register" className="font-semibold underline">
                create a customer account
              </Link>{" "}
              to confirm your booking.
            </div>
          )}

          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 sm:text-sm">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            Vehicle available (checked{" "}
            {availabilityResult?.checkedAt ? "just now" : "live"})
          </div>

          <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">Base Fare</span>
              <span className="font-semibold text-slate-900">
                {formatCurrency(estimate.breakdown.baseFare, estimate.currency)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Distance Charges</span>
              <span className="font-semibold text-slate-900">
                {formatCurrency(
                  estimate.breakdown.distanceCharges,
                  estimate.currency
                )}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Duration Charges</span>
              <span className="font-semibold text-slate-900">
                {formatCurrency(
                  estimate.breakdown.durationCharges,
                  estimate.currency
                )}
              </span>
            </div>
            {estimate.breakdown.driverCharges > 0 && (
              <div className="flex justify-between">
                <span className="text-slate-600">Driver Allowance</span>
                <span className="font-semibold text-slate-900">
                  {formatCurrency(
                    estimate.breakdown.driverCharges,
                    estimate.currency
                  )}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-600">
                Taxes ({estimate.breakdown.taxes.gstPercentage}% GST)
              </span>
              <span className="font-semibold text-slate-900">
                {formatCurrency(
                  estimate.breakdown.taxes.taxAmount,
                  estimate.currency
                )}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-extrabold text-slate-900">
              <span>Estimated Rental Total</span>
              <span>
                {formatCurrency(
                  estimate.breakdown.nonRefundableEstimatedTotal,
                  estimate.currency
                )}
              </span>
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-slate-200 p-3">
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <Input
                  label="Promo / Coupon Code (Optional)"
                  placeholder="e.g. SUMMER15"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                />
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={async () => {
                  if (!couponCode.trim()) return;
                  try {
                    const c = await promotionService.validateCoupon({
                      code: couponCode.trim(),
                      bookingCategory: "VEHICLE_RENTAL",
                      vehicleCategoryId:
                        vehicle.categoryId?._id ||
                        vehicle.categoryId ||
                        undefined,
                      bookingAmount:
                        estimate?.breakdown?.estimatedTotalPayable || 0,
                    });
                    setAppliedCoupon(c);
                    toast.success(
                      `Coupon ${c.code} applied (-${formatCurrency(c.discountAmount)})`
                    );
                  } catch (err) {
                    setAppliedCoupon(null);
                    toast.error(extractApiError(err, "Invalid coupon code"));
                  }
                }}
              >
                Apply
              </Button>
            </div>
            {appliedCoupon && (
              <div className="flex justify-between text-xs font-semibold text-emerald-700">
                <span>Coupon {appliedCoupon.code} Discount</span>
                <span>
                  -{formatCurrency(appliedCoupon.discountAmount)} (Payable:{" "}
                  {formatCurrency(appliedCoupon.finalPayableAmount)})
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#0D5C53]" />
            Vehicle number &amp; driver details will be shared 4 hours before
            your pickup.
          </div>

          {!standalonePage && (
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setStep(2)}
                className="flex-1"
              >
                Back
              </Button>
              <Button
                onClick={handleConfirmBooking}
                disabled={submittingBooking}
                className="flex-1"
              >
                {submittingBooking
                  ? "Creating Booking..."
                  : "Confirm Booking Request"}
              </Button>
            </div>
          )}
        </Card>
      )}

      {/* Sticky Bottom Fare + Action Bar (Matches Reference UI) */}
      {standalonePage && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-md">
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">
                Est. Fare
              </p>
              {previewAmount ? (
                <p className="flex items-baseline gap-1.5">
                  <span className="font-display text-xl font-black text-slate-900">
                    {formatCurrency(previewAmount)}
                  </span>
                  <span className="text-[11px] font-bold text-[#0D5C53]">
                    Verified
                  </span>
                </p>
              ) : (
                <p className="text-sm font-bold text-slate-700">
                  Live pricing
                </p>
              )}
            </div>

            {step === 1 && (
              <button
                type="submit"
                form="vehicle-step1-form"
                disabled={loadingEstimate}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0D5C53] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#094740] active:scale-95 disabled:opacity-60"
              >
                {loadingEstimate ? "Checking..." : "Continue to Step 2"}
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            {step === 2 && (
              <button
                type="submit"
                form="vehicle-step2-form"
                className="inline-flex items-center gap-2 rounded-xl bg-[#0D5C53] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#094740] active:scale-95"
              >
                Review &amp; Confirm
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            {step === 3 && (
              <button
                type="button"
                disabled={submittingBooking}
                onClick={handleConfirmBooking}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0D5C53] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#094740] active:scale-95 disabled:opacity-60"
              >
                {submittingBooking ? "Confirming..." : "Confirm Booking"}
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
