import { Link } from "react-router-dom";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { BUSINESS_INFO, VARANASI_SERVICE_PAGES } from "../../constants/business";
import cmsService from "../../services/cms.service";
import PageContainer from "./PageContainer";

export default function Footer() {
  return (
    <footer className="hidden border-t border-slate-200 bg-slate-900 text-slate-300 md:block">
      <PageContainer className="py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link to="/" className="flex items-center gap-3 text-white">
              <img
                src={BUSINESS_INFO.logoPath}
                alt={`${BUSINESS_INFO.brandName} logo`}
                className="h-12 w-12 rounded-xl object-cover ring-1 ring-slate-700"
              />
              <span className="font-display text-base font-bold">
                {BUSINESS_INFO.brandName}
              </span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              {BUSINESS_INFO.description}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href={BUSINESS_INFO.phoneHref}
                onClick={() => cmsService.trackEvent("PHONE_CLICK", window.location.pathname, "footer_call")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-500"
              >
                <Phone className="h-3.5 w-3.5" />
                Call Now
              </a>
              <a
                href={BUSINESS_INFO.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => cmsService.trackEvent("WHATSAPP_CLICK", window.location.pathname, "footer_whatsapp")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Varanasi Taxi Services
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              {VARANASI_SERVICE_PAGES.slice(0, 6).map((svc) => (
                <li key={svc.slug}>
                  <Link to={`/${svc.slug}`} className="hover:text-teal-400">
                    {svc.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Explore &amp; Policies
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/destinations" className="hover:text-teal-400">
                  Destinations (Varanasi, Ayodhya, Prayagraj, Bodh Gaya)
                </Link>
              </li>
              <li>
                <Link to="/tours" className="hover:text-teal-400">
                  Tour Packages
                </Link>
              </li>
              <li>
                <Link to="/about-us" className="hover:text-teal-400">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact-us" className="hover:text-teal-400">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="hover:text-teal-400">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms-and-conditions" className="hover:text-teal-400">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link to="/cancellation-refund-policy" className="hover:text-teal-400">
                  Cancellation &amp; Refund Policy
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Contact Varanasi Desk
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-400">
              <li>
                <a
                  href={BUSINESS_INFO.phoneHref}
                  onClick={() => cmsService.trackEvent("PHONE_CLICK", window.location.pathname, "footer_phone_text")}
                  className="flex items-center gap-2 hover:text-teal-400"
                >
                  <Phone className="h-4 w-4 shrink-0 text-teal-400" />
                  {BUSINESS_INFO.phoneDisplay}
                </a>
              </li>
              <li>
                <a
                  href={BUSINESS_INFO.emailHref}
                  className="flex items-center gap-2 break-all hover:text-teal-400"
                >
                  <Mail className="h-4 w-4 shrink-0 text-teal-400" />
                  {BUSINESS_INFO.email}
                </a>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-teal-400" />
                {BUSINESS_INFO.location}
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-800 pt-6 text-xs text-slate-500">
          © {new Date().getFullYear()} {BUSINESS_INFO.brandName}. All rights reserved.
        </div>
      </PageContainer>
    </footer>
  );
}
