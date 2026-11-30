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
      <section className="relative overflow-hidden bg-white pb-6 text-slate-900 sm:bg-slate-900 sm:pb-28 sm:pt-14 sm:text-white">
        <img
          src="/images/hero-varanasi.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 hidden h-full w-full object-cover opacity-65 sm:block"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 hidden bg-gradient-to-r from-slate-950/90 via-slate-900/65 to-slate-900/25 sm:block"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-32 bg-gradient-to-t from-[#F7F9FC] via-[#F7F9FC]/60 to-transparent sm:block"
        />

        {/* Mobile Scenic Varanasi Hero Banner */}
        <div className="relative h-56 w-full overflow-hidden sm:hidden">
          <img
            src="/images/hero-varanasi.jpg"
            alt="Varanasi ghats and taxi service"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-900/20 via-slate-900/45 to-slate-950/85" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white to-transparent"
          />
          <div className="absolute inset-x-0 bottom-9 px-4">
            <p className="font-display text-2xl font-extrabold tracking-tight text-white">
              Varanasi Taxi &amp; Rentals
            </p>
            <p className="mt-0.5 text-xs font-medium text-slate-200">
              Local sightseeing, airport transfers &amp; outstation cabs
            </p>
          </div>
        </div>

        <PageContainer className="relative z-10 -mt-6 sm:mt-0">
          <div className="max-w-3xl">
            <span className="mb-3 hidden items-center rounded-full border border-teal-400/40 bg-teal-500/20 px-3.5 py-1 text-xs font-semibold text-teal-200 sm:inline-flex">
              Challa Brother Tour &amp; Travels • Varanasi, Uttar Pradesh
            </span>
            <h1 className="sr-only sm:not-sr-only sm:text-5xl sm:font-extrabold sm:leading-tight sm:tracking-tight">
              Taxi Service in Varanasi, Tour Packages &amp; Outstation Cab Booking
            </h1>
            <p className="mt-4 hidden text-base leading-relaxed text-slate-200 sm:block sm:text-lg">
              {BUSINESS_INFO.description} Serving Varanasi Airport (VNS), Kashi
              Vishwanath local sightseeing, Ayodhya, Prayagraj, and Bodh Gaya.
            </p>

            <div className="mt-6 hidden flex-wrap gap-3 sm:flex">
              <a
                href={BUSINESS_INFO.phoneHref}
                onClick={() => cmsService.trackEvent("PHONE_CLICK", "/", "hero_call")}
                className="inline-flex items-center gap-2 rounded-full bg-[#0D5C53] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#094740]"
              >
                <Phone className="h-4 w-4" />
                Call Now: {BUSINESS_INFO.phoneDisplay}
              </a>
              <a
                href={BUSINESS_INFO.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => cmsService.trackEvent("WHATSAPP_CLICK", "/", "hero_whatsapp")}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-500"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp Enquiry
              </a>
              <Link to="/contact-us">
                <Button variant="outline" className="rounded-full border-white/30 bg-white/10 px-5 py-2.5 text-white hover:bg-white/20">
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
      <section className="hidden bg-[#F7F9FC] pb-10 sm:block">
        <PageContainer className="relative z-20 -mt-16">
          <HeroVehicleSearchForm />

          <div className="mt-8">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">
                Popular Varanasi Routes
              </h2>
              <Link
                to="/vehicles"
                className="text-xs font-bold text-[#0D5C53] hover:underline"
              >
                View all fares
              </Link>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {[
                {
                  tag: "Airport Transfer",
                  route: "Varanasi Airport (VNS) → Ghats",
                  meta: "25 km • AC Sedan • Meet & greet at terminal",
                  price: "From ₹850",
                  to: "/vehicles?pickupCity=Varanasi+Airport&dropCity=Varanasi&serviceType=AIRPORT_TRANSFER",
                },
                {
                  tag: "Local Sightseeing",
                  route: "Kashi Vishwanath & Sarnath",
                  meta: "8 hrs / 80 km • Sedan or SUV • Local driver",
                  price: "From ₹1,600",
                  to: "/vehicles?pickupCity=Varanasi&dropCity=Sarnath&serviceType=LOCAL_RENTAL",
                },
                {
                  tag: "Outstation",
                  route: "Varanasi → Ayodhya / Prayagraj",
                  meta: "One-way or round trip • Dzire, Ertiga, Innova",
                  price: "From ₹3,400",
                  to: "/vehicles?pickupCity=Varanasi&dropCity=Ayodhya&serviceType=OUTSTATION",
                },
              ].map((item) => (
                <Link
                  key={item.route}
                  to={item.to}
                  className="group rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
                >
                  <span className="inline-block rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-[#0D5C53]">
                    {item.tag}
                  </span>
                  <p className="mt-2 text-sm font-extrabold text-slate-900">
                    {item.route}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">{item.meta}</p>
                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                    <span className="text-sm font-extrabold text-slate-900">
                      {item.price}
                    </span>
                    <span className="text-xs font-bold text-[#0D5C53] group-hover:underline">
                      Select Route
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </PageContainer>
      </section>

      {/* 2. Varanasi & Outstation SEO Service Pages */}
      <section className="py-8 sm:py-14">
        <PageContainer>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                Varanasi Taxi, Airport &amp; Outstation Services
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Dedicated local sightseeing, airport transfers, and intercity cab services from Varanasi.
              </p>
            </div>
            <Link
              to="/contact-us"
              className="hidden items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-800 sm:inline-flex"
            >
              Enquire for custom route <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-5 grid gap-3 sm:mt-6 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {VARANASI_SERVICE_PAGES.map((svc, idx) => {
              const isAirport = svc.slug.includes("airport");
              return (
                <Link key={svc.slug} to={`/${svc.slug}`}>
                  <Card className="h-full rounded-2xl p-3.5 transition hover:-translate-y-0.5 hover:border-teal-300 sm:p-5">
                    <div className="flex items-center gap-3.5">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                          isAirport
                            ? "bg-[#EEF3FF] text-[#00349A]"
                            : idx % 2 === 0
                            ? "bg-[#EAF7F4] text-teal-700"
                            : "bg-[#EEF3FF] text-[#00349A]"
                        }`}
                      >
                        {isAirport ? (
                          <Plane className="h-5 w-5" />
                        ) : (
                          <Route className="h-5 w-5" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-bold text-slate-900 sm:text-base">
                          {svc.label}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
                          {svc.shortDesc}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>

          <Link
            to="/contact-us"
            className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-800 sm:hidden"
          >
            Enquire for custom route <ArrowRight className="h-4 w-4" />
          </Link>
        </PageContainer>
      </section>

      {/* 3. Vehicle Categories & Live Fleet */}
      <section className="bg-white py-14">
        <PageContainer>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                Available Vehicle Options
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Explore Hatchbacks, Sedans, SUVs, MUVs, Tempo Travellers, Mini Buses, and Buses.
              </p>
            </div>
            <Link
              to="/vehicles"
              className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-800"
            >
              Browse all vehicles <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {categories.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {categories.map((cat) => (
                <Link
                  key={cat._id}
                  to={`/vehicles?categoryId=${cat._id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
                >
                  <Car className="h-3.5 w-3.5 text-teal-600" />
                  {cat.name}
                </Link>
              ))}
            </div>
          )}

          {loadingData ? (
            <div className="mt-6">
              <LoadingState label="Loading vehicles..." />
            </div>
          ) : vehicles.length === 0 ? (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {VEHICLE_OPTIONS_SHOWCASE.map((item) => (
                <Link key={item.name} to={item.to}>
                  <Card className="group flex h-full flex-col overflow-hidden transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md">
                    <div className="aspect-[16/10] w-full overflow-hidden bg-slate-50">
                      <img
                        src={item.image}
                        alt={item.alt}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="flex flex-1 items-center justify-between gap-3 p-4">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">
                          {item.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {item.subtitle}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-teal-700">
                        Enquire <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {vehicles.map((v) => (
                <VehicleCard key={v._id} vehicle={v} />
              ))}
            </div>
          )}
        </PageContainer>
      </section>

      {/* 4. Destinations & Tour Packages */}
      <section className="py-14">
        <PageContainer>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                Pilgrimage Destinations &amp; Tour Packages
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Varanasi, Ayodhya, Prayagraj, and Bodh Gaya travel guides and tour packages.
              </p>
            </div>
            <div className="flex gap-4">
              <Link
                to="/destinations"
                className="text-sm font-semibold text-teal-700 hover:text-teal-800"
              >
                All Destinations
              </Link>
              <Link
                to="/tours"
                className="text-sm font-semibold text-teal-700 hover:text-teal-800"
              >
                All Tour Packages
              </Link>
            </div>
          </div>

          {destinations.length > 0 && (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {destinations.slice(0, 4).map((dest) => (
                <Link key={dest._id} to={`/destinations/${dest.slug}`}>
                  <Card className="overflow-hidden transition hover:-translate-y-0.5 hover:border-teal-300">
                    {dest.mainImage && (
                      <img
                        src={dest.mainImage}
                        alt={`${dest.name} pilgrimage and sightseeing travel guide`}
                        loading="lazy"
                        className="h-40 w-full object-cover"
                      />
                    )}
                    <div className="p-4">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-700">
                        <MapPin className="h-3.5 w-3.5" />
                        {dest.state || dest.country}
                      </div>
                      <h3 className="mt-1 text-base font-bold text-slate-900">
                        {dest.name}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                        {dest.shortDescription}
                      </p>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          )}

          {tours.length > 0 && (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {tours.map((t) => (
                <Link key={t._id} to={`/tours/${t._id}`}>
                  <Card className="h-full p-4 transition hover:-translate-y-0.5 hover:border-teal-300">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-700">
                      <Compass className="h-3.5 w-3.5" />
                      {t.durationDays} Days / {t.durationNights} Nights
                    </div>
                    <h3 className="mt-1 text-base font-bold text-slate-900">
                      {t.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">{t.destinationCity}</p>
                    {t.basePricePerPerson > 0 && (
                      <p className="mt-2 text-sm font-bold text-slate-900">
                        From {formatCurrency(t.basePricePerPerson)}
                      </p>
                    )}
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </PageContainer>
      </section>

      {/* 5. Why Challa Brother Tour & Travels + FAQs */}
      <section className="bg-white py-14">
        <PageContainer>
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Badge tone="teal">Verified Varanasi Travel Desk</Badge>
              <h2 className="mt-3 text-2xl font-bold text-slate-900">
                Direct Booking &amp; Honest Local Support
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {BUSINESS_INFO.brandName} operates from {BUSINESS_INFO.location},
                helping travellers book local sightseeing cabs, Varanasi Airport
                pickups, outstation taxis, Tempo Travellers, and pilgrimage tours.
              </p>
              <div className="mt-5 space-y-2.5 text-sm text-slate-700">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-teal-600" />
                  Direct phone &amp; WhatsApp support: {BUSINESS_INFO.phoneDisplay}
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-teal-600" />
                  Email: {BUSINESS_INFO.email}
                </div>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href={BUSINESS_INFO.phoneHref}
                  onClick={() => cmsService.trackEvent("PHONE_CLICK", "/", "about_call")}
                >
                  <Button>
                    <Phone className="h-4 w-4" />
                    Call {BUSINESS_INFO.phoneDisplay}
                  </Button>
                </a>
                <Link to="/about-us">
                  <Button variant="outline">About Us</Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <h2 className="text-2xl font-bold text-slate-900">
                Frequently Asked Questions
              </h2>
              <div className="mt-4 space-y-3">
                {faqs.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <Card key={item._id || item.question} className="overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                        className="flex w-full items-center justify-between gap-3 p-4 text-left text-sm font-bold text-slate-900"
                      >
                        <span>{item.question}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="border-t border-slate-100 px-4 pb-4 pt-3 text-sm leading-relaxed text-slate-600">
                          {item.answer}
                        </div>
                      )}
                    </Card>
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
