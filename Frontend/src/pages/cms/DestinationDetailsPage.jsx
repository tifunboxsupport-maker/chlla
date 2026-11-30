import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Compass, MapPin, MessageCircle, Phone } from "lucide-react";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Seo from "../../components/common/Seo";
import { ErrorState, LoadingState } from "../../components/common/StateViews";
import PageContainer from "../../components/layout/PageContainer";
import { BUSINESS_INFO } from "../../constants/business";
import cmsService from "../../services/cms.service";
import { extractApiError, formatCurrency } from "../../utils/formatters";

export default function DestinationDetailsPage() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    cmsService
      .getDestinationBySlug(slug)
      .then((res) => setData(res))
      .catch((err) => setError(extractApiError(err, "Destination not found")))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <PageContainer className="py-12">
        <LoadingState label="Loading destination..." />
      </PageContainer>
    );
  }

  if (error || !data?.destination) {
    return (
      <PageContainer className="py-12">
        <ErrorState message={error || "Destination not found"} />
      </PageContainer>
    );
  }

  const { destination, relatedTours = [] } = data;

  return (
    <>
      <Seo
        fullTitle={
          destination.seo?.title ||
          `${destination.name} Travel Guide | ${BUSINESS_INFO.brandName}`
        }
        description={
          destination.seo?.description ||
          destination.shortDescription ||
          destination.description
        }
        canonicalPath={`/destinations/${destination.slug}`}
        ogImage={destination.mainImage || undefined}
      />

      <PageContainer className="py-10">
        <Link
          to="/destinations"
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:text-teal-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Destinations
        </Link>

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            {destination.mainImage && (
              <img
                src={destination.mainImage}
                alt={`${destination.name} sightseeing and tour destination`}
                className="h-72 w-full rounded-2xl object-cover sm:h-88"
              />
            )}

            <Card className="p-6">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-700">
                <MapPin className="h-4 w-4" />
                {destination.state
                  ? `${destination.state}, ${destination.country}`
                  : destination.country}
              </div>
              <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
                {destination.name} Travel &amp; Transport Guide
              </h1>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {destination.description || destination.shortDescription}
              </p>

              {(destination.bestTimeToVisit || destination.recommendedDuration) && (
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {destination.bestTimeToVisit && (
                    <div className="rounded-xl bg-slate-50 p-3 text-sm">
                      <span className="text-xs font-semibold uppercase text-slate-500">
                        Best Time to Visit
                      </span>
                      <p className="mt-0.5 font-semibold text-slate-900">
                        {destination.bestTimeToVisit}
                      </p>
                    </div>
                  )}
                  {destination.recommendedDuration && (
                    <div className="rounded-xl bg-slate-50 p-3 text-sm">
                      <span className="text-xs font-semibold uppercase text-slate-500">
                        Recommended Duration
                      </span>
                      <p className="mt-0.5 font-semibold text-slate-900">
                        {destination.recommendedDuration}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </Card>

            {destination.popularAttractions?.length > 0 && (
              <Card className="p-6">
                <h2 className="text-lg font-bold text-slate-900">
                  Key Attractions in {destination.name}
                </h2>
                <ul className="mt-3 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
                  {destination.popularAttractions.map((attr) => (
                    <li key={attr} className="rounded-xl bg-slate-50 px-3 py-2 font-medium">
                      {attr}
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            {destination.localTravelInfo && (
              <Card className="p-6">
                <h2 className="text-lg font-bold text-slate-900">
                  Local Transport &amp; Taxi Information
                </h2>
                <p className="mt-2 text-sm text-slate-700">{destination.localTravelInfo}</p>
              </Card>
            )}

            {relatedTours.length > 0 && (
              <Card className="p-6">
                <h2 className="text-lg font-bold text-slate-900">
                  Related Tour Packages
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {relatedTours.map((t) => (
                    <Link key={t._id} to={`/tours/${t._id}`}>
                      <div className="rounded-xl border border-slate-200 p-4 hover:border-teal-300">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-700">
                          <Compass className="h-3.5 w-3.5" />
                          {t.durationDays}D / {t.durationNights}N
                        </div>
                        <p className="mt-1 font-bold text-slate-900">{t.title}</p>
                        {t.basePricePerPerson > 0 && (
                          <p className="mt-1 text-xs font-semibold text-slate-600">
                            From {formatCurrency(t.basePricePerPerson)}
                          </p>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              </Card>
            )}
          </div>

          <div className="lg:col-span-4">
            <Card className="sticky top-24 space-y-4 p-6">
              <h2 className="text-lg font-bold text-slate-900">
                Book {destination.name} Taxi or Tour
              </h2>
              <p className="text-sm text-slate-600">
                Contact {BUSINESS_INFO.brandName} in Varanasi for vehicle availability and custom itineraries.
              </p>
              <a
                href={BUSINESS_INFO.phoneHref}
                onClick={() => cmsService.trackEvent("PHONE_CLICK", `/destinations/${slug}`, "dest_call")}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white hover:bg-teal-500"
              >
                <Phone className="h-4 w-4" />
                Call {BUSINESS_INFO.phoneDisplay}
              </a>
              <a
                href={BUSINESS_INFO.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => cmsService.trackEvent("WHATSAPP_CLICK", `/destinations/${slug}`, "dest_whatsapp")}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-500"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp Enquiry
              </a>
              <Link to="/contact-us" className="block">
                <Button variant="outline" className="w-full">
                  Send Website Enquiry
                </Button>
              </Link>
            </Card>
          </div>
        </div>
      </PageContainer>
    </>
  );
}
