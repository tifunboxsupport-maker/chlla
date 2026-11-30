import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowUpDown,
  CircleDot,
  MapPin,
  Search,
  Users,
} from "lucide-react";
import { HERO_SEARCH_TABS, SERVICE_TYPES } from "../../constants/travel";

export default function HeroVehicleSearchForm() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(HERO_SEARCH_TABS[0]);
  const [pickupCity, setPickupCity] = useState("Varanasi");
  const [dropCity, setDropCity] = useState("");
  const [pickupDate, setPickupDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [pickupTime, setPickupTime] = useState("10:00");
  const [returnDate, setReturnDate] = useState("");
  const [serviceType, setServiceType] = useState("ONE_WAY");
  const [passengerCount, setPassengerCount] = useState("2");

  const handleSwapCities = () => {
    setPickupCity(dropCity || "");
    setDropCity(pickupCity || "");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (pickupCity.trim()) params.set("pickupCity", pickupCity.trim());
    if (dropCity.trim()) params.set("dropCity", dropCity.trim());
    if (pickupDate) params.set("pickupDate", pickupDate);
    if (pickupTime) params.set("pickupTime", pickupTime);
    if (returnDate) params.set("returnDate", returnDate);
    if (serviceType) params.set("serviceType", serviceType);
    if (activeTab.categorySlug) params.set("categorySlug", activeTab.categorySlug);
    if (activeTab.operatingMode) params.set("operatingMode", activeTab.operatingMode);
    if (passengerCount) params.set("passengerCount", passengerCount);
    navigate(`/vehicles?${params.toString()}`);
  };

  const showReturnDate = serviceType === "ROUND_TRIP" || serviceType === "MULTI_DAY_RENTAL";

  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xl shadow-slate-200/70 sm:p-6">
      {/* Segmented Category Pill Bar */}
      <div className="mb-4 flex items-center gap-1 overflow-x-auto rounded-full bg-[#F1F4FA] p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:rounded-xl sm:bg-slate-100/80">
        {HERO_SEARCH_TABS.map((tab) => {
          const shortLabel = tab.id === "tempo" ? "Tempo" : tab.label;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`flex-1 shrink-0 rounded-full px-3.5 py-2 text-xs font-bold transition-all sm:rounded-lg sm:text-sm ${activeTab.id === tab.id
                ? "bg-white text-[#0B2559] shadow-xs"
                : "text-slate-600 hover:text-slate-900"
                }`}
            >
              {shortLabel}
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {/* Mobile Unified Pickup & Drop | Desktop Side-by-Side with Centered Swap */}
        <div className="relative divide-y divide-slate-200/80 rounded-2xl border border-slate-200/80 bg-[#F4F6FC] sm:grid sm:grid-cols-11 sm:items-end sm:gap-3 sm:divide-y-0 sm:border-0 sm:bg-transparent">
          <div className="flex items-center gap-3 px-3.5 py-2.5 sm:col-span-5 sm:block sm:p-0">
            <CircleDot className="h-4 w-4 shrink-0 text-[#0B2559] sm:hidden" />
            <div className="min-w-0 flex-1">
              <label className="block text-[11px] font-medium text-slate-500 sm:mb-1 sm:font-bold sm:uppercase sm:tracking-wider">
                <span className="sm:hidden">Pickup</span>
                <span className="hidden sm:inline">Pickup Location</span>
              </label>
              <div className="sm:flex sm:items-center sm:gap-2.5 sm:rounded-xl sm:border sm:border-slate-200 sm:bg-white sm:px-3.5 sm:py-2.5 sm:focus-within:border-[#0B2559]">
                <CircleDot className="hidden h-4 w-4 shrink-0 text-[#0B2559] sm:block" />
                <input
                  type="text"
                  name="pickupCity"
                  placeholder="Varanasi"
                  value={pickupCity}
                  onChange={(e) => setPickupCity(e.target.value)}
                  className="w-full bg-transparent text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSwapCities}
            aria-label="Swap pickup and drop cities"
            className="absolute right-3 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-[#0B2559] shadow-xs transition hover:bg-slate-50 active:scale-95 sm:static sm:col-span-1 sm:mx-auto sm:mb-1 sm:h-9 sm:w-9 sm:translate-y-0 sm:text-[#0B2559]"
          >
            <ArrowUpDown className="h-3.5 w-3.5 sm:rotate-90" />
          </button>

          <div className="flex items-center gap-3 px-3.5 py-2.5 sm:col-span-5 sm:block sm:p-0">
            <MapPin className="h-4 w-4 shrink-0 text-amber-500 sm:hidden" />
            <div className="min-w-0 flex-1">
              <label className="block text-[11px] font-medium text-slate-500 sm:mb-1 sm:font-bold sm:uppercase sm:tracking-wider">
                <span className="sm:hidden">Drop</span>
                <span className="hidden sm:inline">Drop Location</span>
              </label>
              <div className="sm:flex sm:items-center sm:gap-2.5 sm:rounded-xl sm:border sm:border-slate-200 sm:bg-white sm:px-3.5 sm:py-2.5 sm:focus-within:border-[#0B2559]">
                <MapPin className="hidden h-4 w-4 shrink-0 text-amber-500 sm:block" />
                <input
                  type="text"
                  name="dropCity"
                  placeholder="Ayodhya / Prayagraj"
                  value={dropCity}
                  onChange={(e) => setDropCity(e.target.value)}
                  className="w-full bg-transparent text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Trip Type + Guests + Pickup Date + Time + Desktop Inline CTA */}
        <div className="grid grid-cols-12 gap-2.5 lg:items-end lg:gap-3">
          <div className="col-span-7 lg:col-span-3">
            <label className="mb-1 block text-xs font-semibold text-slate-700 sm:text-[11px] sm:font-bold sm:uppercase sm:tracking-wider sm:text-slate-500">
              Trip Type
            </label>
            <select
              name="serviceType"
              value={serviceType}
              onChange={(e) => setServiceType(e.target.value)}
              className="w-full rounded-2xl border border-slate-200/80 bg-[#F4F6FC] px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-[#00349A] focus:bg-white focus:outline-none sm:rounded-xl sm:border-slate-200 sm:bg-white sm:focus:border-[#0D5C53]"
            >
              {SERVICE_TYPES.map((st) => (
                <option key={st.value} value={st.value}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>

          <div className="col-span-5 lg:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700 sm:text-[11px] sm:font-bold sm:uppercase sm:tracking-wider sm:text-slate-500">
              Guests
            </label>
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200/80 bg-[#F4F6FC] px-3 py-2.5 focus-within:border-[#00349A] focus-within:bg-white sm:rounded-xl sm:border-slate-200 sm:bg-white sm:focus-within:border-[#0D5C53]">
              <Users className="h-4 w-4 shrink-0 text-slate-500" />
              <input
                type="number"
                name="passengerCount"
                min="1"
                max="55"
                value={passengerCount}
                onChange={(e) => setPassengerCount(e.target.value)}
                className="w-full bg-transparent text-sm font-medium text-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="col-span-6 lg:col-span-3">
            <label className="mb-1 block text-xs font-semibold text-slate-700 sm:text-[11px] sm:font-bold sm:uppercase sm:tracking-wider sm:text-slate-500">
              Pickup Date
            </label>
            <input
              type="date"
              name="pickupDate"
              value={pickupDate}
              onChange={(e) => setPickupDate(e.target.value)}
              className="w-full rounded-2xl border border-slate-200/80 bg-[#F4F6FC] px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-[#00349A] focus:bg-white focus:outline-none sm:rounded-xl sm:border-slate-200 sm:bg-white sm:focus:border-[#0D5C53]"
            />
          </div>

          <div className="col-span-6 lg:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700 sm:text-[11px] sm:font-bold sm:uppercase sm:tracking-wider sm:text-slate-500">
              Time
            </label>
            <input
              type="time"
              name="pickupTime"
              value={pickupTime}
              onChange={(e) => setPickupTime(e.target.value)}
              className="w-full rounded-2xl border border-slate-200/80 bg-[#F4F6FC] px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-[#00349A] focus:bg-white focus:outline-none sm:rounded-xl sm:border-slate-200 sm:bg-white sm:focus:border-[#0D5C53]"
            />
          </div>

          <div className="col-span-12 pt-1 lg:col-span-2 lg:pt-0">
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#0B2559] to-[#163D8C] py-3.5 text-sm font-bold text-white shadow-md shadow-blue-950/20 transition hover:from-[#081B42] hover:to-[#0B2559] sm:rounded-xl sm:py-2.5 sm:shadow-sm"
            >
              <Search className="h-4 w-4" />
              Search {activeTab.id === "tempo" ? "Tempo" : activeTab.label}
            </button>
          </div>
        </div>

        {showReturnDate && (
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 sm:text-[11px] sm:font-bold sm:uppercase sm:tracking-wider sm:text-slate-500">
              Return Date
            </label>
            <input
              type="date"
              name="returnDate"
              value={returnDate}
              onChange={(e) => setReturnDate(e.target.value)}
              className="w-full rounded-2xl border border-slate-200/80 bg-[#F4F6FC] px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-[#0B2559] focus:bg-white focus:outline-none sm:max-w-xs sm:rounded-xl sm:border-slate-200 sm:bg-white"
            />
          </div>
        )}

        <div className="hidden items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500 sm:flex">
          <span>
            Instant booking confirmation • Transparent per-km fares • 24/7 Varanasi desk
          </span>
          <span className="font-semibold text-[#B45309]">
            No hidden driver charges
          </span>
        </div>
      </form>
    </div>
  );
}
