import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart, Trash2 } from "lucide-react";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Seo from "../../components/common/Seo";
import { EmptyState, ErrorState, LoadingState } from "../../components/common/StateViews";
import { useToast } from "../../context/ToastContext";
import { useAuth } from "../../context/AuthContext";
import customerService from "../../services/customer.service";
import { extractApiError, formatDateTime } from "../../utils/formatters";

const ITEM_LINK = {
  VEHICLE: (id) => `/vehicles/${id}`,
  TOUR_PACKAGE: (id) => `/tours/${id}`,
  DESTINATION: () => "/tours",
  HOTEL: () => "/tours",
};

export default function WishlistPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [typeFilter, setTypeFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadWishlist = useCallback(async () => {
    if (user && user.userType !== "CUSTOMER") {
      setItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const data = await customerService.listWishlist();
      setItems(data || []);
    } catch (err) {
      setError(extractApiError(err, "Unable to load saved items"));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadWishlist();
  }, [loadWishlist]);

  const handleRemove = async (id) => {
    try {
      await customerService.removeWishlistItem(id);
      setItems((prev) => prev.filter((item) => item._id !== id));
      toast.success("Removed from saved items");
    } catch (err) {
      toast.error(extractApiError(err, "Failed to remove saved item"));
    }
  };

  const filtered = typeFilter
    ? items.filter((item) => item.itemType === typeFilter)
    : items;

  return (
    <>
      <Seo title="Saved Items & Wishlist" canonicalPath="/account/wishlist" />
      <div className="space-y-4">
        <div>
          <h1 className="font-display text-xl font-black text-slate-900 sm:text-2xl">
            Saved Items &amp; Wishlist
          </h1>
          <p className="text-xs text-slate-500 sm:text-sm">
            Favourite vehicles, tours, destinations &amp; hotels
          </p>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {["", "VEHICLE", "TOUR_PACKAGE", "DESTINATION", "HOTEL"].map((type) => (
            <button
              key={type || "ALL"}
              type="button"
              onClick={() => setTypeFilter(type)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                typeFilter === type
                  ? "bg-[#0B2559] text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              {type ? type.replace("_", " ") : "All"}
            </button>
          ))}
        </div>

        {loading ? (
          <LoadingState label="Loading saved items..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadWishlist} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No saved items yet"
            description="Save vehicles, destinations, or tour packages while browsing to access them quickly here."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {filtered.map((item) => {
              const targetUrl = (ITEM_LINK[item.itemType] || (() => "/")) (item.itemId);
              return (
                <Card key={item._id} className="p-4 flex flex-col justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="rounded-xl bg-rose-50 p-2.5 text-rose-600">
                      <Heart className="h-4 w-4 fill-current" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <Badge tone="slate">{item.itemType.replace("_", " ")}</Badge>
                      <h3 className="mt-1 truncate font-semibold text-slate-900">
                        {item.title || `Saved ${item.itemType}`}
                      </h3>
                      {item.subtitle && (
                        <p className="truncate text-xs text-slate-500">{item.subtitle}</p>
                      )}
                      <p className="mt-1 text-[11px] text-slate-400">
                        Saved {formatDateTime(item.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                    <Link to={targetUrl}>
                      <Button size="sm" variant="outline">
                        Explore
                      </Button>
                    </Link>
                    <Button size="sm" variant="danger" onClick={() => handleRemove(item._id)}>
                      <Trash2 className="mr-1 h-3.5 w-3.5" />
                      Remove
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
