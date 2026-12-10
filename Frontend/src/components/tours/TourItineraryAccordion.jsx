import { useState } from "react";
import { ChevronDown, ChevronUp, Clock, MapPin, Sparkles } from "lucide-react";

export default function TourItineraryAccordion({ itinerary = [] }) {
  const [openDays, setOpenDays] = useState(() =>
    itinerary.length > 0 ? { [itinerary[0].day || 1]: true } : {}
  );

  if (!itinerary || itinerary.length === 0) return null;

  const allExpanded = itinerary.every((d) => openDays[d.day]);

  const toggleDay = (dayNum) => {
    setOpenDays((prev) => ({ ...prev, [dayNum]: !prev[dayNum] }));
  };

  const toggleAll = () => {
    if (allExpanded) {
      setOpenDays({});
    } else {
      const next = {};
      itinerary.forEach((d) => {
        next[d.day] = true;
      });
      setOpenDays(next);
    }
  };

  return (
    <div className="mt-6 border-t border-slate-100 pt-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-base font-extrabold text-slate-900">
          Day-by-day itinerary
        </h2>
        <button
          type="button"
          onClick={toggleAll}
          className="text-xs font-semibold text-emerald-700 hover:underline"
        >
          {allExpanded ? "Collapse all" : "Expand all"}
        </button>
      </div>

      <div className="mt-3 space-y-2.5">
        {itinerary.map((item) => {
          const isOpen = Boolean(openDays[item.day]);
          const activities =
            Array.isArray(item.activityItems) && item.activityItems.length > 0
              ? item.activityItems
              : (item.activities || []).map((t) => ({ title: t, time: "" }));
          const sightseeing =
            Array.isArray(item.sightseeingIds) && item.sightseeingIds.length > 0
              ? item.sightseeingIds.map((s) =>
                  typeof s === "object" ? s : { name: s }
                )
              : (item.sightseeingPlaces || []).map((name) => ({ name }));

          return (
            <div
              key={item.day}
              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition"
            >
              <button
                type="button"
                onClick={() => toggleDay(item.day)}
                className="flex w-full items-center justify-between gap-3 bg-slate-50/80 px-4 py-3 text-left transition hover:bg-slate-100/70"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="shrink-0 rounded-full bg-[#0B2559] px-2.5 py-0.5 text-[11px] font-bold text-white">
                    Day {item.day}
                  </span>
                  <span className="truncate text-xs font-extrabold text-slate-900 sm:text-sm">
                    {item.title}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {item.approximateTimings && (
                    <span className="hidden items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 sm:inline-flex">
                      <Clock className="h-3 w-3 text-emerald-600" />
                      {item.approximateTimings}
                    </span>
                  )}
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 text-slate-500" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-500" />
                  )}
                </div>
              </button>

              {isOpen && (
                <div className="space-y-3 p-4 text-xs text-slate-600">
                  {item.approximateTimings && (
                    <p className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 sm:hidden">
                      <Clock className="h-3 w-3 text-emerald-600" />
                      {item.approximateTimings}
                    </p>
                  )}

                  {item.details && (
                    <p className="leading-relaxed text-slate-700">{item.details}</p>
                  )}

                  {item.images?.[0] && (
                    <img
                      src={item.images[0]}
                      alt={item.title}
                      className="h-40 w-full rounded-xl object-cover"
                    />
                  )}

                  {activities.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                        Planned Activities
                      </p>
                      <ul className="space-y-1.5">
                        {activities.map((act, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-slate-700">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                            <div>
                              {act.time && (
                                <span className="mr-1.5 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                                  {act.time}
                                </span>
                              )}
                              <span className="font-medium">{act.title}</span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {sightseeing.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                        Sightseeing Covered
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {sightseeing.map((place, idx) => (
                          <span
                            key={place._id || idx}
                            className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50/70 px-2.5 py-1 text-[11px] font-semibold text-emerald-800"
                          >
                            <MapPin className="h-3 w-3 shrink-0" />
                            {place.name}
                            {place.city ? ` (${place.city})` : ""}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {item.specialInstructions && (
                    <div className="flex items-start gap-2 rounded-xl bg-amber-50/80 p-2.5 text-[11px] text-amber-900">
                      <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                      <span>{item.specialInstructions}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
