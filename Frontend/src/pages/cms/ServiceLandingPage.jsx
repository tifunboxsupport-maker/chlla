import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Car,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Input from "../../components/common/Input";
import {
  JsonLd,
  buildFaqSchema,
  buildTravelAgencySchema,
} from "../../components/common/JsonLd";
import Seo from "../../components/common/Seo";
import { ErrorState, LoadingState } from "../../components/common/StateViews";
import PageContainer from "../../components/layout/PageContainer";
import { BUSINESS_INFO, VARANASI_SERVICE_PAGES } from "../../constants/business";
import { useToast } from "../../context/ToastContext";
import cmsService from "../../services/cms.service";
import { extractApiError } from "../../utils/formatters";

export default function ServiceLandingPage({ slug }) {
  const toast = useToast();
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    pickupLocation: "Varanasi",
    dropLocation: "",
    travelDate: "",
    vehicleType: "Sedan",
    message: "",
    website: "",
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    cmsService
      .getPageBySlug(slug)
      .then((res) => {
        if (active) setPage(res);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, "Service page not found"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const handleEnquiry = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await cmsService.submitEnquiry({
        ...form,
        enquiryType: "TAXI",
        sourcePage: `/${slug}`,
      });
      toast.success("Enquiry submitted! We will call you shortly.");
      setForm({
        fullName: "",
        phone: "",
        email: "",
        pickupLocation: "Varanasi",
        dropLocation: "",
        travelDate: "",
        vehicleType: "Sedan",
        message: "",
        website: "",
      });
    } catch (err) {
      toast.error(extractApiError(err, "Unable to submit enquiry"));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <PageContainer className="py-12">
        <LoadingState label="Loading service details..." />
      </PageContainer>
    );
  }

  if (error || !page) {
    return (
      <PageContainer className="py-12">
        <ErrorState message={error || "Page unavailable"} />
      </PageContainer>
    );
  }

  const faqSchema = buildFaqSchema(page.faqs || []);
  const agencySchema = buildTravelAgencySchema();

  return (
    <>
      <Seo
        fullTitle={page.seo?.title || `${page.title} | ${BUSINESS_INFO.brandName}`}
        description={page.seo?.description || page.subtitle}
        canonicalPath={`/${page.slug}`}
        canonicalUrl={page.seo?.canonicalUrl || undefined}
        ogImage={page.seo?.ogImage || page.heroImage || undefined}
        noIndex={Boolean(page.seo?.noIndex)}
      />
      <JsonLd id="service-agency-schema" data={agencySchema} />
      {faqSchema && <JsonLd id="service-faq-schema" data={faqSchema} />}

      <section className="bg-slate-900 py-12 text-white sm:py-16">
        <PageContainer>
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <Badge
                tone="teal"
                className="mb-3 border-teal-500/30 bg-teal-500/15 text-teal-200"
              >
                {BUSINESS_INFO.brandName} • {BUSINESS_INFO.location}
              </Badge>
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                {page.h1 || page.title}
              </h1>
              {page.subtitle && (
                <p className="mt-3 text-base text-slate-200">{page.subtitle}</p>
              )}

              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href={BUSINESS_INFO.phoneHref}
                  onClick={() => cmsService.trackEvent("PHONE_CLICK", `/${slug}`, "service_hero_call")}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white hover:bg-teal-500"
                >
                  <Phone className="h-4 w-4" />
                  Call {BUSINESS_INFO.phoneDisplay}
                </a>
                <a
                  href={BUSINESS_INFO.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => cmsService.trackEvent("WHATSAPP_CLICK", `/${slug}`, "service_hero_whatsapp")}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-500"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp Enquiry
                </a>
              </div>
            </div>

            {page.heroImage && (
              <div className="lg:col-span-5">
                <img
                  src={page.heroImage}
                  alt={page.heroImageAlt || page.title}
                  className="h-64 w-full rounded-2xl object-cover shadow-lg sm:h-72"
                />
              </div>
            )}
          </div>
        </PageContainer>
      </section>

      <PageContainer className="py-12">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            {page.routeInfo &&
              (page.routeInfo.origin || page.routeInfo.distanceNote) && (
                <Card className="p-6">
                  <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                    <MapPin className="h-5 w-5 text-teal-600" />
                    Route &amp; Service Overview
                  </h2>
                  <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                    {page.routeInfo.origin && (
                      <div className="rounded-xl bg-slate-50 p-3">
                        <span className="text-xs font-semibold uppercase text-slate-500">
                          Pickup / Origin
                        </span>
                        <p className="mt-0.5 font-semibold text-slate-900">
                          {page.routeInfo.origin}
                        </p>
                      </div>
                    )}
                    {page.routeInfo.destination && (
                      <div className="rounded-xl bg-slate-50 p-3">
                        <span className="text-xs font-semibold uppercase text-slate-500">
                          Destination
                        </span>
                        <p className="mt-0.5 font-semibold text-slate-900">
                          {page.routeInfo.destination}
                        </p>
                      </div>
                    )}
                    {page.routeInfo.distanceNote && (
                      <div className="rounded-xl bg-slate-50 p-3">
                        <span className="text-xs font-semibold uppercase text-slate-500">
                          Distance
                        </span>
                        <p className="mt-0.5 font-medium text-slate-800">
                          {page.routeInfo.distanceNote}
                        </p>
                      </div>
                    )}
                    {page.routeInfo.travelTimeNote && (
                      <div className="rounded-xl bg-slate-50 p-3">
                        <span className="text-xs font-semibold uppercase text-slate-500">
                          Estimated Travel Time
                        </span>
                        <p className="mt-0.5 font-medium text-slate-800">
                          {page.routeInfo.travelTimeNote}
                        </p>
                      </div>
                    )}
                  </div>
                </Card>
              )}

            {(page.contentSections || []).map((sec, idx) => (
              <Card key={idx} className="p-6">
                {sec.heading && (
                  <h2 className="text-xl font-bold text-slate-900">{sec.heading}</h2>
                )}
                {sec.body && (
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                    {sec.body}
                  </p>
                )}
                {sec.imageUrl && (
                  <img
                    src={sec.imageUrl}
                    alt={sec.imageAlt || sec.heading || page.title}
                    loading="lazy"
                    className="mt-4 h-56 w-full rounded-xl object-cover"
                  />
                )}
              </Card>
            ))}

            {page.highlights?.length > 0 && (
              <Card className="p-6">
                <h2 className="text-lg font-bold text-slate-900">Service Highlights</h2>
                <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {page.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-sm text-slate-700"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            {page.vehicleCategories?.length > 0 && (
              <Card className="p-6">
                <h2 className="text-lg font-bold text-slate-900">
                  Available Vehicle Categories
                </h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {page.vehicleCategories.map((cat) => (
                    <Link
                      key={cat}
                      to="/vehicles"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-teal-300 hover:bg-teal-50"
                    >
                      <Car className="h-3.5 w-3.5 text-teal-600" />
                      {cat}
                    </Link>
                  ))}
                </div>
              </Card>
            )}

            {page.faqs?.length > 0 && (
              <Card className="p-6">
                <h2 className="text-lg font-bold text-slate-900">
                  Frequently Asked Questions
                </h2>
                <div className="mt-4 space-y-4">
                  {page.faqs.map((faq, idx) => (
                    <div key={idx} className="border-b border-slate-100 pb-3 last:border-0">
                      <h3 className="text-sm font-bold text-slate-900">
                        {faq.question}
                      </h3>
                      <p className="mt-1 text-sm text-slate-600">{faq.answer}</p>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            <Card className="p-6">
              <h2 className="text-base font-bold text-slate-900">
                Related Varanasi Services
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {(page.internalLinks?.length
                  ? page.internalLinks
                  : VARANASI_SERVICE_PAGES.filter((s) => s.slug !== slug)
                      .slice(0, 5)
                      .map((s) => ({ label: s.label, to: `/${s.slug}` }))
                ).map((lnk) => (
                  <Link
                    key={lnk.to}
                    to={lnk.to}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-50"
                  >
                    {lnk.label}
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                ))}
              </div>
            </Card>
          </div>

          <div className="lg:col-span-4">
            <Card className="sticky top-24 p-6">
              <h2 className="text-lg font-bold text-slate-900">
                Quick Taxi &amp; Tour Enquiry
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Or call directly at{" "}
                <a
                  href={BUSINESS_INFO.phoneHref}
                  onClick={() => cmsService.trackEvent("PHONE_CLICK", `/${slug}`, "sidebar_call")}
                  className="font-bold text-teal-700 underline"
                >
                  {BUSINESS_INFO.phoneDisplay}
                </a>
              </p>

              <form onSubmit={handleEnquiry} className="mt-4 space-y-3">
                <input
                  type="text"
                  name="website"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  className="hidden"
                  tabIndex={-1}
                  autoComplete="off"
                />
                <Input
                  label="Full Name"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                />
                <Input
                  label="Phone / WhatsApp"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
                <Input
                  label="Pickup Location"
                  value={form.pickupLocation}
                  onChange={(e) => setForm({ ...form, pickupLocation: e.target.value })}
                />
                <Input
                  label="Drop / Destination"
                  value={form.dropLocation}
                  onChange={(e) => setForm({ ...form, dropLocation: e.target.value })}
                />
                <Input
                  label="Travel Date"
                  type="date"
                  value={form.travelDate}
                  onChange={(e) => setForm({ ...form, travelDate: e.target.value })}
                />
                <Input
                  label="Preferred Vehicle"
                  placeholder="Sedan, SUV, Tempo Traveller..."
                  value={form.vehicleType}
                  onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}
                />
                <Input
                  label="Notes"
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                />
                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? "Submitting..." : "Send Enquiry"}
                </Button>
              </form>
            </Card>
          </div>
        </div>
      </PageContainer>
    </>
  );
}
