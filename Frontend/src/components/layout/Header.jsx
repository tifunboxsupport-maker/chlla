import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  User,
  X,
} from "lucide-react";
import { BUSINESS_INFO } from "../../constants/business";
import { useAuth } from "../../context/AuthContext";
import cmsService from "../../services/cms.service";
import Button from "../common/Button";
import PageContainer from "./PageContainer";

const NAV_LINKS = [
  { to: "/taxi-service-in-varanasi", label: "Varanasi Taxi" },
  { to: "/vehicles", label: "Vehicles" },
  { to: "/tours", label: "Tour Packages" },
  { to: "/destinations", label: "Destinations" },
  { to: "/contact-us", label: "Contact" },
];

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-40 hidden border-b border-[#E5D8D5] bg-[#FDFBF9]/95 pt-[env(safe-area-inset-top)] backdrop-blur-md md:block">
      <PageContainer>
        <div className="flex h-14 items-center justify-between gap-3 md:h-16">
          <div className="flex items-center gap-1.5 rounded-full bg-[#FDF1F1] px-3 py-1.5 text-xs font-semibold text-[#6B1D2F] md:hidden">
            <MapPin className="h-3.5 w-3.5 text-[#6B1D2F]" />
            <span>Varanasi, UP</span>
          </div>

          <Link to="/" className="hidden items-center md:flex">
            <div className="border-l-4 border-[#6B1D2F] pl-3 leading-tight">
              <span className="block font-display text-lg font-bold tracking-tight text-slate-900">
                {BUSINESS_INFO.shortName}
              </span>
              <span className="block text-[10px] font-bold uppercase tracking-widest text-[#6B1D2F]">
                Tour &amp; Travels • Varanasi
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? "font-semibold text-[#6B1D2F]"
                      : "text-slate-700 hover:bg-[#F8F4F1] hover:text-[#6B1D2F]"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            <a
              href={BUSINESS_INFO.phoneHref}
              onClick={() => cmsService.trackEvent("PHONE_CLICK", window.location.pathname, "header_call")}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E5D8D5] bg-white px-3.5 py-1.5 text-xs font-bold text-slate-800 hover:bg-[#F8F4F1]"
            >
              <Phone className="h-3.5 w-3.5 text-[#6B1D2F]" />
              {BUSINESS_INFO.phoneDisplay}
            </a>
            <a
              href={BUSINESS_INFO.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => cmsService.trackEvent("WHATSAPP_CLICK", window.location.pathname, "header_whatsapp")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D4A3E] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#09382F]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp
            </a>

            {isAuthenticated ? (
              <>
                <Link to="/account">
                  <Button variant="ghost" size="sm">
                    <LayoutDashboard className="h-4 w-4" />
                    {user?.fullName?.split(" ")[0] || "Account"}
                  </Button>
                </Link>
                <Button variant="ghost" size="sm" onClick={handleLogout}>
                  <LogOut className="h-4 w-4" />
                  Logout
                </Button>
              </>
            ) : (
              <Link to="/login">
                <Button variant="outline" size="sm">
                  Sign In
                </Button>
              </Link>
            )}
          </div>

          <div className="flex items-center gap-1.5 md:hidden">
            <a
              href={BUSINESS_INFO.phoneHref}
              onClick={() => cmsService.trackEvent("PHONE_CLICK", window.location.pathname, "mobile_top_call")}
              className="inline-flex items-center gap-1 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs"
            >
              <Phone className="h-3.5 w-3.5" />
              Call
            </a>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="rounded-xl p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-200 py-4 md:hidden">
            <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2.5 text-sm font-medium ${
                      isActive ? "bg-teal-50 text-teal-700" : "text-slate-700"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <a
                href={BUSINESS_INFO.phoneHref}
                onClick={() => cmsService.trackEvent("PHONE_CLICK", window.location.pathname, "mobile_call")}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-3 py-2 text-xs font-bold text-white"
              >
                <Phone className="h-3.5 w-3.5" />
                Call Now
              </a>
              <a
                href={BUSINESS_INFO.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => cmsService.trackEvent("WHATSAPP_CLICK", window.location.pathname, "mobile_whatsapp")}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
            </div>

            <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4">
              {isAuthenticated ? (
                <>
                  <Link to="/account" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" className="w-full justify-start">
                      <User className="h-4 w-4" />
                      My Account ({user?.fullName})
                    </Button>
                  </Link>
                  <Button
                    variant="ghost"
                    className="w-full justify-start text-rose-600"
                    onClick={handleLogout}
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </Button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" className="w-full">
                      Sign In
                    </Button>
                  </Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)}>
                    <Button variant="primary" className="w-full">
                      Create Account
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </PageContainer>
    </header>
  );
}
