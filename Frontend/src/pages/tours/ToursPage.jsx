import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Clock, MapPin, Search, SlidersHorizontal, X } from "lucide-react";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import Select from "../../components/common/Select";
import Seo from "../../components/common/Seo";
import { EmptyState, LoadingState } from "../../components/common/StateViews";
import PageContainer from "../../components/layout/PageContainer";
import { TOUR_PACKAGE_FIXTURES } from "../../data/fixtures";
import tourService from "../../services/tour.service";
import { formatCurrency } from "../../utils/formatters";

const QUICK_DESTINATIONS = [
  "All",
  "Varanasi",
  "Ayodhya",
  "Prayagraj",
  "Bodh Gaya",
  "Chitrakoot",
  "Lumbini",
];

export default function ToursPage() {
  const [liveTours, setLiveTours] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usingFixtures, setUsingFixtures] = useState(false);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [maxDays, setMaxDays] = useState("");
  const [maxBudget, setMaxBudget] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    let active = true;
    tourService
      .listPublicTours({ limit: 30 })
      .then((res) => {
        if (!active) return;
        const items = res.tours || res.items || [];
        if (items.length > 0) {
          setLiveTours(
            items.map((t) => ({
              id: t.slug || t._id,
              _id: t._id,
              slug: t.slug,
              title: t.name,
              destination: `${t.startingLocation} → ${t.endingLocation}`,
              category: t.classification || "DOMESTIC",
              durationDays: t.durationDays,
              durationNights: t.durationNights,
              startingPrice:
                Number(t.startingPrice) ||
                Number(t.basePrice) ||
                Number(t.pricing?.basePrice) ||
                Number(t.pricePerPerson) ||
                0,
              overview: t.shortDescription || t.description || "",
              image:
                t.images?.[0]?.url ||
                "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=900&q=80",
              isLive: true,
            }))
          );
          setUsingFixtures(false);
        } else {
          setLiveTours(TOUR_PACKAGE_FIXTURES);
          setUsingFixtures(true);
        }
      })
      .catch(() => {
        if (!active) return;
        setLiveTours(TOUR_PACKAGE_FIXTURES);
        setUsingFixtures(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    return liveTours.filter((t) => {
      if (
        search &&
        !`${t.title} ${t.destination}`.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      if (category && t.category !== category) return false;
      if (maxDays && t.durationDays > Number(maxDays)) return false;
      if (maxBudget && t.startingPrice > Number(maxBudget)) return false;
      return true;
    });
  }, [liveTours, search, category, maxDays, maxBudget]);

  const activeFilterCount = [category, maxDays, maxBudget].filter(Boolean).length;

  return (
    <>
      <Seo
        title="Tour Packages"
        description="Explore Varanasi, Ayodhya, Prayagraj, Bodh Gaya, and regional tour packages with hotel accommodation and private transport."
        canonicalPath="/tours"
      />

      <div className="min-h-screen bg-[#FDFBF9]">
      <PageContainer className="py-5 pb-24 sm:py-8">
        {/* Header */}
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Tour Packages
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Private cab &amp; hotel packages across Kashi, Ayodhya &amp; beyond
            </p>
          </div>
          <span className="shrink-0 rounded-full border border-[#E5D8D5] bg-white px-3 py-1 text-xs font-bold text-[#6B1D2F] shadow-2xs">
            {loading ? "..." : `${filtered.length} ${usingFixtures ? "Preview" : "Live"}`}
          </span>
        </div>

        {/* Compact App Search Bar + Filter Toggle */}
        <div className="mb-3 flex items-center gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-full border border-[#E5D8D5] bg-white px-4 py-2.5 shadow-2xs focus-within:border-[#6B1D2F]">
            <Search className="h-4 w-4 shrink-0 text-[#6B1D2F]" />
            <input
              type="text"
              placeholder="Search Varanasi, Ayodhya, Bodh Gaya..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-transparent text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className={`relative flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2.5 text-xs font-bold shadow-2xs transition ${
              filtersOpen || activeFilterCount > 0
                ? "border-[#6B1D2F] bg-[#FDF1F1] text-[#6B1D2F]"
                : "border-[#E5D8D5] bg-white text-[#6B1D2F] hover:bg-[#F8F4F1]"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span className="hidden sm:inline">Filters</span>
            {activeFilterCount > 0 && (
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#6B1D2F] text-[10px] text-white">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Quick Destination Chips */}
        <div className="mb-5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {QUICK_DESTINATIONS.map((dest) => {
            const isSelected =
              dest === "All"
                ? search === ""
                : search.toLowerCase() === dest.toLowerCase();
            return (
              <button
                key={dest}
                type="button"
                onClick={() => setSearch(dest === "All" ? "" : dest)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  isSelected
                    ? "bg-[#6B1D2F] text-white shadow-xs"
                    : "border border-[#E5D8D5] bg-white text-slate-700 hover:bg-[#F8F4F1]"
                }`}
              >
                {dest}
              </button>
            );
          })}
        </div>

        {/* Expandable Filters Drawer */}
        {filtersOpen && (
          <div className="mb-5 rounded-2xl border border-[#E5D8D5] bg-white p-4 shadow-2xs">
            <div className="grid gap-3 sm:grid-cols-3">
              <Select
                label="Category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="">All Categories</option>
                <option value="DOMESTIC">Domestic</option>
                <option value="INTERNATIONAL">International</option>
              </Select>
              <Input
                label="Max Duration (Days)"
                type="number"
                min="1"
                placeholder="e.g., 4"
                value={maxDays}
                onChange={(e) => setMaxDays(e.target.value)}
              />
              <Input
                label="Max Budget (₹)"
                type="number"
                placeholder="e.g., 12000"
                value={maxBudget}
                onChange={(e) => setMaxBudget(e.target.value)}
              />
            </div>
            {activeFilterCount > 0 && (
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setCategory("");
                    setMaxDays("");
                    setMaxBudget("");
                  }}
                  className="text-xs font-semibold text-[#6B1D2F] hover:underline"
                >
                  Clear filters
                </button>
              </div>
            )}
          </div>
        )}

        {loading ? (
          <LoadingState label="Loading tour packages..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No tour packages found"
            actionLabel="Reset Filters"
            onAction={() => {
              setSearch("");
              setCategory("");
              setMaxDays("");
              setMaxBudget("");
            }}
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((t) => (
              <div
                key={t.id}
                className="group flex flex-col overflow-hidden rounded-3xl border border-[#E5D8D5] bg-white shadow-2xs transition hover:shadow-md"
              >
                <div className="relative h-48 w-full overflow-hidden bg-[#F8F4F1]">
                  <img
                    src={t.image}
                    alt={t.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/75 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
                      <Clock className="h-3 w-3" />
                      {t.durationDays}D / {t.durationNights}N
                    </span>
                    <span className="rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#6B1D2F] shadow-xs">
                      {t.category}
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-4 sm:p-5">
                  <p className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B1D2F]">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{t.destination}</span>
                  </p>
                  <h2 className="font-display mt-1 text-base font-bold leading-snug text-slate-900 sm:text-lg">
                    {t.title}
                  </h2>
                  <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-slate-600">
                    {t.overview}
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-[#E5D8D5]/70 pt-3">
                    <div>
                      <p className="text-[11px] font-medium text-slate-500">
                        Starting from
                      </p>
                      <p className="font-display text-lg font-bold text-slate-900">
                        {t.startingPrice > 0
                          ? formatCurrency(t.startingPrice)
                          : "Request Quote"}
                      </p>
                    </div>
                    <Link to={`/tours/${t.slug || t.id}`}>
                      <Button
                        size="sm"
                        className="rounded-full border-0 bg-[#6B1D2F] px-5 py-2 text-xs font-bold text-white hover:bg-[#561625]"
                      >
                        View &amp; Book
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </PageContainer>
      </div>
    </>
  );
}
