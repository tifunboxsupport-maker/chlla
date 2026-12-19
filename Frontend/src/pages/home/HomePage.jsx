import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Car,
  ChevronDown,
  ChevronRight,
  Compass,
  MapPin,
  MessageCircle,
  Phone,
  Plane,
  Route,
  ShieldCheck,
} from "lucide-react";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import {
  JsonLd,
  buildFaqSchema,
  buildTravelAgencySchema,
} from "../../components/common/JsonLd";
import Seo from "../../components/common/Seo";
import { LoadingState } from "../../components/common/StateViews";
import HeroVehicleSearchForm from "../../components/forms/HeroVehicleSearchForm";
import PageContainer from "../../components/layout/PageContainer";
import VehicleCard from "../../components/vehicles/VehicleCard";
import { BUSINESS_INFO, VARANASI_SERVICE_PAGES } from "../../constants/business";
import cmsService from "../../services/cms.service";
import { tourService } from "../../services/tour.service";
import { vehicleService } from "../../services/vehicle.service";
import { getDestinationImage } from "../../utils/destinationImages";
import { formatCurrency } from "../../utils/formatters";

const VEHICLE_OPTIONS_SHOWCASE = [
  {
    name: "Hatchback",
    subtitle: "Compact City & Airport Transfers",
    image: "/images/vehicles/hatchback.jpg",
    alt: "Clean silver hatchback car for Varanasi city and airport taxi rides",
    to: "/cab-service-in-varanasi",
  },
  {
    name: "Sedan",
    subtitle: "Comfortable Local & Outstation Cabs",
    image: "/images/vehicles/sedan.jpg",
    alt: "Clean white sedan car for Varanasi sightseeing and outstation travel",
    to: "/taxi-service-in-varanasi",
  },
  {
    name: "SUV & MUV",
    subtitle: "Spacious Family & Highway Travel",
    image:
      "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=900&q=80",
    alt: "Clean white SUV for Varanasi to Ayodhya and Prayagraj family travel",
    to: "/outstation-taxi-varanasi",
  },
  {
    name: "Tempo Traveller",
    subtitle: "Group Pilgrimage & Family Yatras",
    image:
      "https://images.unsplash.com/photo-1559416523-140ddc3d238c?auto=format&fit=crop&w=900&q=80",
    alt: "Tempo Traveller van for group tours in Varanasi",
    to: "/tempo-traveller-bus-rental-varanasi",
  },
  {
    name: "Mini Bus & Bus",
    subtitle: "Large Group Tours & Weddings",
    image:
      "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=900&q=80",
    alt: "Tourist bus and mini bus rental in Varanasi",
    to: "/tempo-traveller-bus-rental-varanasi",
  },
];

const FALLBACK_FAQS = [
  {
    question: "How can I book a taxi in Varanasi?",
    answer:
      "You can book a taxi in Varanasi with Challa Brother Tour & Travels by calling +91 79912 73003, messaging on WhatsApp, or submitting an enquiry on our website.",
  },
  {
    question: "Do you provide local sightseeing taxi services?",
    answer:
      "Yes, we provide Varanasi local sightseeing taxis covering Kashi Vishwanath Temple, Ganga ghats, Sarnath, BHU, and Ramnagar Fort.",
  },
  {
    question: "Can I book a taxi from Varanasi Airport?",
    answer:
      "Yes, we arrange pickup and drop taxis at Lal Bahadur Shastri International Airport (Babatpur, Varanasi).",
  },
  {
    question: "Do you provide outstation taxi services?",
    answer:
      "Yes, we offer outstation cabs from Varanasi to Ayodhya, Prayagraj, Bodh Gaya, Gaya, and nearby regional destinations.",
  },
  {
    question: "Can I book a tempo traveller in Varanasi?",
    answer:
      "Yes, Tempo Travellers, Mini Buses, and Buses are available for family pilgrimages, weddings, and group tours.",
  },
];

