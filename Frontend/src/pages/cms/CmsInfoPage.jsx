import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MessageCircle, Phone } from "lucide-react";
import Card from "../../components/common/Card";
import Seo from "../../components/common/Seo";
import { ErrorState, LoadingState } from "../../components/common/StateViews";
import PageContainer from "../../components/layout/PageContainer";
import { BUSINESS_INFO } from "../../constants/business";
import cmsService from "../../services/cms.service";
import { extractApiError } from "../../utils/formatters";

export default function CmsInfoPage({ slug }) {
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    cmsService
      .getPageBySlug(slug)
      .then((res) => setPage(res))
      .catch((err) => setError(extractApiError(err, "Page not found")))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <PageContainer className="py-12">
        <LoadingState label="Loading page..." />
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

  return (
    <>
      <Seo
        fullTitle={page.seo?.title || `${page.title} | ${BUSINESS_INFO.brandName}`}
        description={page.seo?.description || page.subtitle}
        canonicalPath={`/${page.slug}`}
        canonicalUrl={page.seo?.canonicalUrl || undefined}
      />
      <PageContainer className="py-10">
        <div className="mx-auto max-w-4xl space-y-6">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900">
              {page.h1 || page.title}
            </h1>
            {page.subtitle && (
              <p className="mt-2 text-base text-slate-600">{page.subtitle}</p>
            )}
          </div>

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
            </Card>
          ))}

          <Card className="flex flex-wrap items-center justify-between gap-4 bg-slate-50 p-6">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Need Assistance in Varanasi?
              </h2>
              <p className="text-sm text-slate-600">
                Call {BUSINESS_INFO.phoneDisplay} or email {BUSINESS_INFO.email}.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={BUSINESS_INFO.phoneHref}
                onClick={() => cmsService.trackEvent("PHONE_CLICK", `/${slug}`, "info_call")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white"
              >
                <Phone className="h-3.5 w-3.5" />
                Call Now
              </a>
              <a
                href={BUSINESS_INFO.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => cmsService.trackEvent("WHATSAPP_CLICK", `/${slug}`, "info_whatsapp")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
              <Link
                to="/contact-us"
                className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800"
              >
                Contact Form
              </Link>
            </div>
          </Card>
        </div>
      </PageContainer>
    </>
  );
}
