import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Calendar, ChevronLeft, MapPin, ShieldCheck, Wallet } from "lucide-react";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import Select from "../../components/common/Select";
import Seo from "../../components/common/Seo";
import { ErrorState, LoadingState } from "../../components/common/StateViews";
import PageContainer from "../../components/layout/PageContainer";
import TourCustomizationPanel from "../../components/tours/TourCustomizationPanel";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useDebouncedValue } from "../../hooks/useDebounce";
import { b2bService } from "../../services/b2b.service";
import { bookingService } from "../../services/booking.service";
import promotionService from "../../services/promotion.service";
import tourService from "../../services/tour.service";
import { buildIsoDateTime, extractApiError, formatCurrency } from "../../utils/formatters";
import { openRazorpayCheckout } from "../../utils/razorpay";

export default function TourBookPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user, isAuthenticated } = useAuth();
  const openedFromB2B = searchParams.get("source") === "b2b";
  const isB2B = openedFromB2B && isAuthenticated && user?.userType === "B2B";

  const [tour, setTour] = useState(null);
  const [departures, setDepartures] = useState([]);
  const [customization, setCustomization] = useState(null);
  const [loading, setLoading] = useState(true);

  const [selectedAccId, setSelectedAccId] = useState("");
  const [selectedRoomId, setSelectedRoomId] = useState("");
  const [selectedAddonsMap, setSelectedAddonsMap] = useState({});

  const [bookingForm, setBookingForm] = useState({
    tourDepartureId: "",
    travelDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    adults: "2",
    children: "0",
    infants: "0",
    roomSharingOption: "TWIN",
    contactName: user?.fullName || "",
    contactEmail: user?.email || "",
    contactPhone: user?.phone || "",
    specialRequests: "",
  });

  const [estimate, setEstimate] = useState(null);
  const [estimating, setEstimating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [paymentPlanMode, setPaymentPlanMode] = useState("INSTALLMENTS_3");

  // B2B state
  const [b2bQuote, setB2bQuote] = useState(null);
  const [savedCustomers, setSavedCustomers] = useState([]);
  const [b2bCustomerId, setB2bCustomerId] = useState("");
  const [customerSellingPrice, setCustomerSellingPrice] = useState("");
  const debouncedSellingPrice = useDebouncedValue(customerSellingPrice, 400);

  useEffect(() => {
    let active = true;
    tourService
      .getTourBySlug(id)
      .then(async (live) => {
        if (!active) return;
        const [deps, cust] = await Promise.all([
          tourService.getTourDepartures(live._id).catch(() => []),
          tourService.getTourCustomization(live._id).catch(() => null),
        ]);
        if (!active) return;
        setTour({
          id: live._id,
          slug: live.slug,
          title: live.name,
          startingLocation: live.startingLocation || "Varanasi",
          endingLocation: live.endingLocation || "Varanasi",
          destination: `${live.startingLocation || "Varanasi"} → ${live.endingLocation || "Varanasi"}`,
          durationDays: live.durationDays || 1,
          durationNights: live.durationNights || 0,
          startingPrice: live.startingPrice || 0,
          image: live.images?.[0]?.url || "/images/hero-varanasi.jpg",
        });
        setDepartures(deps || []);
        if (deps?.length) {
          setBookingForm((prev) => ({
            ...prev,
            tourDepartureId: deps[0]._id,
            travelDate: deps[0].departureDate
              ? new Date(deps[0].departureDate).toISOString().slice(0, 10)
              : prev.travelDate,
          }));
        }
        setCustomization(cust);
        if (cust?.accommodationOptions?.length) {
          const defAcc =
            cust.accommodationOptions.find((a) => a.isDefault) ||
            cust.accommodationOptions[0];
          setSelectedAccId(defAcc._id);
          if (defAcc.rooms?.length) {
            const defRoom =
              (defAcc.defaultRoomCategoryId &&
                defAcc.rooms.find(
                  (r) => String(r._id) === String(defAcc.defaultRoomCategoryId)
                )) ||
              defAcc.rooms[0];
            setSelectedRoomId(defRoom._id);
          }
        }
      })
      .catch(() => { })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  // Auto-calculate backend-validated estimate
  useEffect(() => {
    if (!tour || isB2B) return;
    let active = true;
    const timer = setTimeout(async () => {
      setEstimating(true);
      try {
        const selectedAddons = Object.entries(selectedAddonsMap)
          .filter(([, qty]) => qty > 0)
          .map(([addonId, quantity]) => ({ addonId, quantity }));
        const est = await tourService.calculateTourPrice({
          tourPackageId: tour.id,
          travelDate: bookingForm.travelDate || new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
          adults: Number(bookingForm.adults || 1),
          children: Number(bookingForm.children || 0),
          infants: Number(bookingForm.infants || 0),
          ...(selectedAccId ? { selectedAccommodationCategoryId: selectedAccId } : {}),
          ...(selectedRoomId ? { selectedRoomCategoryId: selectedRoomId } : {}),
          selectedAddons,
        });
        if (active) setEstimate(est);
      } catch {
        // silent fallback
      } finally {
        if (active) setEstimating(false);
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [
    tour,
    isB2B,
    bookingForm.tourDepartureId,
    bookingForm.travelDate,
    bookingForm.adults,
    bookingForm.children,
    bookingForm.infants,
    bookingForm.roomSharingOption,
    selectedAccId,
    selectedRoomId,
    selectedAddonsMap,
  ]);

  // B2B quote
  useEffect(() => {
    if (!isB2B || !tour) return;
    let active = true;
    Promise.all([
      b2bService
        .calculateQuote({
          productType: "TOUR_PACKAGE",
          tourPackageId: tour.id,
          travelDate: buildIsoDateTime(bookingForm.travelDate, "08:00"),
          adults: Number(bookingForm.adults || 2),
          children: Number(bookingForm.children || 0),
          customerSellingPrice: debouncedSellingPrice ? Number(debouncedSellingPrice) : undefined,
        })
        .catch(() => null),
      b2bService.listCustomers().catch(() => ({ customers: [] })),
    ]).then(([qRes, cRes]) => {
      if (!active) return;
      if (qRes?.b2bQuote) setB2bQuote(qRes.b2bQuote);
      if (cRes?.customers) setSavedCustomers(cRes.customers);
    });
    return () => {
      active = false;
    };
  }, [isB2B, tour, bookingForm.adults, bookingForm.children, bookingForm.travelDate, debouncedSellingPrice]);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim() || !tour) return;
    try {
      const res = await promotionService.validateCoupon({
        code: couponCode.trim(),
        bookingCategory: "TOUR_PACKAGE",
        orderAmount:
          estimate?.breakdown?.finalEstimatedAmount ||
          tour.startingPrice * Number(bookingForm.adults || 2),
      });
      setAppliedCoupon(res);
      toast.success(`Coupon ${res.code} applied!`);
    } catch (err) {
      toast.error(extractApiError(err, "Invalid coupon code"));
    }
  };

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    if (isB2B && (!bookingForm.contactName.trim() || !bookingForm.contactPhone.trim())) {
      toast.error("Please enter customer full name and phone number");
      return;
    }

    setSubmitting(true);
    try {
      if (isB2B) {
        const res = await b2bService.createBooking({
          productType: "TOUR_PACKAGE",
          tourPackageId: tour.id,
          travelDate: buildIsoDateTime(bookingForm.travelDate, "08:00"),
          adults: Number(bookingForm.adults || 2),
          children: Number(bookingForm.children || 0),
          b2bCustomerId: b2bCustomerId || undefined,
          customerDetails: {
            fullName: bookingForm.contactName.trim(),
            phone: bookingForm.contactPhone.trim(),
            email: bookingForm.contactEmail.trim() || undefined,
          },
          customerSellingPrice: customerSellingPrice ? Number(customerSellingPrice) : undefined,
          specialRequests: bookingForm.specialRequests,
        });
        await openRazorpayCheckout({
          bookingId: res.booking._id,
          bookingReference: res.booking.bookingReference,
          prefill: {
            name: bookingForm.contactName,
            email: bookingForm.contactEmail,
            contact: bookingForm.contactPhone,
          },
          onSuccess: () => {
            toast.success(
              `Payment verified! +${formatCurrency(res.commission?.commissionAmount || 0)} credited to your B2B wallet.`
            );
            navigate("/b2b/bookings");
          },
          onError: (msg) => {
            toast.error(msg || "Payment not completed. You can retry from B2B Bookings.");
            navigate("/b2b/bookings");
          },
          onDismiss: () => {
            toast.info("Booking created. Complete Razorpay payment from B2B Bookings.");
            navigate("/b2b/bookings");
          },
        });
        return;
      }

      if (!bookingForm.tourDepartureId) {
        toast.error("Please select an available departure date");
        setSubmitting(false);
        return;
      }

      const selectedAddons = Object.entries(selectedAddonsMap)
        .filter(([, qty]) => qty > 0)
        .map(([addonId, quantity]) => ({ addonId, quantity }));

      const res = await bookingService.createTourBooking({
        tourPackageId: tour.id,
        tourDepartureId: bookingForm.tourDepartureId,
        adults: Number(bookingForm.adults || 1),
        children: Number(bookingForm.children || 0),
        infants: Number(bookingForm.infants || 0),
        roomSharingOption: bookingForm.roomSharingOption,
        ...(selectedAccId ? { selectedAccommodationCategoryId: selectedAccId } : {}),
        ...(selectedRoomId ? { selectedRoomCategoryId: selectedRoomId } : {}),
        selectedAddons,
        contactDetails: {
          fullName: bookingForm.contactName || user?.fullName,
          email: bookingForm.contactEmail || user?.email,
          phone: bookingForm.contactPhone || user?.phone,
        },
        specialRequests: bookingForm.specialRequests,
        couponCode: appliedCoupon?.code || undefined,
        paymentPlanMode,
      });

      toast.success("Tour booking created! Proceed to payment.");
      navigate(`/account/bookings/${res.booking._id}`);
    } catch (err) {
      toast.error(extractApiError(err, "Unable to create tour booking"));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <PageContainer className="py-12">
        <LoadingState label="Loading tour customization..." />
      </PageContainer>
    );
  }

  if (!tour) {
    return (
      <PageContainer className="py-12">
        <ErrorState title="Tour package not found" message="Unable to load tour details." />
      </PageContainer>
    );
  }

  const finalTotal = isB2B
    ? b2bQuote?.finalPayableAmount || tour.startingPrice * Number(bookingForm.adults || 2)
    : estimate?.breakdown?.finalEstimatedAmount ||
    tour.startingPrice * Number(bookingForm.adults || 2);

  return (
    <>
      <Seo title={`Customize & Book — ${tour.title}`} canonicalPath={`/tours/${tour.slug || tour.id}/book`} />
      <div className="min-h-screen bg-[#FDFBF9] pb-28 sm:py-6">
        <div className="mx-auto max-w-2xl px-4">
          {/* Header */}
          <div className="flex items-start gap-3 py-4">
            <button
              type="button"
              onClick={() => navigate(`/tours/${tour.slug || tour.id}${isB2B ? "?source=b2b" : ""}`)}
              className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-800 shadow-xs hover:bg-slate-50"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#6B1D2F]">
                Customize &amp; Book Tour
              </p>
              <h1 className="font-display text-xl font-black leading-snug text-slate-900 sm:text-2xl">
                {tour.title}
              </h1>
            </div>
          </div>

          {/* Tour Summary Strip */}
          <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
            <img
              src={tour.image}
              alt={tour.title}
              className="h-16 w-16 shrink-0 rounded-xl object-cover"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-[#6B1D2F]">
                  {tour.durationDays}D / {tour.durationNights}N Circuit
                </span>
                <span className="shrink-0 font-bold text-slate-700">
                  Base {formatCurrency(tour.startingPrice)}/pax
                </span>
              </div>
              <p className="mt-0.5 truncate text-sm font-extrabold text-slate-900">
                {tour.destination}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-slate-500">
                {tour.title} • Daily breakfast &amp; transfers
              </p>
            </div>
          </div>

          <form onSubmit={handleConfirmBooking} className="mt-4 space-y-4">
            {/* Departure / Travel Date */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
              <p className="mb-2.5 flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                <Calendar className="h-4 w-4 text-[#6B1D2F]" /> Travel &amp; Departure Date
              </p>
              {isB2B || departures.length === 0 ? (
                <Input
                  type="date"
                  value={bookingForm.travelDate}
                  onChange={(e) =>
                    setBookingForm((p) => ({ ...p, travelDate: e.target.value }))
                  }
                />
              ) : (
                <Select
                  value={bookingForm.tourDepartureId}
                  onChange={(e) =>
                    setBookingForm((p) => ({ ...p, tourDepartureId: e.target.value }))
                  }
                >
                  {departures.map((d) => (
                    <option key={d._id} value={d._id}>
                      {new Date(d.departureDate).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}{" "}
                      ({d.remainingCapacity} seats left)
                    </option>
                  ))}
                </Select>
              )}
            </div>

            {/* Dynamic Customization Panel (Stay, Room, Add-ons & Live Price Breakdown) */}
            <TourCustomizationPanel
                customization={customization}
                adults={Number(bookingForm.adults || 1)}
                childrenCount={Number(bookingForm.children || 0)}
                infants={Number(bookingForm.infants || 0)}
                onChangeTravellers={(field, val) =>
                  setBookingForm((prev) => ({ ...prev, [field]: String(val) }))
                }
                selectedAccId={selectedAccId}
                onSelectAcc={(acc) => {
                  setSelectedAccId(acc._id);
                  const defRoom =
                    (acc.defaultRoomCategoryId &&
                      acc.rooms?.find(
                        (r) => String(r._id) === String(acc.defaultRoomCategoryId)
                      )) ||
                    acc.rooms?.[0];
                  setSelectedRoomId(defRoom?._id || "");
                }}
                selectedRoomId={selectedRoomId}
                onSelectRoom={(rid) => setSelectedRoomId(rid)}
                selectedAddonsMap={selectedAddonsMap}
                onToggleAddon={(addon) =>
                  setSelectedAddonsMap((prev) => {
                    const current = prev[addon._id] || 0;
                    if (current > 0) {
                      const next = { ...prev };
                      delete next[addon._id];
                      return next;
                    }
                    return { ...prev, [addon._id]: 1 };
                  })
                }
                onChangeAddonQty={(addon, nextQty) =>
                  setSelectedAddonsMap((prev) => {
                    if (nextQty <= 0) {
                      const next = { ...prev };
                      delete next[addon._id];
                      return next;
                    }
                    return { ...prev, [addon._id]: nextQty };
                  })
                }
                estimate={estimate}
                estimating={estimating}
              />

            {/* Payment Option: One-Time Full vs 3 Easy Terms */}
            {!isB2B && (
              <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">Choose Payment Option</h2>
                  <p className="text-xs text-slate-500">
                    Pay 100% upfront or split into 3 easy terms (On Going, On Arriving, Before Trip End).
                  </p>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setPaymentPlanMode("FULL")}
                    className={`rounded-2xl border p-3.5 text-left transition ${
                      paymentPlanMode === "FULL"
                        ? "border-[#6B1D2F] bg-[#FDFBF9] ring-1 ring-[#6B1D2F]"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <p className="text-xs font-extrabold text-slate-900">One-Time Full Payment</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">Pay 100% now in one go</p>
                    <p className="mt-2 text-sm font-black text-[#6B1D2F]">
                      {formatCurrency(finalTotal)}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentPlanMode("INSTALLMENTS_3")}
                    className={`rounded-2xl border p-3.5 text-left transition ${
                      paymentPlanMode === "INSTALLMENTS_3"
                        ? "border-[#6B1D2F] bg-[#FDFBF9] ring-1 ring-[#6B1D2F]"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <p className="text-xs font-extrabold text-slate-900">3 Easy Terms (40% / 30% / 30%)</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">Pay as you travel</p>
                    <p className="mt-2 text-sm font-black text-[#6B1D2F]">
                      {formatCurrency(Math.round(finalTotal * 0.4 * 100) / 100)}{" "}
                      <span className="text-[11px] font-semibold text-slate-500">due now</span>
                    </p>
                  </button>
                </div>

                {paymentPlanMode === "INSTALLMENTS_3" && (
                  <div className="space-y-1.5 rounded-xl bg-[#FDFBF9] border border-slate-200/70 p-3 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-600">1st Term (40%) — On Going / Booking</span>
                      <span className="font-bold text-slate-900">
                        {formatCurrency(Math.round(finalTotal * 0.4 * 100) / 100)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">2nd Term (30%) — On Arriving</span>
                      <span className="font-bold text-slate-900">
                        {formatCurrency(Math.round(finalTotal * 0.3 * 100) / 100)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">3rd Term (30%) — Before Trip End</span>
                      <span className="font-bold text-slate-900">
                        {formatCurrency(
                          Math.max(
                            0,
                            Math.round(
                              (finalTotal -
                                Math.round(finalTotal * 0.4 * 100) / 100 -
                                Math.round(finalTotal * 0.3 * 100) / 100) *
                                100
                            ) / 100
                          )
                        )}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* B2B Customer Entry (Only for B2B Agents) */}
            {isB2B ? (
              <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
                <h2 className="text-sm font-bold text-slate-900">Customer &amp; B2B Details</h2>

                {savedCustomers.length > 0 && (
                  <Select
                    label="Reuse Saved Customer (Optional)"
                    value={b2bCustomerId}
                    onChange={(e) => {
                      const cid = e.target.value;
                      setB2bCustomerId(cid);
                      const c = savedCustomers.find((x) => x._id === cid);
                      if (c) {
                        setBookingForm((p) => ({
                          ...p,
                          contactName: c.fullName || "",
                          contactPhone: c.phone || "",
                          contactEmail: c.email || "",
                        }));
                      }
                    }}
                  >
                    <option value="">New / Manual Customer Entry</option>
                    {savedCustomers.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.fullName} ({c.phone})
                      </option>
                    ))}
                  </Select>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Full Name *"
                    required
                    value={bookingForm.contactName}
                    onChange={(e) =>
                      setBookingForm((p) => ({ ...p, contactName: e.target.value }))
                    }
                  />
                  <Input
                    label="Phone Number *"
                    required
                    value={bookingForm.contactPhone}
                    onChange={(e) =>
                      setBookingForm((p) => ({ ...p, contactPhone: e.target.value }))
                    }
                  />
                </div>

                <Input
                  label="Email Address"
                  type="email"
                  value={bookingForm.contactEmail}
                  onChange={(e) =>
                    setBookingForm((p) => ({ ...p, contactEmail: e.target.value }))
                  }
                />

                <Input
                  label="Special Requests (Optional)"
                  placeholder="Pickup time, dietary notes, senior citizen assistance..."
                  value={bookingForm.specialRequests}
                  onChange={(e) =>
                    setBookingForm((p) => ({ ...p, specialRequests: e.target.value }))
                  }
                />

                <div className="space-y-2 pt-1">
                  <Input
                    label="Customer Selling Price (₹, optional)"
                    type="number"
                    min="0"
                    value={customerSellingPrice}
                    onChange={(e) => setCustomerSellingPrice(e.target.value)}
                  />
                  {b2bQuote && (
                    <div className="flex items-center justify-between rounded-xl bg-[#FDFBF9] border border-[#6B1D2F]/20 p-3 text-xs font-bold text-[#6B1D2F]">
                      <span className="flex items-center gap-1.5">
                        <Wallet className="h-4 w-4" /> Instant B2B Wallet Commission
                      </span>
                      <span>+{formatCurrency(b2bQuote.commissionAmount)}</span>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
                <Input
                  label="Special Requests (Optional)"
                  placeholder="Pickup time, dietary notes, senior citizen assistance..."
                  value={bookingForm.specialRequests}
                  onChange={(e) =>
                    setBookingForm((p) => ({ ...p, specialRequests: e.target.value }))
                  }
                />
                <div className="flex gap-2">
                  <Input
                    placeholder="Promo / Coupon code"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                  />
                  <Button type="button" variant="outline" onClick={handleApplyCoupon}>
                    Apply
                  </Button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Backend-verified pricing • Instant booking confirmation
            </div>

            {/* Sticky Bottom Bar */}
            <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-white/95 px-5 py-3.5 shadow-[0_-6px_24px_rgba(15,23,42,0.06)] backdrop-blur-md">
              <div className="mx-auto flex max-w-2xl items-center justify-between gap-4">
                <div>
                  <p className="font-display text-lg font-black text-slate-900">
                    {formatCurrency(
                      !isB2B && paymentPlanMode === "INSTALLMENTS_3"
                        ? Math.round(finalTotal * 0.4 * 100) / 100
                        : finalTotal
                    )}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500">
                    {estimating
                      ? "Updating price..."
                      : !isB2B && paymentPlanMode === "INSTALLMENTS_3"
                      ? `1st Term due now (Total ${formatCurrency(finalTotal)})`
                      : "Final payable amount"}
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-full bg-[#6B1D2F] px-7 py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#541524] active:scale-[0.98] disabled:opacity-50"
                >
                  {submitting ? "Booking..." : isB2B ? "Pay & Confirm" : "Proceed to Payment"}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
