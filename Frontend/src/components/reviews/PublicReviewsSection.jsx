import { useEffect, useState } from "react";
import { CheckCircle2, MessageSquareReply, Star } from "lucide-react";
import Card from "../common/Card";
import Badge from "../common/Badge";
import { reviewService } from "../../services/review.service";
import { formatDateTime } from "../../utils/formatters";

function StarRow({ value, size = "h-4 w-4" }) {
  return (
    <div className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`${size} ${
            n <= Math.round(value)
              ? "fill-amber-400 text-amber-400"
              : "text-slate-200"
          }`}
        />
      ))}
    </div>
  );
}

const CATEGORY_LABELS = {
  vehicleCondition: "Vehicle",
  driverBehavior: "Driver",
  cleanliness: "Cleanliness",
  punctuality: "Punctuality",
  valueForMoney: "Value",
  tourExperience: "Tour",
  accommodation: "Stay",
};

export function PublicReviewsSection({ targetType, targetId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [ratingFilter, setRatingFilter] = useState("");
  const [sort, setSort] = useState("newest");

  useEffect(() => {
    if (!targetId) return;
    let active = true;
    setLoading(true);
    const params = { sort };
    if (ratingFilter) params.rating = ratingFilter;

    const fetcher =
      targetType === "VEHICLE"
        ? reviewService.getVehicleReviews(targetId, params)
        : reviewService.getTourReviews(targetId, params);

    fetcher
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {
        if (active) setData(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [targetType, targetId, ratingFilter, sort]);

  const summary = data?.summary || {
    totalApproved: 0,
    averageRating: 0,
    distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
  };
  const reviews = data?.reviews || [];

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Verified Customer Reviews
          </h2>
          <p className="text-xs text-slate-500">
            Only travelers with completed bookings can submit reviews.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
          >
            <option value="">All Ratings</option>
            <option value="5">5 Stars</option>
            <option value="4">4 Stars</option>
            <option value="3">3 Stars</option>
            <option value="2">2 Stars</option>
            <option value="1">1 Star</option>
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
          >
            <option value="newest">Newest First</option>
            <option value="highest">Highest Rated</option>
            <option value="lowest">Lowest Rated</option>
          </select>
        </div>
      </div>

      <div className="mt-5 grid gap-6 rounded-2xl bg-slate-50 p-4 sm:grid-cols-12">
        <div className="flex flex-col items-center justify-center border-b border-slate-200 pb-4 sm:col-span-4 sm:border-b-0 sm:border-r sm:pb-0">
          <p className="text-4xl font-extrabold text-slate-900">
            {summary.averageRating ? summary.averageRating.toFixed(1) : "0.0"}
          </p>
          <div className="mt-1">
            <StarRow value={summary.averageRating || 0} size="h-4 w-4" />
          </div>
          <p className="mt-1.5 text-xs font-medium text-slate-500">
            {summary.totalApproved}{" "}
            {summary.totalApproved === 1 ? "verified review" : "verified reviews"}
          </p>
        </div>

        <div className="space-y-1.5 sm:col-span-8">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = summary.distribution?.[star] || 0;
            const pct =
              summary.totalApproved > 0
                ? Math.round((count / summary.totalApproved) * 100)
                : 0;
            return (
              <div key={star} className="flex items-center gap-2 text-xs">
                <span className="w-8 font-semibold text-slate-700">{star}★</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-amber-400 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-8 text-right text-slate-500">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {loading ? (
        <p className="mt-5 text-sm text-slate-500">Loading reviews...</p>
      ) : reviews.length === 0 ? (
        <p className="mt-5 text-sm text-slate-500">
          No approved reviews match this filter yet.
        </p>
      ) : (
        <div className="mt-5 space-y-4">
          {reviews.map((rev) => {
            const subEntries = Object.entries(rev.categoryRatings || {}).filter(
              ([, v]) => typeof v === "number" && v > 0
            );
            return (
              <div
                key={rev._id}
                className="rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {rev.reviewerName}
                      </span>
                      <Badge tone="teal">
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" />
                          Verified Booking
                        </span>
                      </Badge>
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <StarRow value={rev.rating} size="h-3.5 w-3.5" />
                      <span className="text-xs text-slate-400">
                        {formatDateTime(rev.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>

                {rev.title && (
                  <p className="mt-2.5 text-sm font-semibold text-slate-900">
                    {rev.title}
                  </p>
                )}
                {rev.comment && (
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">
                    {rev.comment}
                  </p>
                )}

                {subEntries.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {subEntries.map(([key, val]) => (
                      <span
                        key={key}
                        className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {CATEGORY_LABELS[key] || key}: {val}/5
                      </span>
                    ))}
                  </div>
                )}

                {rev.adminResponse?.text && (
                  <div className="mt-3 rounded-xl border border-teal-100 bg-teal-50/70 p-3 text-xs text-teal-900">
                    <div className="flex items-center gap-1.5 font-bold">
                      <MessageSquareReply className="h-3.5 w-3.5 text-teal-700" />
                      Official Response
                      {rev.adminResponse.respondedByName
                        ? ` — ${rev.adminResponse.respondedByName}`
                        : ""}
                    </div>
                    <p className="mt-1 text-teal-800">{rev.adminResponse.text}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
