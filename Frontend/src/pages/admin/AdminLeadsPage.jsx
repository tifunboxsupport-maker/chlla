import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Archive,
  CalendarClock,
  IndianRupee,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trophy,
  UserCheck,
  X,
} from "lucide-react";
import Badge from "../../components/common/Badge";
import Card from "../../components/common/Card";
import Seo from "../../components/common/Seo";
import { ErrorState, LoadingState } from "../../components/common/StateViews";
import { useToast } from "../../context/ToastContext";
import { useDebouncedValue, useThrottledCallback } from "../../hooks/useDebounce";
import { adminService } from "../../services/admin.service";
import {
  extractApiError,
  formatCurrency,
  formatDateTime,
} from "../../utils/formatters";

const SERVICE_TYPES = [
  { value: "TRANSFER", label: "Transfer / Cab" },
  { value: "TOUR_PACKAGE", label: "Tour Package" },
  { value: "SIGHTSEEING", label: "Sightseeing" },
  { value: "GROUP_DEPARTURE", label: "Group Departure" },
  { value: "OTHER", label: "Other" },
];

const LEAD_SOURCES = [
  { value: "AGENCY", label: "Agency" },
  { value: "WEBSITE", label: "Website" },
  { value: "WEBSITE_B2B", label: "Website B2B" },
  { value: "WALK_IN", label: "Walk-in / Direct" },
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "FACEBOOK", label: "Facebook" },
  { value: "INSTAGRAM", label: "Instagram" },
  { value: "PROPOSAL", label: "Proposal" },
  { value: "OTHER", label: "Other" },
];

const LEAD_STAGES = [
  { value: "NEW", label: "New" },
  { value: "CALL_BACK", label: "Call Back" },
  { value: "UNANSWERED", label: "Unanswered" },
  { value: "NOT_REACHABLE", label: "Not Reachable" },
  { value: "WRONG_NUMBER", label: "Wrong Number" },
  { value: "CAN_NOT_BE_CONTACTED", label: "Can not be Contacted" },
  { value: "NOT_INTERESTED", label: "Not Interested" },
  { value: "JUNK", label: "Junk Lead" },
  { value: "DUPLICATE", label: "Duplicate" },
  { value: "PROPOSAL_SENT", label: "Proposal Sent" },
  { value: "VERBAL_WON", label: "Verbal Won" },
  { value: "WON", label: "Won" },
  { value: "LOST", label: "Lost Lead" },
];

const stageTone = (stage) => {
  if (stage === "WON" || stage === "VERBAL_WON") return "emerald";
  if (stage === "PROPOSAL_SENT" || stage === "CALL_BACK") return "teal";
  if (["LOST", "JUNK", "NOT_INTERESTED", "WRONG_NUMBER", "DUPLICATE"].includes(stage)) {
    return "rose";
  }
  return "amber";
};

const EMPTY_FORM = {
  leadCategory: "B2C",
  serviceType: "TRANSFER",
  salutation: "",
  fullName: "",
  phone: "",
  email: "",
  pickupLocation: "",
  dropLocation: "",
  travelDate: "",
  estimatedValue: "",
  ownerId: "",
  leadSource: "AGENCY",
  stage: "NEW",
  followUpDate: "",
  followUpNote: "",
  message: "",
};

