import { useCallback, useEffect, useState } from "react";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Input from "../../components/common/Input";
import Modal from "../../components/common/Modal";
import Select from "../../components/common/Select";
import { EmptyState, ErrorState, LoadingState } from "../../components/common/StateViews";
import { useToast } from "../../context/ToastContext";
import { useDebouncedValue } from "../../hooks/useDebounce";
import adminService from "../../services/admin.service";
import { extractApiError, formatCurrency, formatDateTime } from "../../utils/formatters";

const STATUS_TONE = {
  APPROVED: "emerald",
  VERIFIED: "emerald",
  EARNED: "emerald",
  PAID: "emerald",
  CONFIRMED: "emerald",
  PENDING: "amber",
  PENDING_APPROVAL: "amber",
  UNDER_REVIEW: "amber",
  REJECTED: "rose",
  SUSPENDED: "rose",
  REVERSED: "rose",
  CANCELLED: "rose",
  INACTIVE: "slate",
};

const TABS = [
  { id: "agents", label: "B2B Agents" },
  { id: "pricing", label: "B2B Pricing Rules" },
  { id: "bookings", label: "B2B Bookings" },
  { id: "customers", label: "Agent Customers" },
  { id: "payments", label: "Payments & Credit" },
  { id: "commissions", label: "Commissions" },
  { id: "payouts", label: "Payout Requests" },
  { id: "reports", label: "Reports & Alerts" },
];

