import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Calculator, Car, CheckCircle2, Compass, Hotel, MapPin, Users, X } from "lucide-react";
import Seo from "../../components/common/Seo";
import { ErrorState, LoadingState } from "../../components/common/StateViews";
import { useToast } from "../../context/ToastContext";
import { b2bService } from "../../services/b2b.service";
import { buildIsoDateTime, extractApiError, formatCurrency } from "../../utils/formatters";
import { openRazorpayCheckout } from "../../utils/razorpay";

const SERVICE_TYPES = [
  { value: "ONE_WAY", label: "One-Way" },
  { value: "ROUND_TRIP", label: "Round-Trip" },
  { value: "LOCAL_HOURLY", label: "Local / Hourly" },
  { value: "AIRPORT_TRANSFER", label: "Airport Transfer" },
  { value: "OUTSTATION", label: "Multi-Day / Outstation" },
];

export default function B2BCataloguePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") === "tours" ? "tours" : "vehicles";
  const [activeTab, setActiveTab] = useState(initialTab);
  const [catalogue, setCatalogue] = useState({ account: null, vehicles: [], tours: [] });
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Booking Modal State
  const [selectedProduct, setSelectedProduct] = useState(null); // { type: "VEHICLE" | "TOUR", item }
  const [bookingForm, setBookingForm] = useState({
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    passengers: 2,
    adults: 2,
    children: 0,
    serviceType: "ONE_WAY",
    operatingMode: "WITH_DRIVER",
    pickupCity: "Varanasi",
    pickupAddress: "",
    dropCity: "Ayodhya",
    dropAddress: "",
    startDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    estimatedDistanceKm: 200,
    customerSellingPrice: "",
    b2bCustomerId: "",
    paymentArrangement: "FULL_PAYMENT",
    specialRequirements: "",
  });
  const [savedCustomers, setSavedCustomers] = useState([]);
  const [quote, setQuote] = useState(null);
  const [quoting, setQuoting] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    Promise.all([b2bService.getPricingCatalogue(), b2bService.listCustomers()])
      .then(([catRes, custRes]) => {
        if (active) {
          setCatalogue(catRes);
          setSavedCustomers(custRes.customers || []);
        }
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, "Unable to load B2B catalogue"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const vehicleCategories = useMemo(() => {
    const cats = new Set((catalogue.vehicles || []).map((v) => v.category).filter(Boolean));
    return ["ALL", ...Array.from(cats)];
  }, [catalogue.vehicles]);

  const filteredVehicles = useMemo(() => {
    if (categoryFilter === "ALL") return catalogue.vehicles || [];
    return (catalogue.vehicles || []).filter((v) => v.category === categoryFilter);
  }, [catalogue.vehicles, categoryFilter]);

  const openBookingModal = (type, item) => {
    setSelectedProduct({ type, item });
    setQuote(null);
    setBookingForm((prev) => ({
      ...prev,
      customerSellingPrice: "",
      operatingMode: item?.selfDriveAllowed ? prev.operatingMode : "WITH_DRIVER",
    }));
  };

  const handleCalculateQuote = async () => {
    if (!selectedProduct) return;
    setQuoting(true);
    try {
      const payload =
        selectedProduct.type === "VEHICLE"
          ? {
              productType: "VEHICLE_RENTAL",
              vehicleId: selectedProduct.item._id,
              serviceType: bookingForm.serviceType,
              operatingMode: bookingForm.operatingMode,
              startAt: buildIsoDateTime(bookingForm.startDate, "09:00"),
              endAt: buildIsoDateTime(bookingForm.endDate, "21:00"),
              estimatedDistanceKm: Number(bookingForm.estimatedDistanceKm || 100),
              customerSellingPrice: bookingForm.customerSellingPrice
                ? Number(bookingForm.customerSellingPrice)
                : undefined,
            }
          : {
              productType: "TOUR_PACKAGE",
              tourPackageId: selectedProduct.item._id,
              travelDate: buildIsoDateTime(bookingForm.startDate, "08:00"),
              adults: Number(bookingForm.adults || 1),
              children: Number(bookingForm.children || 0),
              customerSellingPrice: bookingForm.customerSellingPrice
                ? Number(bookingForm.customerSellingPrice)
                : undefined,
            };

      const res = await b2bService.calculateQuote(payload);
      setQuote(res.b2bQuote);
    } catch (err) {
      toast.error(extractApiError(err, "Unable to calculate quote"));
    } finally {
      setQuoting(false);
    }
  };

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!selectedProduct) return;
    if (!bookingForm.customerName.trim() || !bookingForm.customerPhone.trim()) {
      toast.error("Customer name and phone number are required");
      return;
    }

    setSubmitting(true);
    try {
      let created;
      if (selectedProduct.type === "VEHICLE") {
        created = await b2bService.createVehicleBooking({
          vehicleId: selectedProduct.item._id,
          serviceType: bookingForm.serviceType,
          operatingMode: bookingForm.operatingMode,
          startAt: buildIsoDateTime(bookingForm.startDate, "09:00"),
          endAt: buildIsoDateTime(bookingForm.endDate, "21:00"),
          pickupLocation: {
            city: bookingForm.pickupCity,
            address: bookingForm.pickupAddress || bookingForm.pickupCity,
          },
          dropLocation: {
            city: bookingForm.dropCity,
            address: bookingForm.dropAddress || bookingForm.dropCity,
          },
          estimatedDistanceKm: Number(bookingForm.estimatedDistanceKm || 100),
          passengerCount: Number(bookingForm.passengers || 1),
          customerSellingPrice: bookingForm.customerSellingPrice
            ? Number(bookingForm.customerSellingPrice)
            : undefined,
          b2bCustomerId: bookingForm.b2bCustomerId || undefined,
          paymentArrangement: bookingForm.paymentArrangement || "FULL_PAYMENT",
          customerDetails: {
            fullName: bookingForm.customerName.trim(),
            phone: bookingForm.customerPhone.trim(),
            email: bookingForm.customerEmail.trim() || undefined,
          },
          specialRequests: bookingForm.specialRequirements.trim() || undefined,
        });
      } else {
        created = await b2bService.createTourBooking({
          tourPackageId: selectedProduct.item._id,
          travelDate: buildIsoDateTime(bookingForm.startDate, "08:00"),
          adults: Number(bookingForm.adults || 1),
          children: Number(bookingForm.children || 0),
          pickupCity: bookingForm.pickupCity,
          pickupAddress: bookingForm.pickupAddress || bookingForm.pickupCity,
          customerSellingPrice: bookingForm.customerSellingPrice
            ? Number(bookingForm.customerSellingPrice)
            : undefined,
          b2bCustomerId: bookingForm.b2bCustomerId || undefined,
          paymentArrangement: bookingForm.paymentArrangement || "FULL_PAYMENT",
          customerDetails: {
            fullName: bookingForm.customerName.trim(),
            phone: bookingForm.customerPhone.trim(),
            email: bookingForm.customerEmail.trim() || undefined,
          },
          specialRequests: bookingForm.specialRequirements.trim() || undefined,
        });
      }

      setSelectedProduct(null);
      if (bookingForm.paymentArrangement === "CREDIT_TERMS") {
        toast.success(
          `Booking ${created.booking?.bookingReference} confirmed on Credit Terms! +${formatCurrency(created.commission?.commissionAmount || 0)} wallet commission.`
        );
        navigate("/b2b/bookings");
      } else {
        await openRazorpayCheckout({
          bookingId: created.booking._id,
          bookingReference: created.booking.bookingReference,
          description: `B2B ${selectedProduct.type === "VEHICLE" ? "Vehicle" : "Tour"} Booking`,
          prefill: {
            name: bookingForm.customerName.trim(),
            email: bookingForm.customerEmail.trim(),
            contact: bookingForm.customerPhone.trim(),
          },
          onSuccess: () => {
            toast.success(
              `Payment verified! +${formatCurrency(created.commission?.commissionAmount || 0)} credited to wallet.`
            );
            navigate("/b2b/bookings");
          },
          onError: (msg) => {
            toast.error(msg || "Payment pending. Retry anytime from B2B Bookings.");
            navigate("/b2b/bookings");
          },
          onDismiss: () => {
            toast.info("Booking saved. You can complete Razorpay payment from B2B Bookings.");
            navigate("/b2b/bookings");
          },
        });
      }
    } catch (err) {
      toast.error(extractApiError(err, "Booking creation failed"));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState message="Loading exclusive B2B rates..." />;
  if (error) return <ErrorState title="Catalogue Unavailable" message={error} />;

  return (
    <>
      <Seo title="B2B Catalogue & Booking" canonicalPath="/b2b/catalogue" />

      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-black text-slate-900">
              B2B Rates &amp; Booking Desk
            </h1>
            <p className="text-xs text-slate-500">
              Plan: <span className="font-bold text-[#0B2559]">{catalogue.account?.pricingPlan}</span> •
              Commission: <span className="font-bold text-emerald-700">{catalogue.account?.commissionMethod}</span>.
              All rates are server-verified.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => switchTab("vehicles")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
                activeTab === "vehicles" ? "bg-[#0B2559] text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Car className="h-4 w-4" />
              Vehicle Rentals ({catalogue.vehicles?.length || 0})
            </button>
            <button
              type="button"
              onClick={() => switchTab("tours")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
                activeTab === "tours" ? "bg-[#0B2559] text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Compass className="h-4 w-4" />
              Tour Packages ({catalogue.tours?.length || 0})
            </button>
          </div>
        </div>

        {activeTab === "vehicles" ? (
          <>
            <div className="flex flex-wrap gap-2">
              {vehicleCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    categoryFilter === cat
                      ? "bg-[#0B2559] text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredVehicles.map((v) => (
                <div
                  key={v._id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-[#0B2559]">
                          {v.category}
                        </span>
                        <h3 className="mt-2 font-display text-base font-extrabold text-slate-900">
                          {v.name}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {v.seatingCapacity} Seats • {v.transmission || "Manual"} • {v.fuelType || "Diesel"}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs space-y-1">
                      <div className="flex justify-between text-slate-500">
                        <span>Public Sample Fare</span>
                        <span className="line-through">
                          {formatCurrency(v.samplePricing?.publicPrice)}
                        </span>
                      </div>
                      <div className="flex justify-between font-extrabold text-[#0B2559]">
                        <span>Your B2B Purchase Rate</span>
                        <span>{formatCurrency(v.samplePricing?.b2bPurchasePrice)}</span>
                      </div>
                      <div className="flex justify-between font-bold text-emerald-700">
                        <span>Est. Agent Commission</span>
                        <span>{formatCurrency(v.samplePricing?.commissionAmount)}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openBookingModal("VEHICLE", v)}
                    className="mt-4 w-full rounded-xl bg-[#0B2559] py-2.5 text-xs font-bold text-white transition hover:bg-[#081B42]"
                  >
                    Quote &amp; Book for Customer
                  </button>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {(catalogue.tours || []).map((t) => {
              const imgUrl = t.images?.[0]?.url || "/images/hero-varanasi.jpg";
              return (
                <div
                  key={t._id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
                >
                  <div>
                    <Link
                      to={`/tours/${t.slug || t._id}?source=b2b`}
                      className="relative block h-44 w-full overflow-hidden bg-slate-100"
                    >
                      <img
                        src={imgUrl}
                        alt={t.name || t.title}
                        className="h-full w-full object-cover transition duration-300 hover:scale-105"
                      />
                      <span className="absolute left-3 top-3 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                        {t.durationDays}D / {t.durationNights}N
                      </span>
                      {t.isFeatured && (
                        <span className="absolute right-3 top-3 rounded-full bg-[#0B2559] px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                          Pinned
                        </span>
                      )}
                    </Link>

                    <div className="p-5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-500">
                          <MapPin className="mr-1 inline h-3.5 w-3.5 text-[#0B2559]" />
                          {t.startingLocation || "Varanasi"} → {t.endingLocation || "Varanasi"}
                        </span>
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          +{formatCurrency(t.samplePricing?.commissionAmount || 0)} wallet
                        </span>
                      </div>
                      <Link
                        to={`/tours/${t.slug || t._id}?source=b2b`}
                        className="mt-1.5 block font-display text-lg font-extrabold text-slate-900 hover:text-[#0B2559]"
                      >
                        {t.name || t.title}
                      </Link>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                        {t.shortDescription || t.description || t.summary}
                      </p>

                      {t.linkedHotels?.length > 0 && (
                        <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                          <Hotel className="h-3.5 w-3.5 text-[#0B2559]" />
                          Includes {t.linkedHotels.length} hotel stay(s) inside package
                        </p>
                      )}

                      <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs space-y-1">
                        <div className="flex justify-between font-bold text-slate-900">
                          <span>Package Rate</span>
                          <span>{formatCurrency(t.samplePricing?.publicPrice || t.startingPrice || 0)}</span>
                        </div>
                        <div className="flex justify-between font-bold text-emerald-700">
                          <span>Instant Wallet Commission</span>
                          <span>+{formatCurrency(t.samplePricing?.commissionAmount || 0)}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2 px-5 pb-5">
                    <Link
                      to={`/tours/${t.slug || t._id}?source=b2b`}
                      className="flex-1 rounded-xl border border-slate-300 py-2.5 text-center text-xs font-bold text-slate-800 transition hover:bg-slate-50"
                    >
                      View Details
                    </Link>
                    <button
                      type="button"
                      onClick={() => openBookingModal("TOUR", t)}
                      className="flex-1 rounded-xl bg-[#0B2559] py-2.5 text-xs font-bold text-white transition hover:bg-[#081B42]"
                    >
                      Book Now
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* B2B Booking & Live Quote Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <div className="my-8 w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#0B2559]">
                  B2B {selectedProduct.type === "VEHICLE" ? "Vehicle Rental" : "Tour Package"} Booking
                </p>
                <h2 className="font-display text-lg font-extrabold text-slate-900">
                  {selectedProduct.item.name || selectedProduct.item.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmBooking} className="mt-4 space-y-4">
              {/* Saved Customer Reuse & Payment Arrangement */}
              <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Reuse Saved Customer (Optional)
                  </label>
                  <select
                    value={bookingForm.b2bCustomerId}
                    onChange={(e) => {
                      const cid = e.target.value;
                      const found = savedCustomers.find((c) => c._id === cid);
                      setBookingForm((prev) => ({
                        ...prev,
                        b2bCustomerId: cid,
                        customerName: found ? found.fullName : prev.customerName,
                        customerPhone: found ? found.phone : prev.customerPhone,
                        customerEmail: found ? found.email || "" : prev.customerEmail,
                      }));
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  >
                    <option value="">-- Enter New Customer Details --</option>
                    {savedCustomers.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.fullName} ({c.phone})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Payment Arrangement
                  </label>
                  <select
                    value={bookingForm.paymentArrangement}
                    onChange={(e) =>
                      setBookingForm({ ...bookingForm, paymentArrangement: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  >
                    <option value="FULL_PAYMENT">Full Payment</option>
                    <option value="ADVANCE_PAYMENT">Advance Payment</option>
                    <option value="BALANCE_PAYMENT">Balance Payment</option>
                    {catalogue.account?.creditFacilityEligible &&
                      catalogue.account?.permissions?.canRequestCredit && (
                        <option value="CREDIT_TERMS">
                          Admin-Approved Credit Terms (Avail: ₹{catalogue.account?.availableCredit ?? 0})
                        </option>
                      )}
                  </select>
                </div>
              </div>

              {/* Customer Details */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Customer Name *</label>
                  <input
                    type="text"
                    required
                    value={bookingForm.customerName}
                    onChange={(e) => setBookingForm({ ...bookingForm, customerName: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    placeholder="Amit Verma"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Customer Phone *</label>
                  <input
                    type="text"
                    required
                    value={bookingForm.customerPhone}
                    onChange={(e) => setBookingForm({ ...bookingForm, customerPhone: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    placeholder="9876543210"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Customer Email</label>
                  <input
                    type="email"
                    value={bookingForm.customerEmail}
                    onChange={(e) => setBookingForm({ ...bookingForm, customerEmail: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    placeholder="Optional"
                  />
                </div>
              </div>

              {/* Trip Parameters */}
              {selectedProduct.type === "VEHICLE" ? (
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Service Type</label>
                    <select
                      value={bookingForm.serviceType}
                      onChange={(e) => setBookingForm({ ...bookingForm, serviceType: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    >
                      {SERVICE_TYPES.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Operating Mode</label>
                    <select
                      value={bookingForm.operatingMode}
                      onChange={(e) => setBookingForm({ ...bookingForm, operatingMode: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    >
                      <option value="WITH_DRIVER">With Driver</option>
                      {selectedProduct.item.selfDriveAllowed && (
                        <option value="SELF_DRIVE">Self-Drive</option>
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Est. Distance (KM)</label>
                    <input
                      type="number"
                      min={10}
                      value={bookingForm.estimatedDistanceKm}
                      onChange={(e) =>
                        setBookingForm({ ...bookingForm, estimatedDistanceKm: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Pickup Date</label>
                    <input
                      type="date"
                      value={bookingForm.startDate}
                      onChange={(e) => setBookingForm({ ...bookingForm, startDate: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Return Date</label>
                    <input
                      type="date"
                      value={bookingForm.endDate}
                      onChange={(e) => setBookingForm({ ...bookingForm, endDate: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Passengers</label>
                    <input
                      type="number"
                      min={1}
                      value={bookingForm.passengers}
                      onChange={(e) => setBookingForm({ ...bookingForm, passengers: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Pickup Location</label>
                    <input
                      type="text"
                      value={bookingForm.pickupCity}
                      onChange={(e) => setBookingForm({ ...bookingForm, pickupCity: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Drop Location</label>
                    <input
                      type="text"
                      value={bookingForm.dropCity}
                      onChange={(e) => setBookingForm({ ...bookingForm, dropCity: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Travel Date</label>
                    <input
                      type="date"
                      value={bookingForm.startDate}
                      onChange={(e) => setBookingForm({ ...bookingForm, startDate: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Adults</label>
                    <input
                      type="number"
                      min={1}
                      value={bookingForm.adults}
                      onChange={(e) => setBookingForm({ ...bookingForm, adults: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Children</label>
                    <input
                      type="number"
                      min={0}
                      value={bookingForm.children}
                      onChange={(e) => setBookingForm({ ...bookingForm, children: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              )}

              {/* Selling Price & Special Requests */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Your Customer Selling Price (₹, optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={bookingForm.customerSellingPrice}
                    onChange={(e) =>
                      setBookingForm({ ...bookingForm, customerSellingPrice: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    placeholder="Leave blank for public price"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Special Requirements</label>
                  <input
                    type="text"
                    value={bookingForm.specialRequirements}
                    onChange={(e) =>
                      setBookingForm({ ...bookingForm, specialRequirements: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    placeholder="Child seat, wheelchair, early pickup..."
                  />
                </div>
              </div>

              {/* Quote Breakdown */}
              <div className="rounded-2xl border border-[#0B2559]/15 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#0B2559]">
                    <Calculator className="h-4 w-4" />
                    Live B2B Price &amp; Commission Breakdown
                  </span>
                  <button
                    type="button"
                    onClick={handleCalculateQuote}
                    disabled={quoting}
                    className="rounded-lg bg-[#0B2559] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#081B42] disabled:opacity-60"
                  >
                    {quoting ? "Calculating..." : "Calculate B2B Quote"}
                  </button>
                </div>

                {quote ? (
                  <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                    <div className="flex justify-between rounded-lg bg-white px-3 py-2">
                      <span className="text-slate-500">Customer Price (Public)</span>
                      <span className="font-semibold">{formatCurrency(quote.publicPrice)}</span>
                    </div>
                    <div className="flex justify-between rounded-lg bg-white px-3 py-2">
                      <span className="font-bold text-[#0B2559]">Your B2B Rate (Purchase)</span>
                      <span className="font-extrabold text-[#0B2559]">
                        {formatCurrency(quote.b2bPurchasePrice)}
                      </span>
                    </div>
                    <div className="flex justify-between rounded-lg bg-white px-3 py-2">
                      <span className="text-slate-500">Your Selling Price</span>
                      <span className="font-semibold">{formatCurrency(quote.customerSellingPrice)}</span>
                    </div>
                    <div className="flex justify-between rounded-lg bg-emerald-50 px-3 py-2 text-emerald-800">
                      <span className="font-bold">Your Commission ({quote.commissionMethod})</span>
                      <span className="font-extrabold">{formatCurrency(quote.commissionAmount)}</span>
                    </div>
                    <div className="flex justify-between rounded-lg bg-white px-3 py-2">
                      <span className="text-slate-500">Taxes &amp; Charges (Included)</span>
                      <span className="font-semibold">{formatCurrency(quote.taxAmount)}</span>
                    </div>
                    <div className="flex justify-between rounded-lg bg-[#0B2559] px-3 py-2 text-white">
                      <span className="font-bold">Amount Payable</span>
                      <span className="font-extrabold">{formatCurrency(quote.finalPayableAmount)}</span>
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-slate-500">
                    Click &ldquo;Calculate B2B Quote&rdquo; to preview your server-verified B2B rate, taxes, and commission before confirming.
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300 disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {submitting ? "Confirming..." : "Confirm B2B Booking"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