export default function AdminLeadsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialNewCat = searchParams.get("new");
  const initialTab = searchParams.get("tab") || "leads";

  const [tab, setTab] = useState(initialTab);
  const [leads, setLeads] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [stats, setStats] = useState({ byStage: {}, totalPipelineValue: 0 });
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filters
  const [categoryFilter, setCategoryFilter] = useState("");
  const [stageFilter, setStageFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 400);

  // Add Lead Modal
  const [modalOpen, setModalOpen] = useState(Boolean(initialNewCat));
  const [form, setForm] = useState({
    ...EMPTY_FORM,
    leadCategory: ["B2C", "B2B", "CORPORATE"].includes(initialNewCat)
      ? initialNewCat
      : "B2C",
  });
  const [saving, setSaving] = useState(false);

  const toast = useToast();

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (tab === "reports") {
        const rep = await adminService.getCrmReports();
        setReports(rep);
      } else {
        const res = await adminService.listCrmLeads({
          isArchived: tab === "archived" ? "true" : "false",
          ...(categoryFilter ? { leadCategory: categoryFilter } : {}),
          ...(stageFilter ? { stage: stageFilter } : {}),
          ...(sourceFilter ? { leadSource: sourceFilter } : {}),
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
          limit: 50,
        });
        setLeads(res.leads || []);
        setStaffList(res.staffList || []);
        setStats(res.stats || { byStage: {}, totalPipelineValue: 0 });
      }
    } catch (err) {
      setError(extractApiError(err, "Unable to load CRM data"));
    } finally {
      setLoading(false);
    }
  }, [tab, categoryFilter, stageFilter, sourceFilter, debouncedSearch]);

  const throttledRefresh = useThrottledCallback(loadData, 800);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openAddModal = (cat = "B2C") => {
    setForm({ ...EMPTY_FORM, leadCategory: cat });
    setModalOpen(true);
  };

  const handleCreateLead = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminService.createCrmLead({
        ...form,
        estimatedValue: form.estimatedValue ? Number(form.estimatedValue) : 0,
      });
      toast.success(`${form.leadCategory} Lead added`);
      setModalOpen(false);
      if (searchParams.get("new")) {
        searchParams.delete("new");
        setSearchParams(searchParams, { replace: true });
      }
      await loadData();
    } catch (err) {
      toast.error(extractApiError(err, "Unable to create lead"));
    } finally {
      setSaving(false);
    }
  };

  const handleQuickUpdate = async (id, patch, successMsg) => {
    try {
      await adminService.updateCrmLead(id, patch);
      toast.success(successMsg || "Lead updated");
      await loadData();
    } catch (err) {
      toast.error(extractApiError(err, "Unable to update lead"));
    }
  };

  const displayedLeads =
    tab === "followups"
      ? leads.filter((l) => l.followUpDate)
      : leads;

  return (
    <div className="space-y-5">
      <Seo title="CRM & Leads" canonicalPath="/admin/leads" />

      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            CRM, Leads &amp; Sales Pipeline
          </h1>
          <p className="text-sm text-slate-600">
            Manage B2C, B2B &amp; Corporate leads, follow-ups, staff
            performance, and daily collections.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => openAddModal("B2C")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D5C53] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#094740]"
          >
            <Plus className="h-3.5 w-3.5" /> B2C Lead
          </button>
          <button
            type="button"
            onClick={() => openAddModal("B2B")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2559] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#081B42]"
          >
            <Plus className="h-3.5 w-3.5" /> B2B Lead
          </button>
          <button
            type="button"
            onClick={() => openAddModal("CORPORATE")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" /> Corporate
          </button>
          <button
            type="button"
            onClick={throttledRefresh}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Pipeline Summary Cards */}
      {tab !== "reports" && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase text-slate-500">
              New Leads
            </p>
            <p className="mt-1 text-2xl font-bold text-amber-700">
              {stats.byStage?.NEW?.count || 0}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase text-slate-500">
              Proposal Sent
            </p>
            <p className="mt-1 text-2xl font-bold text-teal-700">
              {stats.byStage?.PROPOSAL_SENT?.count || 0}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase text-slate-500">
              Won Deals
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">
              {stats.byStage?.WON?.count || 0}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase text-slate-500">
              Pipeline Value
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {formatCurrency(stats.totalPipelineValue || 0)}
            </p>
          </Card>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { id: "leads", label: "Leads & Queries" },
          { id: "followups", label: "Follow-Up Tasks" },
          { id: "reports", label: "Sales & DCR Reports" },
          { id: "archived", label: "Archived Leads" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
              tab === t.id
                ? "bg-slate-900 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Filters for Leads Tabs */}
      {tab !== "reports" && (
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, route..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-teal-500"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="">All Categories</option>
            <option value="B2C">B2C</option>
            <option value="B2B">B2B</option>
            <option value="CORPORATE">Corporate</option>
          </select>
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="">All Stages</option>
            {LEAD_STAGES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="">All Sources</option>
            {LEAD_SOURCES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <LoadingState message="Loading CRM data..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : tab === "reports" && reports ? (
        <div className="space-y-6">
          {/* DCR & Debtors Summary */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="border-emerald-200 bg-emerald-50/40 p-4">
              <div className="flex items-center justify-between text-emerald-700">
                <span className="text-xs font-semibold uppercase">
                  Today&apos;s DCR Collection
                </span>
                <IndianRupee className="h-4 w-4" />
              </div>
              <p className="mt-2 text-2xl font-black text-emerald-900">
                {formatCurrency(reports.dcr?.todaysCollection || 0)}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">
                7-Day Collection
              </p>
              <p className="mt-2 text-2xl font-black text-slate-900">
                {formatCurrency(reports.dcr?.last7DaysCollection || 0)}
              </p>
            </Card>
            <Card className="border-amber-200 bg-amber-50/40 p-4">
              <p className="text-xs font-semibold uppercase text-amber-800">
                B2B Debtors Balance
              </p>
              <p className="mt-2 text-2xl font-black text-amber-900">
                {formatCurrency(reports.debtors?.totalB2BPending || 0)}
              </p>
            </Card>
            <Card className="border-rose-200 bg-rose-50/40 p-4">
              <p className="text-xs font-semibold uppercase text-rose-800">
                Unpaid Bookings Dues
              </p>
              <p className="mt-2 text-2xl font-black text-rose-900">
                {formatCurrency(reports.debtors?.totalBookingPending || 0)}
              </p>
            </Card>
          </div>

          {/* Staff Performance / Leaderboard */}
          <Card className="p-5">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Trophy className="h-4 w-4 text-amber-500" />
              Staff Performance &amp; Leaderboard
            </h2>
            {reports.staffReport?.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                No staff-assigned leads yet.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 font-bold uppercase text-slate-600">
                    <tr>
                      <th className="px-3 py-2.5">Staff Member</th>
                      <th className="px-3 py-2.5">Total Leads</th>
                      <th className="px-3 py-2.5">In Process</th>
                      <th className="px-3 py-2.5">Proposal Sent</th>
                      <th className="px-3 py-2.5">Won</th>
                      <th className="px-3 py-2.5">Lost</th>
                      <th className="px-3 py-2.5 text-right">Won Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {reports.staffReport.map((s) => (
                      <tr key={s.staffId}>
                        <td className="px-3 py-2.5 font-bold text-slate-900">
                          {s.staffName}
                        </td>
                        <td className="px-3 py-2.5">{s.totalLeads}</td>
                        <td className="px-3 py-2.5">{s.inProcess}</td>
                        <td className="px-3 py-2.5">{s.proposalSent}</td>
                        <td className="px-3 py-2.5 font-bold text-emerald-700">
                          {s.wonCount}
                        </td>
                        <td className="px-3 py-2.5 text-rose-600">{s.lostCount}</td>
                        <td className="px-3 py-2.5 text-right font-bold text-slate-900">
                          {formatCurrency(s.wonValue || 0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {/* Source-wise Lead Report */}
          <Card className="p-5">
            <h2 className="text-base font-bold text-slate-900">
              Source-wise Lead Report (Count &amp; Value)
            </h2>
            {reports.sourceReport?.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">No leads recorded yet.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 font-bold uppercase text-slate-600">
                    <tr>
                      <th className="px-3 py-2.5">Lead Source</th>
                      <th className="px-3 py-2.5">Leads Count</th>
                      <th className="px-3 py-2.5">Won</th>
                      <th className="px-3 py-2.5 text-right">Pipeline Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {reports.sourceReport.map((src) => (
                      <tr key={src.source}>
                        <td className="px-3 py-2.5 font-bold text-slate-900">
                          {src.source.replaceAll("_", " ")}
                        </td>
                        <td className="px-3 py-2.5">{src.count}</td>
                        <td className="px-3 py-2.5 font-bold text-emerald-700">
                          {src.wonCount}
                        </td>
                        <td className="px-3 py-2.5 text-right font-bold">
                          {formatCurrency(src.totalValue || 0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      ) : displayedLeads.length === 0 ? (
        <Card className="p-10 text-center">
          <UserCheck className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-700">
            No leads found
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Click &ldquo;+ B2C Lead&rdquo; or &ldquo;+ B2B Lead&rdquo; above to
            add a new customer enquiry.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {displayedLeads.map((lead) => (
            <Card key={lead._id} className="p-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="slate">{lead.leadCategory || "B2C"}</Badge>
                    <Badge tone={stageTone(lead.stage || "NEW")}>
                      {(lead.stage || "NEW").replaceAll("_", " ")}
                    </Badge>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                      {(lead.serviceType || "TRANSFER").replaceAll("_", " ")}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Source: {(lead.leadSource || "WEBSITE").replaceAll("_", " ")}
                    </span>
                    {lead.estimatedValue > 0 && (
                      <span className="text-xs font-bold text-emerald-700">
                        Est: {formatCurrency(lead.estimatedValue)}
                      </span>
                    )}
                  </div>

                  <p className="text-sm font-bold text-slate-900">
                    {lead.salutation ? `${lead.salutation} ` : ""}
                    {lead.fullName}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                      <Phone className="h-3 w-3 text-teal-600" />
                      {lead.phone}
                    </span>
                    {lead.email && <span>{lead.email}</span>}
                    {(lead.pickupLocation || lead.dropLocation) && (
                      <span>
                        {lead.pickupLocation || "-"}
                        {lead.dropLocation ? ` → ${lead.dropLocation}` : ""}
                      </span>
                    )}
                    {lead.ownerId?.fullName && (
                      <span>
                        Owner: <strong>{lead.ownerId.fullName}</strong>
                      </span>
                    )}
                  </div>

                  {lead.followUpDate && (
                    <p className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
                      <CalendarClock className="h-3.5 w-3.5" />
                      Follow-up: {formatDateTime(lead.followUpDate)}
                      {lead.followUpNote ? ` • ${lead.followUpNote}` : ""}
                    </p>
                  )}

                  {lead.message && (
                    <p className="text-xs text-slate-500">{lead.message}</p>
                  )}
                </div>

                {/* Inline Stage & Owner Controls */}
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Lead Stage"
                    value={lead.stage || "NEW"}
                    onChange={(e) =>
                      handleQuickUpdate(
                        lead._id,
                        { stage: e.target.value },
                        "Lead stage updated"
                      )
                    }
                    className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700"
                  >
                    {LEAD_STAGES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>

                  {staffList.length > 0 && (
                    <select
                      aria-label="Lead Owner"
                      value={lead.ownerId?._id || lead.ownerId || ""}
                      onChange={(e) =>
                        handleQuickUpdate(
                          lead._id,
                          { ownerId: e.target.value || null },
                          "Lead owner reassigned"
                        )
                      }
                      className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                    >
                      <option value="">Unassigned</option>
                      {staffList.map((st) => (
                        <option key={st._id} value={st._id}>
                          {st.fullName}
                        </option>
                      ))}
                    </select>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      handleQuickUpdate(
                        lead._id,
                        { isArchived: !lead.isArchived },
                        lead.isArchived ? "Lead restored" : "Lead archived"
                      )
                    }
                    title={lead.isArchived ? "Restore Lead" : "Archive Lead"}
                    className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                  >
                    <Archive className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add Customer / Lead Modal (Matching GTX CRM Fields) */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                Add {form.leadCategory} Lead / Customer
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateLead} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Lead Type
                  </label>
                  <select
                    value={form.leadCategory}
                    onChange={(e) =>
                      setForm({ ...form, leadCategory: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
                  >
                    <option value="B2C">B2C Lead</option>
                    <option value="B2B">B2B Lead</option>
                    <option value="CORPORATE">Corporate Lead</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Service Type
                  </label>
                  <select
                    value={form.serviceType}
                    onChange={(e) =>
                      setForm({ ...form, serviceType: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
                  >
                    {SERVICE_TYPES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Salutation
                  </label>
                  <select
                    value={form.salutation}
                    onChange={(e) =>
                      setForm({ ...form, salutation: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-2 py-2 text-xs"
                  >
                    <option value="">Select</option>
                    <option value="Mr.">Mr.</option>
                    <option value="Ms.">Ms.</option>
                    <option value="Mrs.">Mrs.</option>
                    <option value="Dr.">Dr.</option>
                  </select>
                </div>
                <div className="col-span-3">
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) =>
                      setForm({ ...form, fullName: e.target.value })
                    }
                    placeholder="Customer / Agency contact name"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Mobile Number (+91) *
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                    placeholder="9876543210"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    E-Mail Id
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    placeholder="customer@email.com"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Pickup / Origin
                  </label>
                  <input
                    type="text"
                    value={form.pickupLocation}
                    onChange={(e) =>
                      setForm({ ...form, pickupLocation: e.target.value })
                    }
                    placeholder="Varanasi"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Drop / Destination
                  </label>
                  <input
                    type="text"
                    value={form.dropLocation}
                    onChange={(e) =>
                      setForm({ ...form, dropLocation: e.target.value })
                    }
                    placeholder="Ayodhya / Prayagraj"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Lead Owner
                  </label>
                  <select
                    value={form.ownerId}
                    onChange={(e) =>
                      setForm({ ...form, ownerId: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  >
                    <option value="">Assign to Me</option>
                    {staffList.map((st) => (
                      <option key={st._id} value={st._id}>
                        {st.fullName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Lead Source
                  </label>
                  <select
                    value={form.leadSource}
                    onChange={(e) =>
                      setForm({ ...form, leadSource: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  >
                    {LEAD_SOURCES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Lead Stage
                  </label>
                  <select
                    value={form.stage}
                    onChange={(e) =>
                      setForm({ ...form, stage: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  >
                    {LEAD_STAGES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Est. Value (INR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.estimatedValue}
                    onChange={(e) =>
                      setForm({ ...form, estimatedValue: e.target.value })
                    }
                    placeholder="5000"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Follow-Up Date &amp; Time
                  </label>
                  <input
                    type="datetime-local"
                    value={form.followUpDate}
                    onChange={(e) =>
                      setForm({ ...form, followUpDate: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Travel Date
                  </label>
                  <input
                    type="date"
                    value={form.travelDate}
                    onChange={(e) =>
                      setForm({ ...form, travelDate: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Remarks / Requirement Notes
                </label>
                <textarea
                  rows={2}
                  value={form.message}
                  onChange={(e) =>
                    setForm({ ...form, message: e.target.value })
                  }
                  placeholder="Vehicle preference, itinerary notes..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#0D5C53] px-5 py-2 text-xs font-bold text-white hover:bg-[#094740] disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Submit Lead"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
