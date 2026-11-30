import { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  Car,
  Compass,
  CreditCard,
  Download,
  FileSpreadsheet,
  FileText,
  Star,
  TrendingUp,
  Users,
} from "lucide-react";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Input from "../../components/common/Input";
import Select from "../../components/common/Select";
import Seo from "../../components/common/Seo";
import { EmptyState, ErrorState, LoadingState } from "../../components/common/StateViews";
import { useToast } from "../../context/ToastContext";
import adminService from "../../services/admin.service";
import {
  extractApiError,
  formatCurrency,
  formatDateTime,
} from "../../utils/formatters";

const TABS = [
  { id: "overview", label: "Overview", icon: BarChart3 },
  { id: "revenue", label: "Revenue & Finance", icon: CreditCard },
  { id: "vehicles", label: "Vehicles", icon: Car },
  { id: "tours", label: "Tour Packages", icon: Compass },
  { id: "customers", label: "Customers & Enquiries", icon: Users },
  { id: "marketing", label: "Marketing & Reviews", icon: Star },
  { id: "reports", label: "Reports & Export", icon: Download },
];

const PRESETS = [
  { value: "TODAY", label: "Today" },
  { value: "YESTERDAY", label: "Yesterday" },
  { value: "LAST_7_DAYS", label: "Last 7 Days" },
  { value: "LAST_30_DAYS", label: "Last 30 Days" },
  { value: "THIS_MONTH", label: "This Month" },
  { value: "PREVIOUS_MONTH", label: "Previous Month" },
  { value: "THIS_YEAR", label: "This Year" },
  { value: "CUSTOM", label: "Custom Range" },
  { value: "ALL", label: "All Time" },
];

