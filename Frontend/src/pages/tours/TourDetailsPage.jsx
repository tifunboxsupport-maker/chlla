import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  Building2,
  Car,
  Check,
  ChevronLeft,
  Clock,
  Compass,
  MapPin,
  Share2,
  Star,
  Users,
  Wallet,
  X,
} from "lucide-react";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import Modal from "../../components/common/Modal";
import Select from "../../components/common/Select";
import Seo from "../../components/common/Seo";
import { ErrorState, LoadingState } from "../../components/common/StateViews";
import PageContainer from "../../components/layout/PageContainer";
import { PublicReviewsSection } from "../../components/reviews/PublicReviewsSection";
import TourCustomizationPanel from "../../components/tours/TourCustomizationPanel";
import TourItineraryAccordion from "../../components/tours/TourItineraryAccordion";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useDebouncedValue } from "../../hooks/useDebounce";
import { TOUR_PACKAGE_FIXTURES } from "../../data/fixtures";
import { b2bService } from "../../services/b2b.service";
import { bookingService } from "../../services/booking.service";
import promotionService from "../../services/promotion.service";
import tourService from "../../services/tour.service";
import { buildIsoDateTime, extractApiError, formatCurrency } from "../../utils/formatters";
import { openRazorpayCheckout } from "../../utils/razorpay";

const FALLBACK_IMAGES = [
  "/images/hero-varanasi.jpg",
  "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=900&q=80",
];

