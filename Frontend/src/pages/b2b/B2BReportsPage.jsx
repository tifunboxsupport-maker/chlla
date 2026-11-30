import { useCallback, useEffect, useState } from "react";
import { Download } from "lucide-react";
import Seo from "../../components/common/Seo";
import { ErrorState, LoadingState } from "../../components/common/StateViews";
import { useToast } from "../../context/ToastContext";
import { b2bService } from "../../services/b2b.service";
import { extractApiError, formatCurrency, formatDateTime } from "../../utils/formatters";

const PRESETS = [
  { key: "ALL", label: "All Time" },
  { key: "TODAY", label: "Today" },
  { key: "LAST_7_DAYS", label: "Last 7 Days" },
  { key: "LAST_30_DAYS", label: "Last 30 Days" },
  { key: "THIS_MONTH", label: "This Month" },
  { key: "CUSTOM", label: "Custom Range" },
];

export default function B2BReportsPage() {
  const [preset, setPreset] = useState("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const toast = useToast();

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = { preset };
      if (preset === "CUSTOM") {
        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;
      }
      const res = await b2bService.getReports(params);
      setReport(res);
    } catch (err) {
      setError(extractApiError(err, "Unable to load business reports"));
    } finally {
      setLoading(false);
    }
  }, [preset, startDate, endDate]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleExportCsv = async () => {
    try {
      const params = { preset };
      if (preset === "CUSTOM") {
        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;
      }
      const blob = await b2bService.exportReportsCsv(params);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `b2b-business-report-${preset.toLowerCase()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("CSV report downloaded");
    } catch (err) {
      toast.error(extractApiError(err, "CSV export failed"));
    }
  };

  if (loading) return <LoadingState message="Generating B2B business reports..." />;
  if (error) return <ErrorState title="Reports Unavailable" message={error} />;

  const s = report?.summary || {};

  return (
    <>
      <Seo title="B2B Business Reports" canonicalPath="/b2b/reports" />
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-black text-slate-900">
              Agency Business Reports
            </h1>
            <p className="text-xs text-slate-500">
              Real-time booking revenue, B2B purchase cost, gross margin, commission, and category performance.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B2559] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#081B42]"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>

        {/* Date Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => setPreset(p.key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                preset === p.key
                  ? "bg-[#0B2559] text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              {p.label}
            </button>
          ))}
          {preset === "CUSTOM" && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
              />
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
              />
            </div>
          )}
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total Bookings", value: s.totalBookings ?? 0 },
            { label: "Customer Selling Value", value: formatCurrency(s.customerSellingValue) },
            { label: "B2B Purchase Costs", value: formatCurrency(s.b2bPurchaseCosts) },
            { label: "Gross Agent Margin", value: formatCurrency(s.grossMargin) },
            { label: "Commission Earned", value: formatCurrency(s.commissionEarned) },
            { label: "Pending Commission", value: formatCurrency(s.pendingCommission) },
            { label: "Active Bookings", value: s.activeBookings ?? 0 },
            { label: "Cancelled Bookings", value: s.cancelledBookings ?? 0 },
          ].map((c) => (
            <div key={c.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-semibold text-slate-500">{c.label}</p>
              <p className="mt-1 font-display text-xl font-black text-slate-900">{c.value}</p>
            </div>
          ))}
        </div>

        {/* Top Categories & Tours */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="font-display text-base font-extrabold text-slate-900">
              Best-Performing Vehicle Categories
            </h2>
            {report?.topVehicleCategories?.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">No vehicle rental bookings in this period.</p>
            ) : (
              <div className="mt-3 space-y-2 text-xs">
                {report.topVehicleCategories.map((item) => (
                  <div key={item.name} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2">
                    <span className="font-bold text-slate-800">{item.name} ({item.count})</span>
                    <span className="font-bold text-[#0B2559]">{formatCurrency(item.revenue)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="font-display text-base font-extrabold text-slate-900">
              Best-Performing Tour Packages
            </h2>
            {report?.topTourPackages?.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">No tour package bookings in this period.</p>
            ) : (
              <div className="mt-3 space-y-2 text-xs">
                {report.topTourPackages.map((item) => (
                  <div key={item.name} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2">
                    <span className="font-bold text-slate-800">{item.name} ({item.count})</span>
                    <span className="font-bold text-[#0B2559]">{formatCurrency(item.revenue)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Payout History */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="font-display text-base font-extrabold text-slate-900">Payout History</h2>
          {report?.payoutHistory?.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">No payouts in this period.</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-4 font-semibold">Ref</th>
                    <th className="py-2 pr-4 font-semibold">Amount</th>
                    <th className="py-2 pr-4 font-semibold">Status</th>
                    <th className="py-2 font-semibold">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.payoutHistory.map((p) => (
                    <tr key={p._id}>
                      <td className="py-2 pr-4 font-bold text-[#0B2559]">{p.payoutReference}</td>
                      <td className="py-2 pr-4 font-bold">{formatCurrency(p.amount)}</td>
                      <td className="py-2 pr-4">{p.status}</td>
                      <td className="py-2 text-slate-500">{formatDateTime(p.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
