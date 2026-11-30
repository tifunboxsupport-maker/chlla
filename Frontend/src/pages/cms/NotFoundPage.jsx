import { Link } from "react-router-dom";
import { Home, Phone } from "lucide-react";
import Button from "../../components/common/Button";
import Seo from "../../components/common/Seo";
import PageContainer from "../../components/layout/PageContainer";
import { BUSINESS_INFO } from "../../constants/business";

export default function NotFoundPage() {
  return (
    <>
      <Seo
        title="Page Not Found"
        description="The page you requested could not be found."
        canonicalPath="/404"
        noIndex
      />
      <PageContainer className="py-20 text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-teal-700">
          404 Error
        </p>
        <h1 className="mt-2 text-3xl font-extrabold text-slate-900 sm:text-4xl">
          Page Not Found
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-slate-600">
          The page you are looking for may have moved or is unavailable. Explore
          our Varanasi taxi services or return to the homepage.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/">
            <Button>
              <Home className="h-4 w-4" />
              Go to Homepage
            </Button>
          </Link>
          <a href={BUSINESS_INFO.phoneHref}>
            <Button variant="outline">
              <Phone className="h-4 w-4" />
              Call {BUSINESS_INFO.phoneDisplay}
            </Button>
          </a>
        </div>
      </PageContainer>
    </>
  );
}
