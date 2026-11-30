import { useMemo, useState } from "react";
import { MapPin, Star } from "lucide-react";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Input from "../../components/common/Input";
import Modal from "../../components/common/Modal";
import Select from "../../components/common/Select";
import Seo from "../../components/common/Seo";
import { EmptyState } from "../../components/common/StateViews";
import PageContainer from "../../components/layout/PageContainer";
import { HOTEL_FIXTURES } from "../../data/fixtures";
import { formatCurrency } from "../../utils/formatters";

export default function HotelsPage() {
  const [city, setCity] = useState("");
  const [minStars, setMinStars] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [amenity, setAmenity] = useState("");
  const [selectedHotel, setSelectedHotel] = useState(null);

  const filtered = useMemo(() => {
    return HOTEL_FIXTURES.filter((h) => {
      if (city && !h.city.toLowerCase().includes(city.toLowerCase())) return false;
      if (minStars && h.starCategory < Number(minStars)) return false;
      if (maxPrice && h.pricePerNight > Number(maxPrice)) return false;
      if (amenity && !h.amenities.includes(amenity)) return false;
      return true;
    });
  }, [city, minStars, maxPrice, amenity]);

  return (
    <>
      <Seo
        title="Hotels & Stays"
        description="Discover hotels and resorts by destination, star category, price, and amenities."
        canonicalPath="/hotels"
      />

      <PageContainer className="py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              Partner Hotels &amp; Stays
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Hotels are included exclusively as part of curated Tour Packages and are not independently bookable.
            </p>
          </div>
          <Badge tone="teal">Included in Tour Packages Only</Badge>
        </div>

        <Card className="mb-6 p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Input
              label="Destination City"
              placeholder="Jaipur, Manali, Goa..."
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
            <Input label="Check-in" type="date" />
            <Input label="Check-out" type="date" />
            <Select
              label="Star Category"
              value={minStars}
              onChange={(e) => setMinStars(e.target.value)}
            >
              <option value="">Any Stars</option>
              <option value="3">3+ Stars</option>
              <option value="4">4+ Stars</option>
              <option value="5">5 Stars</option>
            </Select>
            <div className="grid grid-cols-2 gap-2">
              <Input
                label="Max Price"
                type="number"
                placeholder="₹"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
              />
              <Select
                label="Amenity"
                value={amenity}
                onChange={(e) => setAmenity(e.target.value)}
              >
                <option value="">Any</option>
                <option value="Wi-Fi">Wi-Fi</option>
                <option value="Pool">Pool</option>
                <option value="Parking">Parking</option>
              </Select>
            </div>
          </div>
        </Card>

        {filtered.length === 0 ? (
          <EmptyState
            title="No hotels match your filters"
            actionLabel="Reset Filters"
            onAction={() => {
              setCity("");
              setMinStars("");
              setMaxPrice("");
              setAmenity("");
            }}
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((hotel) => (
              <Card key={hotel.id} className="flex flex-col overflow-hidden">
                <img
                  src={hotel.image}
                  alt={hotel.name}
                  loading="lazy"
                  className="h-48 w-full object-cover"
                />
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-amber-500" />
                      {hotel.starCategory}-Star Property
                    </span>
                    <Badge tone="slate">Preview</Badge>
                  </div>
                  <h2 className="mt-2 text-lg font-bold text-slate-900">
                    {hotel.name}
                  </h2>
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 text-teal-600" />
                    {hotel.city}, {hotel.state}
                  </p>
                  <p className="mt-2 text-sm text-slate-600">
                    {hotel.description}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {hotel.amenities.map((a) => (
                      <span
                        key={a}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                      >
                        {a}
                      </span>
                    ))}
                  </div>
                  <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4">
                    <div>
                      <span className="text-xs text-slate-500">Per night</span>
                      <p className="text-lg font-bold text-slate-900">
                        {formatCurrency(hotel.pricePerNight, hotel.currency)}
                      </p>
                    </div>
                    <Button size="sm" onClick={() => setSelectedHotel(hotel)}>
                      View Details
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </PageContainer>

      <Modal
        isOpen={Boolean(selectedHotel)}
        onClose={() => setSelectedHotel(null)}
        title={selectedHotel?.name || "Hotel Details"}
      >
        {selectedHotel && (
          <div className="space-y-3 text-sm text-slate-600">
            <img
              src={selectedHotel.image}
              alt={selectedHotel.name}
              className="h-44 w-full rounded-xl object-cover"
            />
            <p>{selectedHotel.description}</p>
            <p className="font-semibold text-slate-900">
              Starting from{" "}
              {formatCurrency(selectedHotel.pricePerNight, selectedHotel.currency)}{" "}
              / night
            </p>
            <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
              Hotel reservation APIs are not yet implemented on the backend. This
              view uses development fixture data.
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