function MiniBarChart({ items = [], valueKey = "collected", labelKey = "_id", emptyLabel = "No chart data in selected range" }) {
  if (!items || items.length === 0) {
    return <p className="py-8 text-center text-xs text-slate-500">{emptyLabel}</p>;
  }
  const maxVal = Math.max(...items.map((i) => Number(i[valueKey]) || 0), 1);

  return (
    <div className="space-y-2">
      <div className="flex h-44 items-end gap-2 overflow-x-auto pb-2">
        {items.slice(-14).map((item, idx) => {
          const val = Number(item[valueKey]) || 0;
          const pct = Math.max(4, Math.round((val / maxVal) * 100));
          return (
            <div key={item[labelKey] || idx} className="flex min-w-10 flex-1 flex-col items-center gap-1">
              <span className="text-[10px] font-semibold text-slate-600">
                {val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}
              </span>
              <div className="flex h-32 w-full items-end rounded-t-lg bg-slate-100">
                <div
                  className="w-full rounded-t-lg bg-teal-600 transition-all"
                  style={{ height: `${pct}%` }}
                  title={`${item[labelKey]}: ${val}`}
                />
              </div>
              <span className="max-w-14 truncate text-[10px] text-slate-500">
                {String(item[labelKey] || "").slice(-5)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function AdminAnalyticsPage() {
  const toast = useToast();
  const [tab, setTab] = useState("overview");
  const [preset, setPreset] = useState("LAST_30_DAYS");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tabData, setTabData] = useState({ tab: null, payload: null });
  const data = tabData.tab === tab ? tabData.payload : null;

  // Paginated reports state
  const [reportType, setReportType] = useState("bookings");
  const [reportPage, setReportPage] = useState(1);
  const [reportRows, setReportRows] = useState([]);
  const [reportPagination, setReportPagination] = useState({ total: 0, totalPages: 1 });
  const [exporting, setExporting] = useState(false);

  const buildParams = useCallback(() => {
    const p = { preset };
    if (preset === "CUSTOM") {
      if (startDate) p.startDate = startDate;
      if (endDate) p.endDate = endDate;
    }
    return p;
  }, [preset, startDate, endDate]);

  const loadTab = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = buildParams();
    try {
      if (tab === "overview") {
        const payload = await adminService.getAnalyticsOverview(params);
        setTabData({ tab: "overview", payload });
      } else if (tab === "revenue") {
        const payload = await adminService.getAnalyticsRevenue(params);
        setTabData({ tab: "revenue", payload });
      } else if (tab === "vehicles") {
        const payload = await adminService.getAnalyticsVehicles(params);
        setTabData({ tab: "vehicles", payload });
      } else if (tab === "tours") {
        const payload = await adminService.getAnalyticsTours(params);
        setTabData({ tab: "tours", payload });
      } else if (tab === "customers") {
        const payload = await adminService.getAnalyticsCustomers(params);
        setTabData({ tab: "customers", payload });
      } else if (tab === "marketing") {
        const [mkt, rev] = await Promise.all([
          adminService.getAnalyticsMarketing(params),
          adminService.getAnalyticsReviews(params),
        ]);
        setTabData({ tab: "marketing", payload: { mkt, rev } });
      } else if (tab === "reports") {
        const res = await adminService.getPaginatedReport(reportType, {
          ...params,
          page: reportPage,
          limit: 15,
        });
        setReportRows(res.rows || []);
        setReportPagination(res.pagination || { total: 0, totalPages: 1 });
        setTabData({ tab: "reports", payload: res });
      }
    } catch (err) {
      setError(extractApiError(err, "Unable to load analytics"));
    } finally {
      setLoading(false);
    }
  }, [tab, buildParams, reportType, reportPage]);

  useEffect(() => {
    loadTab();
  }, [loadTab]);

  const handleExport = async (type, format) => {
    setExporting(true);
    try {
      await adminService.downloadReportExport({
        ...buildParams(),
        reportType: type,
        format,
      });
      toast.success(`Exported ${type} report (${format.toUpperCase()})`);
    } catch (err) {
      toast.error(extractApiError(err, "Export failed"));
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <Seo title="Business Analytics & Reports" canonicalPath="/admin/analytics" noIndex />
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Business Analytics &amp; Reports
            </h1>
            <p className="text-sm text-slate-600">
              Real-time MongoDB aggregations for Challa Brother Tour &amp; Travels.
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <Select
              label="Date Range"
              value={preset}
              onChange={(e) => setPreset(e.target.value)}
            >
              {PRESETS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </Select>
            {preset === "CUSTOM" && (
              <>
                <Input
                  label="Start Date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
                <Input
                  label="End Date"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  if (t.id !== tab) {
                    setLoading(true);
                    setError("");
                    setTab(t.id);
                  }
                }}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  tab === t.id
                    ? "bg-teal-600 text-white"
                    : "bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <LoadingState label="Computing analytics..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadTab} />
        ) : (
          <>
            {tab === "overview" && data && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">Total Bookings</p>
                    <p className="mt-1 text-2xl font-extrabold text-slate-900">{data.bookings.total}</p>
                    <p className="text-xs text-slate-500">
                      Today: {data.bookings.today} • This Month: {data.bookings.thisMonth}
                    </p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">Booking Statuses</p>
                    <p className="mt-1 text-sm font-bold text-slate-800">
                      Confirmed: {data.bookings.confirmed} • Pending: {data.bookings.pending}
                    </p>
                    <p className="text-xs text-slate-500">
                      Completed: {data.bookings.completed} • Cancelled: {data.bookings.cancelled}
                    </p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">Collected Revenue</p>
                    <p className="mt-1 text-2xl font-extrabold text-emerald-700">
                      {formatCurrency(data.financials.collectedRevenue)}
                    </p>
                    <p className="text-xs text-slate-500">
                      Net after refunds: {formatCurrency(data.financials.netCollectedAfterRefunds)}
                    </p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">Pending &amp; Refunds</p>
                    <p className="mt-1 text-sm font-bold text-amber-700">
                      Pending: {formatCurrency(data.financials.pendingPaymentAmount)} ({data.financials.pendingPaymentsCount})
                    </p>
                    <p className="text-xs text-rose-700">
                      Refunds: {formatCurrency(data.financials.refundedAmount)} ({data.financials.refundsCount})
                    </p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">Customers</p>
                    <p className="mt-1 text-2xl font-extrabold text-slate-900">{data.customers.total}</p>
                    <p className="text-xs text-slate-500">New in range: {data.customers.newInRange}</p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">Enquiries</p>
                    <p className="mt-1 text-2xl font-extrabold text-teal-700">{data.enquiries.total}</p>
                    <p className="text-xs text-slate-500">Converted: {data.enquiries.converted}</p>
                  </Card>
                  <Card className="p-4 sm:col-span-2">
                    <p className="text-xs font-semibold uppercase text-slate-500">Total Booking Value (Billed)</p>
                    <p className="mt-1 text-2xl font-extrabold text-slate-900">
                      {formatCurrency(data.bookings.totalBookingValue)}
                    </p>
                    <p className="text-xs text-slate-500">
                      Active range: {data.rangeLabel} • Successful txns: {data.financials.successfulPaymentsCount}
                    </p>
                  </Card>
                </div>
              </div>
            )}

            {tab === "revenue" && data && (
              <div className="space-y-6">
                <Card className="border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  {data.note}
                </Card>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">Total Booking Value</p>
                    <p className="mt-1 text-2xl font-extrabold text-slate-900">
                      {formatCurrency(data.summary.totalBookingValue)}
                    </p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">Amount Collected</p>
                    <p className="mt-1 text-2xl font-extrabold text-emerald-700">
                      {formatCurrency(data.summary.amountCollected)}
                    </p>
                    <p className="text-xs text-slate-500">
                      Success: {data.summary.successfulTransactions} • Failed: {data.summary.failedTransactions}
                    </p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">Refunds Processed</p>
                    <p className="mt-1 text-2xl font-extrabold text-rose-700">
                      {formatCurrency(data.summary.refundAmount)}
                    </p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">Net Collected After Refunds</p>
                    <p className="mt-1 text-2xl font-extrabold text-teal-700">
                      {formatCurrency(data.summary.netCollectedAfterRefunds)}
                    </p>
                  </Card>
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                  <Card className="p-5">
                    <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                      <TrendingUp className="h-4 w-4 text-teal-600" />
                      Date-wise Collected Payments (INR)
                    </h2>
                    <div className="mt-4">
                      <MiniBarChart items={data.dateWiseRevenue} valueKey="collected" labelKey="_id" />
                    </div>
                  </Card>

                  <Card className="p-5 space-y-4">
                    <h2 className="text-base font-bold text-slate-900">
                      Category &amp; Payment Method Breakdown
                    </h2>
                    <div className="grid gap-3 sm:grid-cols-2 text-sm">
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-xs font-semibold text-slate-500">Vehicle Rentals</p>
                        <p className="font-bold text-slate-900">
                          {data.byBookingCategory.vehicleRental.count} bookings —{" "}
                          {formatCurrency(data.byBookingCategory.vehicleRental.bookingValue)}
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-xs font-semibold text-slate-500">Tour Packages</p>
                        <p className="font-bold text-slate-900">
                          {data.byBookingCategory.tourPackage.count} bookings —{" "}
                          {formatCurrency(data.byBookingCategory.tourPackage.bookingValue)}
                        </p>
                      </div>
                    </div>
                    <div className="space-y-1.5 text-xs">
                      {(data.byPaymentMethod || []).map((m) => (
                        <div key={m._id} className="flex justify-between rounded-lg bg-slate-50 px-3 py-2">
                          <span className="font-semibold uppercase text-slate-700">{m._id}</span>
                          <span>
                            {m.count} txns — <strong>{formatCurrency(m.amount)}</strong>
                          </span>
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>
              </div>
            )}

            {tab === "vehicles" && data && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">Vehicle Bookings</p>
                    <p className="mt-1 text-2xl font-extrabold text-slate-900">
                      {data.summary.totalVehicleBookings}
                    </p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">Completed / Cancelled</p>
                    <p className="mt-1 text-lg font-bold text-slate-900">
                      {data.summary.completed} / {data.summary.cancelled}
                    </p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">With-Driver / Self-Drive</p>
                    <p className="mt-1 text-lg font-bold text-slate-900">
                      {data.summary.withDriver} / {data.summary.selfDrive}
                    </p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">Vehicle Booking Value</p>
                    <p className="mt-1 text-2xl font-extrabold text-teal-700">
                      {formatCurrency(data.summary.totalBookingValue)}
                    </p>
                  </Card>
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                  <Card className="p-5">
                    <h2 className="text-base font-bold text-slate-900">Bookings by Trip / Service Type</h2>
                    <div className="mt-3 space-y-2 text-sm">
                      {(data.byServiceType || []).map((s) => (
                        <div key={s._id} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2">
                          <span className="font-semibold text-slate-700">{s._id}</span>
                          <span>
                            {s.count} bookings ({formatCurrency(s.value)})
                          </span>
                        </div>
                      ))}
                    </div>
                  </Card>
                  <Card className="p-5">
                    <h2 className="text-base font-bold text-slate-900">Bookings by Vehicle</h2>
                    <div className="mt-3 space-y-2 text-sm">
                      {(data.byVehicle || []).map((v) => (
                        <div key={String(v._id)} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2">
                          <span className="font-semibold text-slate-700">{v.vehicleName || "Vehicle"}</span>
                          <span>
                            {v.bookings} ({formatCurrency(v.bookingValue)})
                          </span>
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>
              </div>
            )}

            {tab === "tours" && data && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">Tour Bookings</p>
                    <p className="mt-1 text-2xl font-extrabold text-slate-900">{data.summary.totalTourBookings}</p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">Total Passengers</p>
                    <p className="mt-1 text-2xl font-extrabold text-teal-700">{data.summary.totalPassengers}</p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">Cancellation Rate</p>
                    <p className="mt-1 text-2xl font-extrabold text-rose-700">{data.summary.cancellationRatePercent}%</p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">Tour-Linked Rooms Allocated</p>
                    <p className="mt-1 text-2xl font-extrabold text-slate-900">{data.summary.tourLinkedRoomsAllocated}</p>
                  </Card>
                </div>

                <Card className="p-5">
                  <h2 className="text-base font-bold text-slate-900">Departure Capacity &amp; Utilization</h2>
                  <div className="mt-3 space-y-2 text-sm">
                    {(data.departures || []).length === 0 ? (
                      <p className="text-xs text-slate-500">No upcoming tour departures found.</p>
                    ) : (
                      data.departures.map((d) => (
                        <div key={d._id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2">
                          <div>
                            <p className="font-bold text-slate-900">{d.tourTitle}</p>
                            <p className="text-xs text-slate-500">
                              {d.destinationCity} • {formatDateTime(d.departureDate)}
                            </p>
                          </div>
                          <div className="text-right text-xs">
                            <Badge tone="teal">{d.utilizationPercent}% Utilized</Badge>
                            <p className="mt-0.5 text-slate-600">
                              {d.bookedSeats}/{d.totalSeats} seats ({d.remainingSeats} left)
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </Card>
              </div>
            )}

            {tab === "customers" && data && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">Registered Customers</p>
                    <p className="mt-1 text-2xl font-extrabold text-slate-900">
                      {data.summary.totalRegisteredCustomers}
                    </p>
                    <p className="text-xs text-slate-500">New: {data.summary.newCustomers}</p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">Repeat Customers</p>
                    <p className="mt-1 text-2xl font-extrabold text-teal-700">{data.summary.repeatCustomers}</p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">Completed Booking Customers</p>
                    <p className="mt-1 text-2xl font-extrabold text-slate-900">
                      {data.summary.customersWithCompletedBookings}
                    </p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">Enquiry Conversion Rate</p>
                    <p className="mt-1 text-2xl font-extrabold text-emerald-700">
                      {data.summary.enquiryConversionRatePercent}%
                    </p>
                    <p className="text-xs text-slate-500">
                      {data.summary.convertedEnquiries} / {data.summary.totalWebsiteEnquiries} enquiries
                    </p>
                  </Card>
                </div>
              </div>
            )}

            {tab === "marketing" && data && (
              <div className="grid gap-6 lg:grid-cols-2">
                <Card className="space-y-3 p-5">
                  <h2 className="text-base font-bold text-slate-900">
                    Real Conversion &amp; Enquiry Tracking
                  </h2>
                  <p className="text-xs text-slate-500">{data.mkt.externalAnalytics.note}</p>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="rounded-xl bg-slate-50 p-3">
                      <span className="text-xs text-slate-500">Phone Clicks</span>
                      <p className="text-xl font-extrabold text-teal-700">{data.mkt.clickTracking.phoneClicks}</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <span className="text-xs text-slate-500">WhatsApp Clicks</span>
                      <p className="text-xl font-extrabold text-emerald-700">{data.mkt.clickTracking.whatsappClicks}</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <span className="text-xs text-slate-500">Contact Forms</span>
                      <p className="text-xl font-extrabold text-slate-900">{data.mkt.clickTracking.contactForms}</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <span className="text-xs text-slate-500">Vehicle / Tour Enquiries</span>
                      <p className="text-xl font-extrabold text-slate-900">
                        {data.mkt.clickTracking.vehicleEnquiries + data.mkt.clickTracking.tourEnquiries}
                      </p>
                    </div>
                  </div>
                </Card>

                <Card className="space-y-3 p-5">
                  <h2 className="text-base font-bold text-slate-900">
                    Approved Customer Feedback Summary
                  </h2>
                  <div className="grid grid-cols-3 gap-3 text-sm">
                    <div className="rounded-xl bg-slate-50 p-3">
                      <span className="text-xs text-slate-500">Approved Reviews</span>
                      <p className="text-xl font-extrabold text-slate-900">{data.rev.summary.totalApproved}</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <span className="text-xs text-slate-500">Avg Rating</span>
                      <p className="text-xl font-extrabold text-amber-600">{data.rev.summary.averageRating}</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <span className="text-xs text-slate-500">Pending Queue</span>
                      <p className="text-xl font-extrabold text-amber-700">{data.rev.summary.pendingModerationCount}</p>
                    </div>
                  </div>
                </Card>
              </div>
            )}

            {tab === "reports" && (
              <div className="space-y-6">
                <Card className="p-5">
                  <h2 className="text-base font-bold text-slate-900">
                    Export Business Reports (CSV, Excel XLSX, PDF)
                  </h2>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                      { type: "bookings", label: "Bookings Report" },
                      { type: "revenue", label: "Revenue Report" },
                      { type: "payments", label: "Payments Report" },
                      { type: "refunds", label: "Refunds Report" },
                      { type: "vehicles", label: "Vehicle Report" },
                      { type: "tours", label: "Tour Report" },
                      { type: "customers", label: "Customer Report" },
                      { type: "enquiries", label: "Enquiry Report" },
                    ].map((rep) => (
                      <div key={rep.type} className="rounded-xl border border-slate-200 p-3">
                        <p className="text-sm font-bold text-slate-900">{rep.label}</p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={exporting}
                            onClick={() => handleExport(rep.type, "csv")}
                          >
                            CSV
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={exporting}
                            onClick={() => handleExport(rep.type, "xlsx")}
                          >
                            <FileSpreadsheet className="mr-1 h-3 w-3" />
                            XLSX
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={exporting}
                            onClick={() => handleExport(rep.type, "pdf")}
                          >
                            <FileText className="mr-1 h-3 w-3" />
                            PDF
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>

                <Card className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-base font-bold text-slate-900">
                      Paginated Data Table ({reportPagination.total} records)
                    </h2>
                    <Select
                      value={reportType}
                      onChange={(e) => {
                        setReportType(e.target.value);
                        setReportPage(1);
                      }}
                    >
                      <option value="bookings">Bookings</option>
                      <option value="payments">Payments</option>
                      <option value="refunds">Refunds</option>
                    </Select>
                  </div>

                  {reportRows.length === 0 ? (
                    <div className="mt-4">
                      <EmptyState title="No records in range" description="Adjust date filters above." />
                    </div>
                  ) : (
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 text-slate-500">
                          <tr>
                            <th className="py-2 pr-3">Reference</th>
                            <th className="py-2 pr-3">Type / Method</th>
                            <th className="py-2 pr-3">Status</th>
                            <th className="py-2 pr-3">Amount</th>
                            <th className="py-2">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {reportRows.map((row) => (
                            <tr key={row._id}>
                              <td className="py-2 pr-3 font-semibold text-slate-900">
                                {row.bookingReference || row.transactionRef || row.refundRef}
                              </td>
                              <td className="py-2 pr-3 text-slate-600">
                                {row.bookingType || row.paymentMethod || row.reason || "—"}
                              </td>
                              <td className="py-2 pr-3">
                                <Badge tone="teal">
                                  {row.bookingStatus || row.paymentStatus || row.refundStatus}
                                </Badge>
                              </td>
                              <td className="py-2 pr-3 font-semibold">
                                {formatCurrency(row.totalEstimatedPayable ?? row.amount ?? 0)}
                              </td>
                              <td className="py-2 text-slate-500">
                                {formatDateTime(row.createdAt)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {reportPagination.totalPages > 1 && (
                    <div className="mt-4 flex items-center justify-between text-xs">
                      <span>
                        Page {reportPage} of {reportPagination.totalPages}
                      </span>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={reportPage <= 1}
                          onClick={() => setReportPage((p) => p - 1)}
                        >
                          Previous
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={reportPage >= reportPagination.totalPages}
                          onClick={() => setReportPage((p) => p + 1)}
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  )}
                </Card>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