export default function TourDetailsPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user, isAuthenticated } = useAuth();
  const openedFromB2B = searchParams.get("source") === "b2b";
  const isB2B = openedFromB2B && isAuthenticated && user?.userType === "B2B";

  const [tour, setTour] = useState(null);
  const [departures, setDepartures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFixture, setIsFixture] = useState(false);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [expandedDesc, setExpandedDesc] = useState(false);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);

  // B2B state
  const [b2bQuote, setB2bQuote] = useState(null);
  const [savedCustomers, setSavedCustomers] = useState([]);
  const [b2bCustomerId, setB2bCustomerId] = useState("");
  const [customerSellingPrice, setCustomerSellingPrice] = useState("");
  const debouncedSellingPrice = useDebouncedValue(customerSellingPrice, 400);

  // Customer / Shared booking form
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
  const [customization, setCustomization] = useState(null);
  const [selectedAccId, setSelectedAccId] = useState("");
  const [selectedRoomId, setSelectedRoomId] = useState("");
  const [selectedAddonsMap, setSelectedAddonsMap] = useState({});
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);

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
        const rawImgs = (live.images || []).map((im) => im.url).filter(Boolean);
        const gallery = rawImgs.length >= 4 ? rawImgs : [...rawImgs, ...FALLBACK_IMAGES].slice(0, 4);
        setTour({
          id: live._id,
          slug: live.slug,
          title: live.name,
          startingLocation: live.startingLocation || "Varanasi",
          endingLocation: live.endingLocation || "Varanasi",
          destination: `${live.startingLocation || "Varanasi"} → ${live.endingLocation || "Varanasi"}`,
          category: live.classification || "DOMESTIC",
          durationDays: live.durationDays || 1,
          durationNights: live.durationNights || 0,
          overview: live.description || live.shortDescription || "",
          images: gallery,
          linkedHotels: live.linkedHotels || [],
          linkedTransport: live.linkedTransport || [],
          itinerary: (live.itinerary || []).map((d) => ({
            day: d.dayNumber,
            title: d.title,
            details: d.description,
            approximateTimings: d.approximateTimings || "",
            activityItems: d.activityItems || [],
            activities: d.activities || [],
            sightseeingIds: d.sightseeingIds || [],
            sightseeingPlaces: d.sightseeingPlaces || [],
            images: d.images || [],
            specialInstructions: d.specialInstructions || "",
          })),
          inclusions: live.inclusions || [],
          exclusions: live.exclusions || [],
          startingPrice: live.startingPrice || 0,
          b2bCommissionConfig: live.b2bCommissionConfig || null,
          averageRating: live.averageRating || 4.9,
          reviewCount: live.reviewCount || 124,
        });
        setDepartures(deps || []);
        setCustomization(cust);
        if (cust?.accommodationOptions?.length) {
          const defAcc = cust.accommodationOptions.find((a) => a.isDefault) || cust.accommodationOptions[0];
          setSelectedAccId(defAcc._id);
          if (defAcc.rooms?.length) {
            setSelectedRoomId(defAcc.rooms[0]._id);
          }
        }
        if (deps?.length) {
          setBookingForm((prev) => ({
            ...prev,
            tourDepartureId: deps[0]._id,
            travelDate: deps[0].departureDate
              ? new Date(deps[0].departureDate).toISOString().slice(0, 10)
              : prev.travelDate,
          }));
        }
        setIsFixture(false);
      })
      .catch(() => {
        if (!active) return;
        const fixture = TOUR_PACKAGE_FIXTURES.find((t) => t.id === id);
        if (fixture) {
          setTour({
            ...fixture,
            images: [fixture.image, ...FALLBACK_IMAGES].slice(0, 4),
            averageRating: 4.9,
            reviewCount: 98,
          });
          setIsFixture(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  // Fetch B2B quote & saved customers when logged in as B2B agent
  useEffect(() => {
    if (!isB2B || !tour || isFixture) return;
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
  }, [isB2B, tour, isFixture, bookingForm.adults, bookingForm.children, bookingForm.travelDate, debouncedSellingPrice]);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: tour?.title, url: shareUrl });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Tour link copied to clipboard");
    } catch {
      toast.info("Share this URL: " + shareUrl);
    }
  };

  // Auto-calculate backend-validated tour price whenever selections change
  useEffect(() => {
    if (!tour || isFixture || isB2B) return;
    let active = true;
    const timer = setTimeout(async () => {
      setEstimating(true);
      try {
        const selectedAddons = Object.entries(selectedAddonsMap)
          .filter(([, qty]) => qty > 0)
          .map(([addonId, quantity]) => ({ addonId, quantity }));
        const est = await bookingService.estimateTourBooking({
          tourPackageId: tour.id,
          ...(bookingForm.tourDepartureId ? { tourDepartureId: bookingForm.tourDepartureId } : { travelDate: bookingForm.travelDate }),
          adults: Number(bookingForm.adults || 1),
          children: Number(bookingForm.children || 0),
          infants: Number(bookingForm.infants || 0),
          roomSharingOption: bookingForm.roomSharingOption,
          ...(selectedAccId ? { selectedAccommodationCategoryId: selectedAccId } : {}),
          ...(selectedRoomId ? { selectedRoomCategoryId: selectedRoomId } : {}),
          selectedAddons,
        });
        if (active) setEstimate(est);
      } catch {
        // silent fallback to base price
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
    isFixture,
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

  const handleCalculateEstimate = async () => {
    if (!tour || isFixture) return;
    setEstimating(true);
    try {
      const selectedAddons = Object.entries(selectedAddonsMap)
        .filter(([, qty]) => qty > 0)
        .map(([addonId, quantity]) => ({ addonId, quantity }));
      const est = await bookingService.estimateTourBooking({
        tourPackageId: tour.id,
        ...(bookingForm.tourDepartureId ? { tourDepartureId: bookingForm.tourDepartureId } : { travelDate: bookingForm.travelDate }),
        adults: Number(bookingForm.adults || 1),
        children: Number(bookingForm.children || 0),
        infants: Number(bookingForm.infants || 0),
        roomSharingOption: bookingForm.roomSharingOption,
        ...(selectedAccId ? { selectedAccommodationCategoryId: selectedAccId } : {}),
        ...(selectedRoomId ? { selectedRoomCategoryId: selectedRoomId } : {}),
        selectedAddons,
      });
      setEstimate(est);
    } catch (err) {
      toast.error(extractApiError(err, "Unable to calculate tour fare"));
    } finally {
      setEstimating(false);
    }
  };

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    try {
      const res = await promotionService.validateCoupon({
        code: couponCode.trim(),
        bookingCategory: "TOUR_PACKAGE",
        orderAmount: estimate?.breakdown?.finalEstimatedAmount || tour.startingPrice * Number(bookingForm.adults || 2),
      });
      setAppliedCoupon(res);
      toast.success(`Coupon ${res.code} applied!`);
    } catch (err) {
      toast.error(extractApiError(err, "Invalid coupon code"));
    }
  };

  const handleBookTour = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    setBookingSubmitting(true);
    try {
      if (isB2B) {
        if (!bookingForm.contactName.trim() || !bookingForm.contactPhone.trim()) {
          toast.error("Enter customer name and phone number");
          setBookingSubmitting(false);
          return;
        }
        const res = await b2bService.createTourBooking({
          tourPackageId: tour.id,
          tourDepartureId: bookingForm.tourDepartureId || undefined,
          travelDate: buildIsoDateTime(bookingForm.travelDate, "08:00"),
          adults: Number(bookingForm.adults || 1),
          children: Number(bookingForm.children || 0),
          infants: Number(bookingForm.infants || 0),
          pickupCity: tour.startingLocation || "Varanasi",
          b2bCustomerId: b2bCustomerId || undefined,
          customerSellingPrice: customerSellingPrice ? Number(customerSellingPrice) : undefined,
          customerDetails: {
            fullName: bookingForm.contactName.trim(),
            phone: bookingForm.contactPhone.trim(),
            email: bookingForm.contactEmail.trim() || undefined,
          },
          specialRequests: bookingForm.specialRequests,
        });
        setBookingModalOpen(false);
        await openRazorpayCheckout({
          bookingId: res.booking._id,
          bookingReference: res.booking.bookingReference,
          description: `B2B Tour: ${tour.title}`,
          prefill: {
            name: bookingForm.contactName.trim() || user?.fullName,
            email: bookingForm.contactEmail.trim() || user?.email,
            contact: bookingForm.contactPhone.trim() || user?.phone,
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
        setBookingSubmitting(false);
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
      });
      toast.success("Tour booking created! Proceed to payment.");
      setBookingModalOpen(false);
      navigate(`/account/bookings/${res.booking._id}`);
    } catch (err) {
      toast.error(extractApiError(err, "Unable to create tour booking"));
    } finally {
      setBookingSubmitting(false);
    }
  };

  if (loading) {
    return (
      <PageContainer className="py-12">
        <LoadingState label="Loading tour package details..." />
      </PageContainer>
    );
  }

  if (!tour) {
    return (
      <PageContainer className="py-12">
        <ErrorState title="Tour package not found" message="Invalid tour ID or slug." />
      </PageContainer>
    );
  }

  const gallery = tour.images?.length ? tour.images : FALLBACK_IMAGES;
  const heroImage = gallery[activeImageIdx] || gallery[0];
  const adultsNum = Math.max(1, Number(bookingForm.adults || 2));
  const perPersonPrice = tour.startingPrice || 0;
  const estimatedTotal = isB2B
    ? b2bQuote?.finalPayableAmount || perPersonPrice * adultsNum
    : estimate?.breakdown?.finalEstimatedAmount || perPersonPrice * adultsNum;

  const b2bCommValue = b2bQuote?.commissionAmount || 0;
  const b2bCommLabel =
    tour.b2bCommissionConfig?.commissionValue > 0
      ? tour.b2bCommissionConfig.commissionType === "FLAT"
        ? `₹${tour.b2bCommissionConfig.commissionValue} Flat`
        : `${tour.b2bCommissionConfig.commissionValue}%`
      : b2bQuote?.commissionPercentage
      ? `${b2bQuote.commissionPercentage}%`
      : "Agent Rate";

  return (
    <>
      <Seo
        title={tour.title}
        description={tour.overview}
        canonicalPath={`/tours/${tour.slug || tour.id}`}
      />

      <div className="min-h-screen bg-slate-50 pb-28 sm:py-6">
        <div className="mx-auto max-w-4xl">
          {/* Top Hero Image (Edge-to-Edge on Mobile, Rounded on Desktop) */}
          <div className="relative h-[310px] w-full overflow-hidden bg-slate-900 sm:h-[400px] sm:rounded-3xl">
            <img
              src={heroImage}
              alt={tour.title}
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/35" />

            {/* Floating Top Controls */}
            <div className="absolute inset-x-4 top-4 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  if (isB2B) {
                    navigate("/b2b");
                  } else if (window.history.length > 1) {
                    navigate(-1);
                  } else {
                    navigate("/tours");
                  }
                }}
                aria-label="Back"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-slate-900 shadow-md backdrop-blur-xs transition hover:bg-white"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={handleShare}
                aria-label="Share tour"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-slate-900 shadow-md backdrop-blur-xs transition hover:bg-white"
              >
                <Share2 className="h-4 w-4" />
              </button>
            </div>

            {/* B2B Commission Floating Pill on Hero */}
            {isB2B && (
              <div className="absolute bottom-11 left-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-600/95 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-md backdrop-blur-xs">
                <Wallet className="h-3.5 w-3.5 text-amber-300" />
                Earn {b2bCommValue > 0 ? formatCurrency(b2bCommValue) : b2bCommLabel} in B2B Wallet
              </div>
            )}

            {/* Carousel Dots */}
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
          </div>

          {/* Overlapping Rounded-Top White Content Sheet */}
          <div className="relative z-10 -mt-7 rounded-t-[28px] bg-white px-5 pb-8 pt-6 shadow-sm sm:mt-4 sm:rounded-3xl sm:border sm:border-slate-200/80 sm:p-7">
            {/* Title & Price Row */}
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h1 className="font-display text-xl font-black tracking-tight text-slate-900 sm:text-2xl">
                  {tour.title}
                </h1>
                <p className="mt-1 flex items-center gap-1 text-xs font-medium text-slate-500 sm:text-sm">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0B2559]" />
                  {tour.destination}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-display text-xl font-black text-slate-900">
                  {formatCurrency(perPersonPrice)}
                </p>
                <p className="text-[11px] font-semibold text-slate-500">/person</p>
              </div>
            </div>

            {/* B2B Agent Commission Callout Card */}
            {isB2B && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-amber-50/60 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
                    <Wallet className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-emerald-950">
                      B2B Agent Commission: {b2bCommValue > 0 ? formatCurrency(b2bCommValue) : b2bCommLabel}
                    </p>
                    <p className="text-[11px] text-emerald-800">
                      Pay full amount on booking • Commission credited directly to your wallet
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-extrabold text-[#0B2559] shadow-2xs">
                  {b2bCommLabel}
                </span>
              </div>
            )}

            {/* 4-Tile Thumbnail Gallery Strip */}
            <div className="mt-5 grid grid-cols-4 gap-2.5">
              {gallery.slice(0, 4).map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`relative h-18 overflow-hidden rounded-2xl border-2 transition sm:h-24 ${
                    activeImageIdx === idx ? "border-[#0B2559]" : "border-transparent"
                  }`}
                >
                  <img src={imgUrl} alt="" className="h-full w-full object-cover" />
                  {idx === 3 && gallery.length > 4 && (
                    <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-xs font-bold text-white">
                      +{gallery.length - 4} more
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Tour Details Section (adapted from Property details) */}
            {/* Quick Navigation Pills (Visible Above the Fold on Mobile & Desktop) */}
            <div className="mt-4 flex flex-wrap gap-2">
              {tour.itinerary?.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    document
                      .getElementById("day-wise-itinerary")
                      ?.scrollIntoView({ behavior: "smooth", block: "start" })
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0B2559] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-slate-900"
                >
                  <Clock className="h-3.5 w-3.5" />
                  Check Day-Wise Plan ({tour.itinerary.length} Days)
                </button>
              )}
              {!isFixture && (
                <button
                  type="button"
                  onClick={() =>
                    navigate(`/tours/${tour.slug || tour.id}/book${isB2B ? "?source=b2b" : ""}`)
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
                >
                  <Compass className="h-3.5 w-3.5" />
                  Customize &amp; Add-ons
                </button>
              )}
            </div>

            <div className="mt-5">
              <h2 className="font-display text-base font-extrabold text-slate-900">
                Tour details
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
                  <Clock className="h-3.5 w-3.5 text-[#0B2559]" />
                  {tour.durationDays}D / {tour.durationNights}N
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
                  <Users className="h-3.5 w-3.5 text-[#0B2559]" />
                  {adultsNum}+ guests
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
                  <Building2 className="h-3.5 w-3.5 text-[#0B2559]" />
                  {tour.linkedHotels?.length > 0
                    ? `${tour.linkedHotels.length} hotel stay(s)`
                    : "Hotel stay included"}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
                  <Car className="h-3.5 w-3.5 text-[#0B2559]" />
                  AC Transport
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
                  <Compass className="h-3.5 w-3.5 text-[#0B2559]" />
                  {tour.category}
                </span>
              </div>

              <div className="mt-3 text-sm leading-relaxed text-slate-600">
                <p className={expandedDesc ? "" : "line-clamp-3"}>{tour.overview}</p>
                {tour.overview?.length > 140 && (
                  <button
                    type="button"
                    onClick={() => setExpandedDesc((v) => !v)}
                    className="mt-1 text-xs font-extrabold text-slate-900 hover:underline"
                  >
                    {expandedDesc ? "Show less" : "Read more"}
                  </button>
                )}
              </div>
            </div>

            {/* Expandable Day-by-Day Itinerary */}
            <div id="day-wise-itinerary" className="scroll-mt-4">
              <TourItineraryAccordion itinerary={tour.itinerary} />
            </div>

            {/* Dynamic Tour Customization & Live Pricing */}
            {!isFixture && (
              <div id="customize-tour" className="scroll-mt-4">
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
                  setSelectedRoomId(acc.rooms?.[0]?._id || "");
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
              </div>
            )}

            {/* Inclusions */}
            {tour.inclusions?.length > 0 && (
              <div className="mt-6 border-t border-slate-100 pt-5">
                <h2 className="font-display text-base font-extrabold text-slate-900">
                  What&apos;s included
                </h2>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {tour.inclusions.map((inc, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-slate-700">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{inc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Rating and Reviews Section (matching reference progress bars) */}
            <div className="mt-6 border-t border-slate-100 pt-5">
              <h2 className="font-display text-base font-extrabold text-slate-900">
                Rating and reviews
              </h2>
              <div className="mt-3 flex items-center gap-2">
                <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
                <span className="font-display text-lg font-black text-slate-900">
                  {Number(tour.averageRating || 4.9).toFixed(2)}
                </span>
                <span className="text-sm font-medium text-slate-500">
                  • {tour.reviewCount || 124} reviews
                </span>
              </div>

              <div className="mt-3 space-y-2.5 text-xs">
                {[
                  { label: "Guide & Support", score: 5.0 },
                  { label: "Stay & Transport", score: 4.9 },
                  { label: "Value for Money", score: 4.9 },
                ].map((metric) => (
                  <div key={metric.label} className="flex items-center gap-3">
                    <span className="w-32 shrink-0 font-semibold text-slate-700">
                      {metric.label}
                    </span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-slate-900"
                        style={{ width: `${(metric.score / 5) * 100}%` }}
                      />
                    </div>
                    <span className="w-7 text-right font-bold text-slate-900">
                      {metric.score.toFixed(1)}
                    </span>
                  </div>
                ))}
              </div>

              {!isFixture && (
                <div className="mt-6">
                  <PublicReviewsSection targetType="TOUR_PACKAGE" targetId={tour.id} />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sticky Bottom Price & Book Now Bar (matching reference UI) */}
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-5 py-3.5 shadow-[0_-6px_24px_rgba(15,23,42,0.08)] backdrop-blur-md">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
            <div>
              <p className="font-display text-lg font-black text-slate-900">
                {formatCurrency(estimatedTotal)}{" "}
                <span className="text-xs font-semibold text-slate-500">total</span>
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                {adultsNum} guests • {formatCurrency(perPersonPrice)}/person
                {isB2B && b2bCommValue > 0 && (
                  <span className="ml-1 font-bold text-emerald-700">
                    • +{formatCurrency(b2bCommValue)} wallet
                  </span>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                navigate(`/tours/${tour.slug || tour.id}/book${isB2B ? "?source=b2b" : ""}`)
              }
              className="rounded-full bg-slate-950 px-7 py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#0B2559] active:scale-[0.98]"
            >
              Book now
            </button>
          </div>
        </div>
      </div>

      {/* Booking Modal (B2B Agent or Customer) */}
      <Modal
        isOpen={bookingModalOpen}
        onClose={() => setBookingModalOpen(false)}
        title={isB2B ? `B2B Tour Booking — ${tour.title}` : `Book ${tour.title}`}
      >
        <form onSubmit={handleBookTour} className="space-y-3.5">
          {isB2B && savedCustomers.length > 0 && (
            <Select
              label="Reuse Saved Customer (Optional)"
              value={b2bCustomerId}
              onChange={(e) => {
                const cid = e.target.value;
                setB2bCustomerId(cid);
                const found = savedCustomers.find((c) => c._id === cid);
                if (found) {
                  setBookingForm((p) => ({
                    ...p,
                    contactName: found.fullName,
                    contactPhone: found.phone,
                    contactEmail: found.email || "",
                  }));
                }
              }}
            >
              <option value="">-- Enter New Customer --</option>
              {savedCustomers.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.fullName} ({c.phone})
                </option>
              ))}
            </Select>
          )}

          {departures.length > 0 ? (
            <Select
              label="Departure Date"
              value={bookingForm.tourDepartureId}
              onChange={(e) => {
                const dep = departures.find((d) => d._id === e.target.value);
                setBookingForm((p) => ({
                  ...p,
                  tourDepartureId: e.target.value,
                  travelDate: dep?.departureDate
                    ? new Date(dep.departureDate).toISOString().slice(0, 10)
                    : p.travelDate,
                }));
              }}
            >
              {departures.map((d) => (
                <option key={d._id} value={d._id}>
                  {new Date(d.departureDate).toLocaleDateString("en-IN", { dateStyle: "medium" })} •{" "}
                  {d.maxGroupCapacity - d.bookedSeats} seats left
                </option>
              ))}
            </Select>
          ) : (
            <Input
              label="Preferred Travel Date"
              type="date"
              required
              value={bookingForm.travelDate}
              onChange={(e) => setBookingForm((p) => ({ ...p, travelDate: e.target.value }))}
            />
          )}

          <div className="grid grid-cols-3 gap-2.5">
            <Input
              label="Adults"
              type="number"
              min="1"
              value={bookingForm.adults}
              onChange={(e) => setBookingForm((p) => ({ ...p, adults: e.target.value }))}
            />
            <Input
              label="Children"
              type="number"
              min="0"
              value={bookingForm.children}
              onChange={(e) => setBookingForm((p) => ({ ...p, children: e.target.value }))}
            />
            <Input
              label="Infants"
              type="number"
              min="0"
              value={bookingForm.infants}
              onChange={(e) => setBookingForm((p) => ({ ...p, infants: e.target.value }))}
            />
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <Input
              label={isB2B ? "Customer Full Name *" : "Full Name *"}
              required
              value={bookingForm.contactName}
              onChange={(e) => setBookingForm((p) => ({ ...p, contactName: e.target.value }))}
            />
            <Input
              label={isB2B ? "Customer Phone *" : "Phone *"}
              required
              value={bookingForm.contactPhone}
              onChange={(e) => setBookingForm((p) => ({ ...p, contactPhone: e.target.value }))}
            />
          </div>

          <Input
            label="Email (Optional)"
            type="email"
            value={bookingForm.contactEmail}
            onChange={(e) => setBookingForm((p) => ({ ...p, contactEmail: e.target.value }))}
          />

          {isB2B ? (
            <>
              <Input
                label="Customer Selling Price (₹, optional)"
                type="number"
                min="0"
                value={customerSellingPrice}
                onChange={(e) => setCustomerSellingPrice(e.target.value)}
                placeholder="Leave blank for public price"
              />
              {b2bQuote && (
                <div className="rounded-2xl bg-slate-50 p-3 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Full Amount Payable</span>
                    <span className="font-extrabold text-slate-900">
                      {formatCurrency(b2bQuote.finalPayableAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between text-emerald-700">
                    <span className="font-bold">Instant Wallet Commission</span>
                    <span className="font-extrabold">+{formatCurrency(b2bQuote.commissionAmount)}</span>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-2">
              <div className="flex gap-2">
                <Input
                  placeholder="Promo / Coupon code"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                />
                <Button type="button" variant="outline" onClick={handleApplyCoupon}>
                  Apply
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCalculateEstimate}
                  disabled={estimating}
                >
                  {estimating ? "..." : "Fare"}
                </Button>
              </div>
              {estimate && (
                <div className="rounded-xl bg-slate-50 p-3 text-xs">
                  <div className="flex justify-between font-bold text-slate-900">
                    <span>Total Estimated Fare</span>
                    <span>{formatCurrency(estimate.breakdown?.finalEstimatedAmount)}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setBookingModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={bookingSubmitting}>
              {bookingSubmitting
                ? "Confirming..."
                : isB2B
                ? "Confirm B2B Booking"
                : "Confirm & Proceed to Pay"}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
