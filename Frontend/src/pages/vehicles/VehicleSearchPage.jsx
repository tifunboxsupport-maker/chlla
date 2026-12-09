import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal } from "lucide-react";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Input from "../../components/common/Input";
import Select from "../../components/common/Select";
import Seo from "../../components/common/Seo";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../components/common/StateViews";
import PageContainer from "../../components/layout/PageContainer";
import VehicleCard from "../../components/vehicles/VehicleCard";
import {
  FUEL_TYPES,
  OPERATING_MODES,
  SERVICE_TYPES,
  TRANSMISSION_TYPES,
} from "../../constants/travel";
import { vehicleService } from "../../services/vehicle.service";
import { useDebouncedValue, useThrottledCallback } from "../../hooks/useDebounce";
import { buildIsoDateTime, extractApiError } from "../../utils/formatters";

export default function VehicleSearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [quickSearch, setQuickSearch] = useState("");

  const [filters, setFilters] = useState({
    pickupCity: searchParams.get("pickupCity") || "",
    dropCity: searchParams.get("dropCity") || "",
    pickupDate: searchParams.get("pickupDate") || "",
    pickupTime: searchParams.get("pickupTime") || "10:00",
    returnDate: searchParams.get("returnDate") || "",
    returnTime: searchParams.get("returnTime") || "18:00",
    categorySlug: searchParams.get("categorySlug") || "",
    serviceType: searchParams.get("serviceType") || "",
    operatingMode: searchParams.get("operatingMode") || "",
    passengerCount: searchParams.get("passengerCount") || "",
    fuelType: searchParams.get("fuelType") || "",
    transmissionType: searchParams.get("transmissionType") || "",
    minPrice: searchParams.get("minPrice") || "",
    maxPrice: searchParams.get("maxPrice") || "",
    estimatedDistanceKm: searchParams.get("estimatedDistanceKm") || "",
    sortBy: searchParams.get("sortBy") || "capacity_asc",
    page: Number(searchParams.get("page") || 1),
  });

  useEffect(() => {
    vehicleService.getCategories().then(setCategories).catch(() => {});
  }, []);

  const runSearch = useCallback(async (activeFilters) => {
    setLoading(true);
    setError("");
    try {
      const startAt = buildIsoDateTime(
        activeFilters.pickupDate,
        activeFilters.pickupTime
      );
      const endAt = buildIsoDateTime(
        activeFilters.returnDate || activeFilters.pickupDate,
        activeFilters.returnTime
      );

      const data = await vehicleService.searchVehicles({
        pickupCity: activeFilters.pickupCity,
        dropCity: activeFilters.dropCity,
        startAt,
        endAt: startAt && endAt && new Date(endAt) > new Date(startAt) ? endAt : undefined,
        categorySlug: activeFilters.categorySlug,
        serviceType: activeFilters.serviceType,
        operatingMode: activeFilters.operatingMode,
        passengerCount: activeFilters.passengerCount,
        fuelType: activeFilters.fuelType,
        transmissionType: activeFilters.transmissionType,
        minPrice: activeFilters.minPrice,
        maxPrice: activeFilters.maxPrice,
        estimatedDistanceKm: activeFilters.estimatedDistanceKm,
        sortBy: activeFilters.sortBy,
        page: activeFilters.page,
        limit: 12,
      });

      setVehicles(data.vehicles || []);
      setPagination(data.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch (err) {
      setError(extractApiError(err, "Failed to search vehicles"));
    } finally {
      setLoading(false);
    }
  }, []);

  const debouncedFilters = useDebouncedValue(filters, 400);

  useEffect(() => {
    runSearch(debouncedFilters);
  }, [debouncedFilters, runSearch]);

  const applyFilters = useThrottledCallback((e) => {
    e?.preventDefault();
    const next = { ...filters, page: 1 };
    setFilters(next);
    const params = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => {
      if (v !== "" && v !== undefined && v !== null) params.set(k, String(v));
    });
    setSearchParams(params);
  }, 600);

  const resetFilters = () => {
    const cleared = {
      pickupCity: "",
      dropCity: "",
      pickupDate: "",
      pickupTime: "10:00",
      returnDate: "",
      returnTime: "18:00",
      categorySlug: "",
      serviceType: "",
      operatingMode: "",
      passengerCount: "",
      fuelType: "",
      transmissionType: "",
      minPrice: "",
      maxPrice: "",
      estimatedDistanceKm: "",
      sortBy: "capacity_asc",
      page: 1,
    };
    setFilters(cleared);
    setQuickSearch("");
    setSearchParams({});
  };

  const displayedVehicles = useMemo(() => {
    const q = quickSearch.trim().toLowerCase();
    if (!q) return vehicles;
    return vehicles.filter((v) =>
      [v.vehicleName, v.brand, v.model, v.fuelType, v.city, v.category?.name]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [vehicles, quickSearch]);

  return (
    <>
      <Seo
        title="Search Vehicles"
        description="Filter verified cars, SUVs, tempo travellers, buses, and self-drive rentals by city, dates, fuel, transmission, and fare."
        canonicalPath="/vehicles"
      />

      <PageContainer className="pb-24 pt-4 sm:py-8">
        {/* Header Row */}
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-black tracking-tight text-slate-900 sm:text-3xl">
              Search Verified Vehicles
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              {displayedVehicles.length} verified vehicle{displayedVehicles.length === 1 ? "" : "s"} shown
              {filters.pickupCity ? ` • ${filters.pickupCity}` : ""}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="shrink-0 rounded-xl lg:hidden"
            onClick={() => setShowMobileFilters((p) => !p)}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters
          </Button>
        </div>

        {/* Instant Model / Fuel / City Search Bar + Sort */}
        <div className="mb-3.5 grid gap-2.5 sm:grid-cols-12">
          <div className="relative sm:col-span-8">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              placeholder="Search model, fuel, or city (e.g. Dzire, CNG)..."
              className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0D5C53]"
            />
          </div>
          <div className="sm:col-span-4">
            <select
              aria-label="Sort vehicles"
              value={filters.sortBy}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, sortBy: e.target.value, page: 1 }))
              }
              className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-[#0D5C53] sm:text-sm"
            >
              <option value="capacity_asc">Sort: Seats (Low to High)</option>
              <option value="capacity_desc">Sort: Seats (High to Low)</option>
              <option value="price_asc">Sort: Price (Low to High)</option>
              <option value="price_desc">Sort: Price (High to Low)</option>
            </select>
          </div>
        </div>

        {/* Quick Category Chips */}
        <div className="mb-5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {[
            { slug: "", name: "All Vehicles" },
            ...(categories.length > 0
              ? categories.slice(0, 8)
              : [
                  { slug: "hatchback", name: "Hatchback" },
                  { slug: "sedan", name: "Sedan" },
                  { slug: "suv", name: "SUV" },
                  { slug: "muv", name: "MUV" },
                  { slug: "tempo-traveller", name: "Tempo Traveller" },
                  { slug: "luxury-bus", name: "Luxury Bus" },
                ]),
          ].map((cat) => {
            const active = filters.categorySlug === (cat.slug || "");
            return (
              <button
                key={cat.slug || "all"}
                type="button"
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    categorySlug: cat.slug || "",
                    page: 1,
                  }))
                }
                className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                  active
                    ? "bg-[#0D5C53] text-white shadow-xs"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <aside
            className={`min-w-0 lg:col-span-3 ${
              showMobileFilters ? "block" : "hidden lg:block"
            }`}
          >
            <Card className="p-5">
              <form onSubmit={applyFilters} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900">Filters</h2>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-xs font-semibold text-teal-700 hover:underline"
                  >
                    Reset
                  </button>
                </div>

                <Input
                  label="Pickup City"
                  placeholder="e.g. Jaipur"
                  value={filters.pickupCity}
                  onChange={(e) =>
                    setFilters({ ...filters, pickupCity: e.target.value })
                  }
                />

                <Select
                  label="Category"
                  value={filters.categorySlug}
                  onChange={(e) =>
                    setFilters({ ...filters, categorySlug: e.target.value })
                  }
                >
                  <option value="">All Categories</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </Select>

                <Select
                  label="Trip / Service Type"
                  value={filters.serviceType}
                  onChange={(e) =>
                    setFilters({ ...filters, serviceType: e.target.value })
                  }
                >
                  <option value="">Any Service</option>
                  {SERVICE_TYPES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </Select>

                <Select
                  label="Operating Mode"
                  value={filters.operatingMode}
                  onChange={(e) =>
                    setFilters({ ...filters, operatingMode: e.target.value })
                  }
                >
                  <option value="">Any Mode</option>
                  {OPERATING_MODES.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </Select>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Input
                    label="Pickup Date"
                    type="date"
                    value={filters.pickupDate}
                    onChange={(e) =>
                      setFilters({ ...filters, pickupDate: e.target.value })
                    }
                  />
                  <Input
                    label="Return Date"
                    type="date"
                    value={filters.returnDate}
                    onChange={(e) =>
                      setFilters({ ...filters, returnDate: e.target.value })
                    }
                  />
                </div>

                <Input
                  label="Est. Distance (km)"
                  type="number"
                  min="0"
                  placeholder="For fare estimate"
                  value={filters.estimatedDistanceKm}
                  onChange={(e) =>
                    setFilters({
                      ...filters,
                      estimatedDistanceKm: e.target.value,
                    })
                  }
                />

                <Input
                  label="Min Passengers"
                  type="number"
                  min="1"
                  value={filters.passengerCount}
                  onChange={(e) =>
                    setFilters({ ...filters, passengerCount: e.target.value })
                  }
                />

                <Select
                  label="Fuel Type"
                  value={filters.fuelType}
                  onChange={(e) =>
                    setFilters({ ...filters, fuelType: e.target.value })
                  }
                >
                  <option value="">Any Fuel</option>
                  {FUEL_TYPES.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </Select>

                <Select
                  label="Transmission"
                  value={filters.transmissionType}
                  onChange={(e) =>
                    setFilters({ ...filters, transmissionType: e.target.value })
                  }
                >
                  <option value="">Any Transmission</option>
                  {TRANSMISSION_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </Select>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Input
                    label="Min Price"
                    type="number"
                    min="0"
                    value={filters.minPrice}
                    onChange={(e) =>
                      setFilters({ ...filters, minPrice: e.target.value })
                    }
                  />
                  <Input
                    label="Max Price"
                    type="number"
                    min="0"
                    value={filters.maxPrice}
                    onChange={(e) =>
                      setFilters({ ...filters, maxPrice: e.target.value })
                    }
                  />
                </div>

                <Button type="submit" className="w-full">
                  Apply Filters
                </Button>
              </form>
            </Card>
          </aside>

          <div className="min-w-0 lg:col-span-9">
            {loading ? (
              <LoadingState message="Searching available vehicles..." />
            ) : error ? (
              <ErrorState
                message={error}
                onRetry={() => runSearch(filters)}
              />
            ) : displayedVehicles.length === 0 ? (
              <EmptyState
                title="No vehicles match your search"
                description="Try clearing some filters or selecting a different pickup city or date range."
                actionLabel="Reset All Filters"
                onAction={resetFilters}
              />
            ) : (
              <>
                <div className="grid gap-4 md:grid-cols-2">
                  {displayedVehicles.map((v) => (
                    <VehicleCard
                      key={v.id || v._id}
                      vehicle={v}
                      searchQueryString={searchParams.toString()}
                    />
                  ))}
                </div>

                {pagination.totalPages > 1 && (
                  <div className="mt-8 flex items-center justify-center gap-3">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={filters.page <= 1}
                      onClick={() =>
                        setFilters((p) => ({ ...p, page: p.page - 1 }))
                      }
                    >
                      Previous
                    </Button>
                    <span className="text-sm text-slate-600">
                      Page {pagination.page} of {pagination.totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={filters.page >= pagination.totalPages}
                      onClick={() =>
                        setFilters((p) => ({ ...p, page: p.page + 1 }))
                      }
                    >
                      Next
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </PageContainer>
    </>
  );
}