export default function AdminB2BPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState("agents");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 400);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [agents, setAgents] = useState([]);
  const [pricingRules, setPricingRules] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [commissions, setCommissions] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [adminReport, setAdminReport] = useState(null);
  const [announceForm, setAnnounceForm] = useState({ title: "", message: "" });
  const [settleModal, setSettleModal] = useState({ open: false, payment: null, amount: "", reference: "" });

  const [configModal, setConfigModal] = useState({
    open: false,
    agent: null,
    verificationStatus: "APPROVED",
    accountStatus: "active",
    pricingPlan: "STANDARD",
    commissionMethod: "FIXED",
    commissionType: "PERCENTAGE",
    commissionValue: "10",
    minPayoutAmount: "1000",
    creditFacilityEligible: false,
    creditLimit: "0",
    availableCredit: "0",
    canSetSellingPrice: true,
    canUseNegotiatedRates: true,
    canRequestCredit: false,
    canRequestPayout: true,
    canBookWithoutFullPayment: false,
    minMarkupPercent: "0",
    maxMarkupPercent: "100",
    minPayoutAmount: "1000",
    creditLimit: "0",
    adminNotes: "",
  });

  const [ruleModal, setRuleModal] = useState({
    open: false,
    name: "",
    scope: "GLOBAL",
    pricingPlan: "STANDARD",
    b2bAccountId: "",
    productType: "ALL",
    rateType: "PERCENTAGE_DISCOUNT",
    rateValue: "12",
    serviceType: "",
    destinationCity: "",
    priority: "10",
  });

  const [payoutModal, setPayoutModal] = useState({
    open: false,
    payout: null,
    status: "PAID",
    transactionReference: "",
    adminRemarks: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (tab === "agents") {
        const res = await adminService.listAdminB2BAgents({
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
          ...(statusFilter ? { verificationStatus: statusFilter } : {}),
        });
        setAgents(res.agents || []);
      } else if (tab === "pricing") {
        const [pr, ag] = await Promise.all([
          adminService.listAdminB2BPricing(),
          adminService.listAdminB2BAgents({ limit: 100 }),
        ]);
        setPricingRules(pr.rules || []);
        setAgents(ag.agents || []);
      } else if (tab === "bookings") {
        const res = await adminService.listAdminB2BBookings();
        setBookings(res.bookings || []);
      } else if (tab === "commissions") {
        const res = await adminService.listAdminB2BCommissions({
          ...(statusFilter ? { status: statusFilter } : {}),
        });
        setCommissions(res.commissions || []);
      } else if (tab === "payouts") {
        const res = await adminService.listAdminB2BPayouts({
          ...(statusFilter ? { status: statusFilter } : {}),
        });
        setPayouts(res.payouts || []);
      } else if (tab === "customers") {
        const res = await adminService.listAdminB2BCustomers({ ...(debouncedSearch ? { search: debouncedSearch } : {}) });
        setCustomers(res.customers || []);
      } else if (tab === "payments") {
        const res = await adminService.listAdminB2BPayments({
          ...(statusFilter ? { status: statusFilter } : {}),
        });
        setPayments(res.payments || []);
      } else if (tab === "reports") {
        const res = await adminService.getAdminB2BReports();
        setAdminReport(res);
      }
    } catch (err) {
      setError(extractApiError(err, "Failed to load B2B management data"));
    } finally {
      setLoading(false);
    }
  }, [tab, debouncedSearch, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveAgentConfig = async (e) => {
    e.preventDefault();
    if (!configModal.agent) return;
    setSubmitting(true);
    try {
      await adminService.updateAdminB2BAgentConfig(configModal.agent._id, {
        verificationStatus: configModal.verificationStatus,
        accountStatus: configModal.accountStatus,
        pricingPlan: configModal.pricingPlan,
        commissionMethod: configModal.commissionMethod,
        commissionConfig: {
          commissionType: configModal.commissionType,
          commissionValue: Number(configModal.commissionValue || 0),
        },
        minPayoutAmount: Number(configModal.minPayoutAmount || 1000),
        creditFacilityEligible: Boolean(configModal.creditFacilityEligible),
        creditLimit: Number(configModal.creditLimit || 0),
        availableCredit: Number(configModal.availableCredit ?? configModal.creditLimit ?? 0),
        permissions: {
          canSetSellingPrice: Boolean(configModal.canSetSellingPrice),
          canUseNegotiatedRates: Boolean(configModal.canUseNegotiatedRates),
          canRequestCredit: Boolean(configModal.canRequestCredit),
          canRequestPayout: Boolean(configModal.canRequestPayout),
          canBookWithoutFullPayment: Boolean(configModal.canBookWithoutFullPayment),
        },
        sellingPriceLimits: {
          minMarkupPercent: Number(configModal.minMarkupPercent || 0),
          maxMarkupPercent: Number(configModal.maxMarkupPercent || 100),
        },
        adminNotes: configModal.adminNotes,
      });
      showToast("B2B agent configuration saved", "success");
      setConfigModal((p) => ({ ...p, open: false, agent: null }));
      loadData();
    } catch (err) {
      showToast(extractApiError(err, "Failed to save agent configuration"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateRule = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await adminService.createAdminB2BPricing({
        name: ruleModal.name,
        scope: ruleModal.scope,
        pricingPlan: ruleModal.scope === "PLAN" ? ruleModal.pricingPlan : null,
        b2bAccountId: ruleModal.scope === "AGENT" ? ruleModal.b2bAccountId || null : null,
        productType: ruleModal.productType,
        rateType: ruleModal.rateType,
        rateValue: Number(ruleModal.rateValue || 0),
        serviceType: ruleModal.serviceType || "",
        destinationCity: ruleModal.destinationCity || "",
        priority: Number(ruleModal.priority || 0),
      });
      showToast("B2B pricing rule created", "success");
      setRuleModal((p) => ({ ...p, open: false, name: "" }));
      loadData();
    } catch (err) {
      showToast(extractApiError(err, "Failed to create pricing rule"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteRule = async (id) => {
    if (!window.confirm("Delete this B2B pricing rule?")) return;
    try {
      await adminService.deleteAdminB2BPricing(id);
      showToast("Pricing rule deleted", "success");
      loadData();
    } catch (err) {
      showToast(extractApiError(err, "Failed to delete rule"), "error");
    }
  };

  const handleCommissionAction = async (id, status) => {
    try {
      await adminService.updateAdminB2BCommission(id, { status });
      showToast(`Commission marked ${status}`, "success");
      loadData();
    } catch (err) {
      showToast(extractApiError(err, "Failed to update commission"), "error");
    }
  };

  const handleProcessPayout = async (e) => {
    e.preventDefault();
    if (!payoutModal.payout) return;
    setSubmitting(true);
    try {
      await adminService.processAdminB2BPayout(payoutModal.payout._id, {
        status: payoutModal.status,
        transactionReference: payoutModal.transactionReference,
        adminRemarks: payoutModal.adminRemarks,
      });
      showToast(`Payout marked ${payoutModal.status}`, "success");
      setPayoutModal({ open: false, payout: null, status: "PAID", transactionReference: "", adminRemarks: "" });
      loadData();
    } catch (err) {
      showToast(extractApiError(err, "Failed to process payout"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">B2B Agent Management</h1>
          <p className="text-sm text-slate-600">
            Approve travel agents, configure pricing plans &amp; negotiated rates, review commissions, and process payouts.
          </p>
        </div>
        <div className="flex gap-2">
          {tab === "pricing" && (
            <Button onClick={() => setRuleModal((p) => ({ ...p, open: true }))}>
              + New Pricing Rule
            </Button>
          )}
          <Button variant="outline" onClick={loadData}>
            Refresh
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setStatusFilter("");
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === t.id ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "agents" && (
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="Search agency, contact, GST..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="PENDING_APPROVAL">PENDING_APPROVAL</option>
              <option value="APPROVED">APPROVED</option>
              <option value="SUSPENDED">SUSPENDED</option>
              <option value="REJECTED">REJECTED</option>
            </Select>
          </div>
        )}
      </div>

      {loading ? (
        <LoadingState label="Loading B2B data..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : tab === "agents" ? (
        agents.length === 0 ? (
          <EmptyState title="No B2B agents found" description="Travel agents registering via the B2B portal will appear here." />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Agency / Agent</th>
                    <th className="px-4 py-3">Plan &amp; Commission</th>
                    <th className="px-4 py-3">Performance</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {agents.map((ag) => (
                    <tr key={ag._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{ag.businessName}</p>
                        <p className="text-xs text-slate-500">
                          {ag.contactPerson} • {ag.contactPhone || ag.userId?.phone} • {ag.contactEmail || ag.userId?.email}
                        </p>
                        {ag.gstNumber && <p className="text-[11px] text-slate-400">GST: {ag.gstNumber}</p>}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        <p className="font-semibold">{ag.pricingPlan || "STANDARD"}</p>
                        <p>
                          {ag.commissionMethod || "FIXED"}:{" "}
                          {ag.commissionMethod === "MARGIN"
                            ? "Selling - B2B Rate"
                            : ag.commissionConfig?.commissionType === "FLAT"
                            ? formatCurrency(ag.commissionConfig?.commissionValue || 0)
                            : `${ag.commissionConfig?.commissionValue || 0}%`}
                        </p>
                        <p className="text-slate-400">Min payout: {formatCurrency(ag.minPayoutAmount || 1000)}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        <p>{ag.performance?.totalBookings || 0} bookings</p>
                        <p className="font-semibold text-emerald-700">
                          Comm: {formatCurrency(ag.performance?.totalCommission || 0)}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={STATUS_TONE[ag.verificationStatus] || "slate"}>
                          {ag.verificationStatus}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="sm"
                          onClick={() =>
                            setConfigModal({
                              open: true,
                              agent: ag,
                              verificationStatus: ag.verificationStatus || "APPROVED",
                              accountStatus: ag.accountStatus || "active",
                              pricingPlan: ag.pricingPlan || "STANDARD",
                              commissionMethod: ag.commissionMethod || "FIXED",
                              commissionType: ag.commissionConfig?.commissionType || "PERCENTAGE",
                              commissionValue: String(ag.commissionConfig?.commissionValue ?? 10),
                              minPayoutAmount: String(ag.minPayoutAmount ?? 1000),
                              creditFacilityEligible: Boolean(ag.creditFacilityEligible),
                              creditLimit: String(ag.creditLimit ?? 0),
                              availableCredit: String(ag.availableCredit ?? 0),
                              canSetSellingPrice: ag.permissions?.canSetSellingPrice !== false,
                              canUseNegotiatedRates: ag.permissions?.canUseNegotiatedRates !== false,
                              canRequestCredit: Boolean(ag.permissions?.canRequestCredit),
                              canRequestPayout: ag.permissions?.canRequestPayout !== false,
                              canBookWithoutFullPayment: Boolean(ag.permissions?.canBookWithoutFullPayment),
                              minMarkupPercent: String(ag.sellingPriceLimits?.minMarkupPercent ?? 0),
                              maxMarkupPercent: String(ag.sellingPriceLimits?.maxMarkupPercent ?? 100),
                              adminNotes: ag.adminNotes || "",
                            })
                          }
                        >
                          Manage &amp; Approve
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )
      ) : tab === "pricing" ? (
        pricingRules.length === 0 ? (
          <EmptyState title="No B2B pricing rules configured" description="Click '+ New Pricing Rule' to set global, plan, or agent-specific B2B discounts." />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Rule Name</th>
                    <th className="px-4 py-3">Scope / Target</th>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Rate / Discount</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {pricingRules.map((r) => (
                    <tr key={r._id}>
                      <td className="px-4 py-3 font-semibold text-slate-900">{r.name}</td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        <Badge tone="teal">{r.scope}</Badge>{" "}
                        {r.scope === "PLAN" ? r.pricingPlan : r.scope === "AGENT" ? r.b2bAccountId?.businessName : "All Agents"}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{r.productType}</td>
                      <td className="px-4 py-3 font-semibold text-emerald-700">
                        {r.rateType === "PERCENTAGE_DISCOUNT"
                          ? `${r.rateValue}% OFF`
                          : r.rateType === "FLAT_DISCOUNT"
                          ? `${formatCurrency(r.rateValue)} OFF`
                          : `Fixed ${formatCurrency(r.rateValue)}`}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button size="sm" variant="danger" onClick={() => handleDeleteRule(r._id)}>
                          Delete
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )
      ) : tab === "bookings" ? (
        bookings.length === 0 ? (
          <EmptyState title="No B2B bookings yet" description="Bookings created by B2B agents will appear here." />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3">Agent &amp; Customer</th>
                    <th className="px-4 py-3">B2B Payable</th>
                    <th className="px-4 py-3">Commission</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {bookings.map((b) => (
                    <tr key={b._id}>
                      <td className="px-4 py-3 font-semibold text-slate-900">{b.bookingReference}</td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-semibold text-slate-800">{b.b2bAccountId?.businessName}</p>
                        <p className="text-slate-500">Customer: {b.contactDetails?.fullName}</p>
                      </td>
                      <td className="px-4 py-3 font-semibold">{formatCurrency(b.fareBreakdown?.totalAmount || 0)}</td>
                      <td className="px-4 py-3 font-semibold text-emerald-700">
                        {formatCurrency(b.b2bSnapshot?.commissionAmount || 0)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={STATUS_TONE[b.bookingStatus] || "slate"}>{b.bookingStatus}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )
      ) : tab === "commissions" ? (
        commissions.length === 0 ? (
          <EmptyState title="No commission records yet" description="Agent commissions will appear here." />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Booking</th>
                    <th className="px-4 py-3">Agent</th>
                    <th className="px-4 py-3">B2B / Selling</th>
                    <th className="px-4 py-3">Commission</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {commissions.map((c) => (
                    <tr key={c._id}>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-bold text-slate-900">{c.bookingReference}</p>
                        <p className="text-slate-500">{c.productTitle}</p>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-slate-800">
                        {c.b2bAccountId?.businessName}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p>B2B: {formatCurrency(c.b2bPurchasePrice)}</p>
                        <p className="text-slate-500">Sell: {formatCurrency(c.customerSellingPrice)}</p>
                      </td>
                      <td className="px-4 py-3 font-bold text-emerald-700">
                        {formatCurrency(c.commissionAmount)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={STATUS_TONE[c.status] || "slate"}>{c.status}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {c.status === "EARNED" && (
                          <Button size="sm" onClick={() => handleCommissionAction(c._id, "APPROVED")}>
                            Approve
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )
      ) : payouts.length === 0 ? (
        <EmptyState title="No payout requests" description="B2B agent payout requests will appear here." />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Agent</th>
                  <th className="px-4 py-3">Amount &amp; Method</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {payouts.map((p) => (
                  <tr key={p._id}>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-bold text-slate-900">{p.payoutReference}</p>
                      <p className="text-slate-400">{formatDateTime(p.requestedAt)}</p>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-800">
                      {p.b2bAccountId?.businessName}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-bold text-slate-900">{formatCurrency(p.amount)}</p>
                      <p className="text-slate-500">{p.paymentMethod} • {p.bankDetailsSnapshot?.accountNumberMasked || p.bankDetailsSnapshot?.upiId}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={STATUS_TONE[p.status] || "slate"}>{p.status}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {["PENDING", "APPROVED"].includes(p.status) && (
                        <Button
                          size="sm"
                          onClick={() =>
                            setPayoutModal({
                              open: true,
                              payout: p,
                              status: "PAID",
                              transactionReference: "",
                              adminRemarks: "",
                            })
                          }
                        >
                          Process Payout
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === "customers" && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Phone / Email</th>
                  <th className="px-4 py-3">B2B Agency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {customers.map((c) => (
                  <tr key={c._id}>
                    <td className="px-4 py-3 font-semibold text-slate-900">{c.fullName}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{c.phone} • {c.email || "—"}</td>
                    <td className="px-4 py-3 text-xs text-slate-700">{c.b2bAccountId?.businessName || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === "payments" && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Booking</th>
                  <th className="px-4 py-3">Agency</th>
                  <th className="px-4 py-3">Platform Payable</th>
                  <th className="px-4 py-3">Platform Paid / Due</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {payments.map((p) => (
                  <tr key={p._id}>
                    <td className="px-4 py-3 font-semibold text-[#0B2559]">{p.bookingReference}</td>
                    <td className="px-4 py-3 text-xs">{p.b2bAccountId?.businessName || "—"}</td>
                    <td className="px-4 py-3 font-semibold">{formatCurrency(p.platformPayableAmount)}</td>
                    <td className="px-4 py-3 text-xs">
                      {formatCurrency(p.platformPaidAmount)} / {formatCurrency(p.platformRemainingBalance)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={STATUS_TONE[p.platformPaymentStatus] || "slate"}>
                        {p.platformPaymentStatus}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {p.platformRemainingBalance > 0 && (
                        <Button
                          size="sm"
                          onClick={() =>
                            setSettleModal({
                              open: true,
                              payment: p,
                              amount: String(p.platformRemainingBalance),
                              reference: "",
                            })
                          }
                        >
                          Record Settlement
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === "reports" && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-4">
            <Card className="p-4">
              <p className="text-xs text-slate-500">Total B2B Bookings</p>
              <p className="mt-1 text-xl font-black text-slate-900">{adminReport?.summary?.totalBookings ?? 0}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-slate-500">B2B Volume</p>
              <p className="mt-1 text-xl font-black text-[#0B2559]">{formatCurrency(adminReport?.summary?.totalB2BVolume ?? 0)}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-slate-500">Total Commissions</p>
              <p className="mt-1 text-xl font-black text-emerald-700">{formatCurrency(adminReport?.summary?.totalCommissions ?? 0)}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-slate-500">Payouts Paid</p>
              <p className="mt-1 text-xl font-black text-teal-700">{formatCurrency(adminReport?.summary?.totalPayoutsPaid ?? 0)}</p>
            </Card>
          </div>
          <Card className="p-5">
            <h3 className="text-sm font-bold text-slate-900">Send B2B Partner Announcement (FCM + In-App)</h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <Input
                placeholder="Announcement title"
                value={announceForm.title}
                onChange={(e) => setAnnounceForm((p) => ({ ...p, title: e.target.value }))}
              />
              <Input
                placeholder="Message to approved B2B agents"
                value={announceForm.message}
                onChange={(e) => setAnnounceForm((p) => ({ ...p, message: e.target.value }))}
              />
              <Button
                onClick={async () => {
                  if (!announceForm.title || !announceForm.message) return;
                  try {
                    const res = await adminService.sendAdminB2BAnnouncement(announceForm);
                    showToast(`Announcement sent to ${res.sentCount} agent(s)`, "success");
                    setAnnounceForm({ title: "", message: "" });
                  } catch (err) {
                    showToast(extractApiError(err, "Failed to send announcement"), "error");
                  }
                }}
              >
                Send Announcement
              </Button>
            </div>
          </Card>
        </div>
      )}

      <Modal
        isOpen={settleModal.open}
        onClose={() => setSettleModal({ open: false, payment: null, amount: "", reference: "" })}
        title={`Settle Platform Payment — ${settleModal.payment?.bookingReference || ""}`}
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await adminService.settleAdminB2BPayment(settleModal.payment._id, {
                amount: Number(settleModal.amount),
                reference: settleModal.reference,
              });
              showToast("Platform payment settled", "success");
              setSettleModal({ open: false, payment: null, amount: "", reference: "" });
              loadData();
            } catch (err) {
              showToast(extractApiError(err, "Settlement failed"), "error");
            }
          }}
          className="space-y-3"
        >
          <Input
            label="Amount (₹)"
            type="number"
            min="1"
            step="0.01"
            value={settleModal.amount}
            onChange={(e) => setSettleModal((p) => ({ ...p, amount: e.target.value }))}
          />
          <Input
            label="UTR / Reference"
            value={settleModal.reference}
            onChange={(e) => setSettleModal((p) => ({ ...p, reference: e.target.value }))}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setSettleModal({ open: false, payment: null, amount: "", reference: "" })}>
              Cancel
            </Button>
            <Button type="submit">Confirm Settlement</Button>
          </div>
        </form>
      </Modal>

      {/* Agent Config Modal */}
      <Modal
        isOpen={configModal.open}
        onClose={() => setConfigModal((p) => ({ ...p, open: false }))}
        title={`Configure B2B Agent — ${configModal.agent?.businessName || ""}`}
      >
        <form onSubmit={handleSaveAgentConfig} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Verification Status"
              value={configModal.verificationStatus}
              onChange={(e) => setConfigModal((p) => ({ ...p, verificationStatus: e.target.value }))}
            >
              <option value="PENDING_APPROVAL">PENDING_APPROVAL</option>
              <option value="APPROVED">APPROVED</option>
              <option value="REJECTED">REJECTED</option>
              <option value="SUSPENDED">SUSPENDED</option>
              <option value="INACTIVE">INACTIVE</option>
            </Select>
            <Select
              label="Pricing Plan"
              value={configModal.pricingPlan}
              onChange={(e) => setConfigModal((p) => ({ ...p, pricingPlan: e.target.value }))}
            >
              <option value="STANDARD">STANDARD</option>
              <option value="SILVER">SILVER</option>
              <option value="GOLD">GOLD</option>
              <option value="PLATINUM">PLATINUM</option>
              <option value="CUSTOM">CUSTOM</option>
            </Select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Select
              label="Commission Method"
              value={configModal.commissionMethod}
              onChange={(e) => setConfigModal((p) => ({ ...p, commissionMethod: e.target.value }))}
            >
              <option value="FIXED">FIXED</option>
              <option value="MARGIN">MARGIN</option>
            </Select>
            <Select
              label="Fixed Type"
              value={configModal.commissionType}
              onChange={(e) => setConfigModal((p) => ({ ...p, commissionType: e.target.value }))}
            >
              <option value="PERCENTAGE">PERCENTAGE</option>
              <option value="FLAT">FLAT (₹)</option>
            </Select>
            <Input
              label="Value"
              type="number"
              min="0"
              value={configModal.commissionValue}
              onChange={(e) => setConfigModal((p) => ({ ...p, commissionValue: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Min Payout (₹)"
              type="number"
              min="0"
              value={configModal.minPayoutAmount}
              onChange={(e) => setConfigModal((p) => ({ ...p, minPayoutAmount: e.target.value }))}
            />
            <Input
              label="Credit Limit (₹)"
              type="number"
              min="0"
              value={configModal.creditLimit}
              onChange={(e) => setConfigModal((p) => ({ ...p, creditLimit: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Min Markup (%)"
              type="number"
              min="0"
              value={configModal.minMarkupPercent}
              onChange={(e) => setConfigModal((p) => ({ ...p, minMarkupPercent: e.target.value }))}
            />
            <Input
              label="Max Markup (%)"
              type="number"
              min="0"
              value={configModal.maxMarkupPercent}
              onChange={(e) => setConfigModal((p) => ({ ...p, maxMarkupPercent: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
            {[
              { key: "canSetSellingPrice", label: "Can Set Selling Price" },
              { key: "canUseNegotiatedRates", label: "Use Negotiated Rates" },
              { key: "creditFacilityEligible", label: "Credit Facility Eligible" },
              { key: "canRequestCredit", label: "Can Request Credit" },
              { key: "canRequestPayout", label: "Can Request Payout" },
              { key: "canBookWithoutFullPayment", label: "Book Without Full Pay" },
            ].map((perm) => (
              <label key={perm.key} className="flex items-center gap-2 font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={Boolean(configModal[perm.key])}
                  onChange={(e) => setConfigModal((p) => ({ ...p, [perm.key]: e.target.checked }))}
                />
                {perm.label}
              </label>
            ))}
          </div>
          <Input
            label="Admin Notes"
            value={configModal.adminNotes}
            onChange={(e) => setConfigModal((p) => ({ ...p, adminNotes: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setConfigModal((p) => ({ ...p, open: false }))}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : "Save Configuration"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Create Pricing Rule Modal */}
      <Modal
        isOpen={ruleModal.open}
        onClose={() => setRuleModal((p) => ({ ...p, open: false }))}
        title="Create B2B Pricing Rule"
      >
        <form onSubmit={handleCreateRule} className="space-y-3">
          <Input
            label="Rule Name"
            required
            placeholder="e.g., Gold Plan 15% Vehicle Discount"
            value={ruleModal.name}
            onChange={(e) => setRuleModal((p) => ({ ...p, name: e.target.value }))}
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Scope"
              value={ruleModal.scope}
              onChange={(e) => setRuleModal((p) => ({ ...p, scope: e.target.value }))}
            >
              <option value="GLOBAL">GLOBAL (Default B2B)</option>
              <option value="PLAN">PLAN</option>
              <option value="AGENT">AGENT (Specific)</option>
            </Select>
            {ruleModal.scope === "PLAN" ? (
              <Select
                label="Pricing Plan"
                value={ruleModal.pricingPlan}
                onChange={(e) => setRuleModal((p) => ({ ...p, pricingPlan: e.target.value }))}
              >
                <option value="STANDARD">STANDARD</option>
                <option value="SILVER">SILVER</option>
                <option value="GOLD">GOLD</option>
                <option value="PLATINUM">PLATINUM</option>
              </Select>
            ) : ruleModal.scope === "AGENT" ? (
              <Select
                label="Select Agent"
                required
                value={ruleModal.b2bAccountId}
                onChange={(e) => setRuleModal((p) => ({ ...p, b2bAccountId: e.target.value }))}
              >
                <option value="">Choose agent...</option>
                {agents.map((a) => (
                  <option key={a._id} value={a._id}>{a.businessName}</option>
                ))}
              </Select>
            ) : (
              <Select
                label="Product Type"
                value={ruleModal.productType}
                onChange={(e) => setRuleModal((p) => ({ ...p, productType: e.target.value }))}
              >
                <option value="ALL">ALL</option>
                <option value="VEHICLE_RENTAL">VEHICLE_RENTAL</option>
                <option value="TOUR_PACKAGE">TOUR_PACKAGE</option>
              </Select>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Rate Type"
              value={ruleModal.rateType}
              onChange={(e) => setRuleModal((p) => ({ ...p, rateType: e.target.value }))}
            >
              <option value="PERCENTAGE_DISCOUNT">PERCENTAGE_DISCOUNT (%)</option>
              <option value="FLAT_DISCOUNT">FLAT_DISCOUNT (₹)</option>
              <option value="FIXED_PRICE">FIXED_PRICE (₹)</option>
            </Select>
            <Input
              label="Value"
              type="number"
              min="0"
              required
              value={ruleModal.rateValue}
              onChange={(e) => setRuleModal((p) => ({ ...p, rateValue: e.target.value }))}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setRuleModal((p) => ({ ...p, open: false }))}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating..." : "Create Rule"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Process Payout Modal */}
      <Modal
        isOpen={payoutModal.open}
        onClose={() => setPayoutModal((p) => ({ ...p, open: false }))}
        title={`Process Payout — ${payoutModal.payout?.payoutReference || ""}`}
      >
        <form onSubmit={handleProcessPayout} className="space-y-3">
          <Select
            label="Payout Status"
            value={payoutModal.status}
            onChange={(e) => setPayoutModal((p) => ({ ...p, status: e.target.value }))}
          >
            <option value="APPROVED">APPROVED</option>
            <option value="PAID">PAID</option>
            <option value="REJECTED">REJECTED</option>
          </Select>
          <Input
            label="Payment / UTR Reference"
            placeholder="e.g., UTR123456789"
            value={payoutModal.transactionReference}
            onChange={(e) => setPayoutModal((p) => ({ ...p, transactionReference: e.target.value }))}
          />
          <Input
            label="Admin Remarks"
            value={payoutModal.adminRemarks}
            onChange={(e) => setPayoutModal((p) => ({ ...p, adminRemarks: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setPayoutModal((p) => ({ ...p, open: false }))}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : "Update Payout"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