export default function HomePage() {
  const [categories, setCategories] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [tours, setTours] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [siteConfig, setSiteConfig] = useState(null);
  const [loadingData, setLoadingData] = useState(true);
  const [openFaq, setOpenFaq] = useState(0);
  const [selectedVehicleCat, setSelectedVehicleCat] = useState("ALL");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [cats, vehData, tourData, destData, cfg] = await Promise.all([
          vehicleService.getCategories().catch(() => []),
          vehicleService.listPublicVehicles({ limit: 6 }).catch(() => ({ vehicles: [] })),
          tourService.listPublicTours({ limit: 4 }).catch(() => ({ tours: [] })),
          cmsService.listDestinations().catch(() => []),
          cmsService.getSiteConfig().catch(() => null),
        ]);
        if (!active) return;
        setCategories(cats || []);
        setVehicles(vehData?.vehicles || []);
        setTours(tourData?.tours || []);
        setDestinations(destData || []);
        setSiteConfig(cfg);
      } finally {
        if (active) setLoadingData(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const faqs =
    siteConfig?.faqs?.length > 0
      ? siteConfig.faqs.filter((f) => f.includeInSchema !== false)
      : FALLBACK_FAQS;

  const agencySchema = buildTravelAgencySchema(siteConfig?.businessProfile || {});
  const faqSchema = buildFaqSchema(faqs);

  return (
    <>
      <Seo
        fullTitle="Challa Brothers Tour & Travels | Taxi Service in Varanasi"
        description="Book reliable taxi services in Varanasi with Challa Brothers Tour & Travels. Local sightseeing, airport transfers, outstation cabs, tempo travellers, buses and pilgrimage tour packages. Call +91 79912 73003."
        canonicalPath="/"
      />
      <JsonLd id="travel-agency-schema" data={agencySchema} />
      {faqSchema && <JsonLd id="home-faq-schema" data={faqSchema} />}

      {/* 1. Hero + Search */}
      <section className="relative overflow-hidden bg-[#FDFBF9] pb-6 text-slate-900 sm:bg-[#1A0D10] sm:pb-32 sm:pt-12 sm:text-white">
        <img
          src="/images/hero-varanasi.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 hidden h-full w-full object-cover opacity-65 sm:block"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 hidden bg-gradient-to-r from-[#1A0D10]/90 via-[#2C1419]/65 to-[#1A0D10]/30 sm:block"
        />

        {/* Mobile Scenic Varanasi Hero Banner */}
        <div className="relative h-56 w-full overflow-hidden sm:hidden">
          <img
            src="/images/hero-varanasi.jpg"
            alt="Varanasi ghats and taxi service"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#1A0D10]/20 via-[#1A0D10]/45 to-[#1A0D10]/85" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#FDFBF9] to-transparent"
          />
          <div className="absolute inset-x-0 bottom-9 px-4">
            <p className="font-display text-2xl font-bold tracking-tight text-white">
              Varanasi Taxi &amp; Rentals
            </p>
            <p className="mt-0.5 text-xs font-medium text-slate-200">
              Local sightseeing, airport transfers &amp; outstation cabs
            </p>
          </div>
        </div>

        <PageContainer className="relative z-10 -mt-6 sm:mt-0">
          <div className="max-w-2xl">
            <span className="mb-3 hidden items-center rounded-full bg-[#0D4A3E] px-3.5 py-1 text-xs font-semibold text-white sm:inline-flex">
              Challa Brothers Tour &amp; Travels • Varanasi, Uttar Pradesh
            </span>
            <h1 className="sr-only sm:not-sr-only sm:font-display sm:text-[40px] sm:font-bold sm:leading-[1.15] sm:tracking-tight">
              Taxi Service in Varanasi, Tour Packages &amp; Outstation Cab Booking
            </h1>
            <p className="mt-3.5 hidden max-w-xl text-sm leading-relaxed text-slate-200/95 sm:block sm:text-[15px]">
              {BUSINESS_INFO.description} Serving Varanasi Airport (VNS), Kashi
              Vishwanath local sightseeing, Ayodhya, Prayagraj, and Bodh Gaya.
            </p>

            <div className="mt-6 hidden flex-wrap gap-3 sm:flex">
              <a
                href={BUSINESS_INFO.phoneHref}
                onClick={() => cmsService.trackEvent("PHONE_CLICK", "/", "hero_call")}
                className="inline-flex items-center gap-2 rounded-full bg-[#6B1D2F] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#561625]"
              >
                <Phone className="h-4 w-4" />
                Call Now: {BUSINESS_INFO.phoneDisplay}
              </a>
              <a
                href={BUSINESS_INFO.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => cmsService.trackEvent("WHATSAPP_CLICK", "/", "hero_whatsapp")}
                className="inline-flex items-center gap-2 rounded-full bg-[#0D4A3E] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#09382F]"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp Enquiry
              </a>
              <Link to="/contact-us">
                <Button className="rounded-full border-0 bg-white px-5 py-2.5 text-sm font-bold text-slate-900 shadow-sm hover:bg-[#F8F4F1]">
                  Request Quote
                </Button>
              </Link>
            </div>
          </div>

          <div className="text-slate-900 sm:hidden">
            <HeroVehicleSearchForm />
          </div>
        </PageContainer>
      </section>

      {/* Desktop Floating Search Card + Popular Varanasi Routes */}
      <section className="hidden bg-[#FDFBF9] pb-10 sm:block">
        <PageContainer className="relative z-20 -mt-20">
          <div className="mx-auto max-w-5xl">
            <HeroVehicleSearchForm />
          </div>

          <div className="mt-8">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-slate-900">
                Popular Varanasi Routes
              </h2>
              <Link
                to="/vehicles"
                className="text-xs font-bold text-[#0D4A3E] hover:underline"
              >
                View all fares →
              </Link>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {[
                {
                  tag: "Airport Transfer",
                  route: "Varanasi Airport (VNS) → Ghats",
                  meta: "25 km • AC Sedan • Meet & greet at terminal",
                  price: "₹950.00",
                  to: "/vehicles?pickupCity=Varanasi+Airport&dropCity=Varanasi&serviceType=AIRPORT_TRANSFER",
                },
                {
                  tag: "Local Sightseeing",
                  route: "Kashi Vishwanath & Sarnath",
                  meta: "8 hrs / 80 km • Sedan or SUV • Local driver",
                  price: "₹2,200.00",
                  to: "/vehicles?pickupCity=Varanasi&dropCity=Sarnath&serviceType=LOCAL_RENTAL",
                },
                {
                  tag: "Outstation",
                  route: "Varanasi → Ayodhya / Prayagraj",
                  meta: "One-way or round trip • Dzire, Ertiga, Innova",
                  price: "₹13.00 / km",
                  to: "/vehicles?pickupCity=Varanasi&dropCity=Ayodhya&serviceType=OUTSTATION",
                },
              ].map((item) => (
                <Link
                  key={item.route}
                  to={item.to}
                  className="group rounded-2xl border border-[#E5D8D5] bg-white p-4 shadow-2xs transition hover:-translate-y-0.5 hover:border-[#6B1D2F]/40 hover:shadow-md"
                >
                  <span className="inline-block rounded-full border border-[#D4E2D9] bg-[#F4F9F6] px-2.5 py-0.5 text-[11px] font-bold text-[#2F684E]">
                    {item.tag}
                  </span>
                  <p className="mt-2 font-display text-sm font-bold text-slate-900">
                    {item.route}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">{item.meta}</p>
                  <div className="mt-3 flex items-center justify-between border-t border-[#E5D8D5]/70 pt-2.5">
                    <span className="font-display text-sm font-bold text-[#6B1D2F]">
                      {item.price}
                    </span>
                    <span className="text-xs font-bold text-[#6B1D2F] group-hover:underline">
                      Select route →
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </PageContainer>
      </section>

      {/* 2. Varanasi & Outstation SEO Service Pages */}
      <section className="bg-[#FDFBF9] py-8 sm:py-12">
        <PageContainer>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900">
                Varanasi Taxi, Airport &amp; Outstation Services
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Dedicated local sightseeing, airport transfers, and intercity cab services from Varanasi.
              </p>
            </div>
            <Link
              to="/contact-us"
              className="hidden items-center gap-1 text-xs font-bold text-[#6B1D2F] hover:underline sm:inline-flex"
            >
              Enquire for custom route →
            </Link>
          </div>

          <div className="mt-5 grid gap-3 sm:mt-6 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {VARANASI_SERVICE_PAGES.map((svc) => {
              const isAirport = svc.slug.includes("airport");
              return (
                <Link key={svc.slug} to={`/${svc.slug}`}>
                  <div className="h-full rounded-2xl border border-[#E5D8D5] bg-white p-3.5 shadow-2xs transition hover:-translate-y-0.5 hover:border-[#6B1D2F] hover:shadow-md sm:p-4">
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDF1F1] text-[#6B1D2F]">
                        {isAirport ? (
                          <Plane className="h-5 w-5" />
                        ) : (
                          <Route className="h-5 w-5" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-display text-sm font-bold text-slate-900 sm:text-base">
                          {svc.label}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {svc.shortDesc}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          <Link
            to="/contact-us"
            className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#6B1D2F] hover:underline sm:hidden"
          >
            Enquire for custom route →
          </Link>
        </PageContainer>
      </section>

      {/* 3. Vehicle Categories & Live Fleet */}
      <section className="bg-[#FDFBF9] py-10 sm:py-12">
        <PageContainer>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900">
                Available Vehicle Options
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Explore Hatchbacks, Sedans, SUVs, MUVs, Tempo Travellers, Mini Buses, and Buses.
              </p>
            </div>
            <Link
              to="/vehicles"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#6B1D2F] hover:underline"
            >
              Browse all vehicles →
            </Link>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedVehicleCat("ALL")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                selectedVehicleCat === "ALL"
                  ? "bg-[#6B1D2F] text-white shadow-xs"
                  : "border border-[#E5D8D5] bg-white text-slate-700 hover:bg-[#F8F4F1]"
              }`}
            >
              All Vehicles
            </button>
            {categories.map((cat) => {
              const isSelected = selectedVehicleCat === cat._id;
              return (
                <button
                  key={cat._id}
                  type="button"
                  onClick={() => setSelectedVehicleCat(cat._id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    isSelected
                      ? "bg-[#6B1D2F] text-white shadow-xs"
                      : "border border-[#E5D8D5] bg-white text-slate-700 hover:bg-[#F8F4F1]"
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>

          {loadingData ? (
            <div className="mt-6">
              <LoadingState label="Loading vehicles..." />
            </div>
          ) : vehicles.length === 0 ? (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {VEHICLE_OPTIONS_SHOWCASE.map((item) => (
                <Link key={item.name} to={item.to}>
                  <div className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#E5D8D5] bg-white shadow-2xs transition hover:-translate-y-0.5 hover:border-[#6B1D2F]/40 hover:shadow-md">
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#F8F4F1]">
                      <img
                        src={item.image}
                        alt={item.alt}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="flex flex-1 items-center justify-between gap-3 p-4">
                      <div>
                        <h3 className="font-display text-base font-bold text-slate-900">
                          {item.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {item.subtitle}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#6B1D2F]">
                        View &amp; Book →
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {vehicles
                .filter(
                  (v) =>
                    selectedVehicleCat === "ALL" ||
                    (v.category?._id || v.categoryId?._id || v.categoryId) === selectedVehicleCat
                )
                .map((v) => (
                  <VehicleCard key={v._id} vehicle={v} />
                ))}
            </div>
          )}
        </PageContainer>
      </section>

      {/* 4. Destinations & Tour Packages */}
      <section className="bg-[#FDFBF9] py-12">
        <PageContainer>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900">
                Pilgrimage Destinations &amp; Tour Packages
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Varanasi, Ayodhya, Prayagraj, and Bodh Gaya travel guides and tour packages.
              </p>
            </div>
            <div className="flex gap-4">
              <Link
                to="/destinations"
                className="text-xs font-bold text-[#6B1D2F] hover:underline"
              >
                All Destinations →
              </Link>
              <Link
                to="/tours"
                className="text-xs font-bold text-[#6B1D2F] hover:underline"
              >
                All Tour Packages →
              </Link>
            </div>
          </div>

          {destinations.length > 0 && (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {destinations.slice(0, 4).map((dest) => (
                <Link key={dest._id} to={`/destinations/${dest.slug}`}>
                  <div className="overflow-hidden rounded-2xl border border-[#E5D8D5] bg-white shadow-2xs transition hover:-translate-y-0.5 hover:border-[#6B1D2F]/40 hover:shadow-md">
                    <img
                      src={getDestinationImage(dest)}
                      alt={`${dest.name} pilgrimage and sightseeing travel guide`}
                      loading="lazy"
                      className="h-40 w-full object-cover"
                    />
                    <div className="p-4">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6B1D2F]">
                        <MapPin className="h-3.5 w-3.5" />
                        <span>{dest.state || dest.country}</span>
                      </div>
                      <h3 className="mt-1 font-display text-base font-bold text-slate-900">
                        {dest.name}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                        {dest.shortDescription}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {tours.length > 0 && (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {tours.map((t) => (
                <Link key={t._id} to={`/tours/${t.slug || t._id}`}>
                  <div className="h-full rounded-2xl border border-[#E5D8D5] bg-white p-4 shadow-2xs transition hover:-translate-y-0.5 hover:border-[#6B1D2F]/40 hover:shadow-md">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6B1D2F]">
                      <Compass className="h-3.5 w-3.5" />
                      {t.durationDays} Days / {t.durationNights} Nights
                    </div>
                    <h3 className="mt-1 font-display text-base font-bold text-slate-900">
                      {t.name || t.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">{t.startingLocation || t.destinationCity}</p>
                    {(t.startingPrice > 0 || t.basePricePerPerson > 0) && (
                      <p className="mt-2 font-display text-sm font-bold text-[#6B1D2F]">
                        From {formatCurrency(t.startingPrice || t.basePricePerPerson)}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </PageContainer>
      </section>

      {/* 5. Why Challa Brother Tour & Travels + FAQs */}
      <section className="border-t border-[#E5D8D5]/70 bg-[#FDFBF9] py-14">
        <PageContainer>
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <span className="inline-flex items-center rounded-full border border-[#D4E2D9] bg-[#F4F9F6] px-3 py-1 text-xs font-bold text-[#2F684E]">
                Verified Varanasi Travel Desk
              </span>
              <h2 className="mt-3 font-display text-2xl font-bold text-slate-900">
                Direct Booking &amp; Honest Local Support
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {BUSINESS_INFO.brandName} operates from {BUSINESS_INFO.location},
                helping travellers book local sightseeing cabs, Varanasi Airport
                pickups, outstation taxis, Tempo Travellers, and pilgrimage tours.
              </p>
              <div className="mt-5 space-y-2.5 text-sm text-slate-700">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#6B1D2F]" />
                  Direct phone &amp; WhatsApp support: {BUSINESS_INFO.phoneDisplay}
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#6B1D2F]" />
                  Email: {BUSINESS_INFO.email}
                </div>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href={BUSINESS_INFO.phoneHref}
                  onClick={() => cmsService.trackEvent("PHONE_CLICK", "/", "about_call")}
                >
                  <Button className="rounded-full border-0 bg-[#6B1D2F] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#561625]">
                    <Phone className="h-4 w-4" />
                    Call {BUSINESS_INFO.phoneDisplay}
                  </Button>
                </a>
                <Link to="/about-us">
                  <Button variant="outline" className="rounded-full border-[#E5D8D5] bg-white px-5 py-2.5 text-sm font-bold text-slate-800 hover:bg-[#F8F4F1]">
                    About Us
                  </Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <h2 className="font-display text-2xl font-bold text-slate-900">
                Frequently Asked Questions
              </h2>
              <div className="mt-4 space-y-3">
                {faqs.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={item._id || item.question} className="overflow-hidden rounded-2xl border border-[#E5D8D5] bg-white shadow-2xs">
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                        className="flex w-full items-center justify-between gap-3 p-4 text-left text-sm font-bold text-slate-900"
                      >
                        <span>{item.question}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[#6B1D2F] transition-transform ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="border-t border-[#E5D8D5]/70 px-4 pb-4 pt-3 text-sm leading-relaxed text-slate-600">
                          {item.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </PageContainer>
      </section>
    </>
  );
}
