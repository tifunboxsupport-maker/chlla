import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, MapPin } from "lucide-react";
import Card from "../../components/common/Card";
import Seo from "../../components/common/Seo";
import { EmptyState, LoadingState } from "../../components/common/StateViews";
import PageContainer from "../../components/layout/PageContainer";
import { BUSINESS_INFO } from "../../constants/business";
import cmsService from "../../services/cms.service";

export default function DestinationsPage() {
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    cmsService
      .listDestinations()
      .then((res) => setDestinations(res || []))
      .catch(() => setDestinations([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <Seo
        title="Destinations — Varanasi, Ayodhya, Prayagraj & Bodh Gaya"
        description={`Explore pilgrimage and sightseeing destinations served by ${BUSINESS_INFO.brandName} from Varanasi, Uttar Pradesh.`}
        canonicalPath="/destinations"
      />
      <PageContainer className="py-10">
        <h1 className="text-3xl font-extrabold text-slate-900">
          Destinations &amp; Pilgrimage Circuits
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Plan local Varanasi sightseeing and outstation road trips to Ayodhya,
          Prayagraj, and Bodh Gaya with dedicated cab and tour services.
        </p>

        {loading ? (
          <div className="mt-8">
            <LoadingState label="Loading destinations..." />
          </div>
        ) : destinations.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              title="No destinations listed yet"
              description="Contact +91 79912 73003 for route information."
            />
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {destinations.map((dest) => (
              <Link key={dest._id} to={`/destinations/${dest.slug}`}>
                <Card className="h-full overflow-hidden transition hover:-translate-y-0.5 hover:border-teal-300">
                  {dest.mainImage && (
                    <img
                      src={dest.mainImage}
                      alt={`${dest.name} travel destination`}
                      loading="lazy"
                      className="h-44 w-full object-cover"
                    />
                  )}
                  <div className="p-5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-700">
                      <MapPin className="h-3.5 w-3.5" />
                      {dest.state ? `${dest.state}, ${dest.country}` : dest.country}
                    </div>
                    <h2 className="mt-1 text-lg font-bold text-slate-900">
                      {dest.name}
                    </h2>
                    <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-slate-600">
                      {dest.shortDescription || dest.description}
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-teal-700">
                      View Guide <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </PageContainer>
    </>
  );
}
