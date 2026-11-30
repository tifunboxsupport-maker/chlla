import { useCallback, useEffect, useState } from "react";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Input from "../../components/common/Input";
import Modal from "../../components/common/Modal";
import Select from "../../components/common/Select";
import { EmptyState, ErrorState, LoadingState } from "../../components/common/StateViews";
import { useToast } from "../../context/ToastContext";
import adminService from "../../services/admin.service";
import { extractApiError, formatCurrency, formatDateTime } from "../../utils/formatters";

export default function AdminPromotionsPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState("coupons");
  const [stats, setStats] = useState(null);
  const [coupons, setCoupons] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [couponModalOpen, setCouponModalOpen] = useState(false);
  const [couponForm, setCouponForm] = useState({
    code: "",
    name: "",
    discountType: "PERCENTAGE",
    discountValue: "10",
    maxDiscountAmount: "1000",
    minBookingAmount: "0",
    startDate: "",
    expiryDate: "",
    totalUsageLimit: "100",
    perUserLimit: "1",
    firstBookingOnly: false,
  });

  const [campaignModalOpen, setCampaignModalOpen] = useState(false);
  const [campaignForm, setCampaignForm] = useState({
    name: "",
    description: "",
    bannerImageUrl: "",
    startDate: "",
    endDate: "",
    couponId: "",
    status: "ACTIVE",
    displayPosition: "HOME_HERO",
    landingUrl: "/tours",
  });

  const [redemptionsModal, setRedemptionsModal] = useState({ open: false, code: "", items: [] });
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [statsRes, couponsRes, campaignsRes] = await Promise.all([
        adminService.getPromotionStats(),
        adminService.listCoupons(),
        adminService.listCampaigns(),
      ]);
      setStats(statsRes);
      setCoupons(couponsRes || []);
      setCampaigns(campaignsRes || []);
    } catch (err) {
      setError(extractApiError(err, "Failed to load promotions"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await adminService.createCoupon({
        ...couponForm,
        discountValue: Number(couponForm.discountValue),
        maxDiscountAmount: couponForm.maxDiscountAmount ? Number(couponForm.maxDiscountAmount) : null,
        minBookingAmount: Number(couponForm.minBookingAmount || 0),
        totalUsageLimit: couponForm.totalUsageLimit ? Number(couponForm.totalUsageLimit) : null,
        perUserLimit: Number(couponForm.perUserLimit || 1),
      });
      showToast("Coupon created", "success");
      setCouponModalOpen(false);
      loadData();
    } catch (err) {
      showToast(extractApiError(err, "Failed to create coupon"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleCoupon = async (coupon) => {
    try {
      await adminService.updateCoupon(coupon._id, { isActive: !coupon.isActive });
      showToast(`Coupon ${coupon.isActive ? "deactivated" : "activated"}`, "success");
      loadData();
    } catch (err) {
      showToast(extractApiError(err, "Failed to update coupon"), "error");
    }
  };

  const openRedemptions = async (coupon) => {
    try {
      const items = await adminService.getCouponRedemptions(coupon._id);
      setRedemptionsModal({ open: true, code: coupon.code, items: items || [] });
    } catch (err) {
      showToast(extractApiError(err, "Failed to load redemptions"), "error");
    }
  };

  const handleCreateCampaign = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await adminService.createCampaign({
        ...campaignForm,
        couponId: campaignForm.couponId || null,
      });
      showToast("Campaign created", "success");
      setCampaignModalOpen(false);
      loadData();
    } catch (err) {
      showToast(extractApiError(err, "Failed to create campaign"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleBroadcast = async (id) => {
    try {
      const res = await adminService.broadcastCampaign(id);
      showToast(`Promotional FCM push sent to ${res.recipientCount} consented customer(s)`, "success");
    } catch (err) {
      showToast(extractApiError(err, "Broadcast failed"), "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Coupons, Offers &amp; Campaigns</h1>
          <p className="text-sm text-slate-600">
            Manage discount coupons, promotional campaigns, usage limits, and consented FCM offers.
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => setCouponModalOpen(true)}>+ New Coupon</Button>
          <Button size="sm" variant="secondary" onClick={() => setCampaignModalOpen(true)}>+ New Campaign</Button>
          <Button size="sm" variant="outline" onClick={loadData}>Refresh</Button>
        </div>
      </div>

      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Card className="p-4">
            <p className="text-xs text-slate-500">Total Coupons</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{stats.totalCoupons}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">Active Coupons</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">{stats.activeCoupons}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">Expired Coupons</p>
            <p className="mt-1 text-2xl font-bold text-rose-600">{stats.expiredCoupons}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">Total Redemptions</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{stats.totalRedemptions}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">Total Discount Given</p>
            <p className="mt-1 text-2xl font-bold text-teal-700">{formatCurrency(stats.totalDiscountGiven)}</p>
          </Card>
        </div>
      )}

      <div className="flex gap-2 rounded-lg bg-slate-100 p-1 w-fit">
        {[
          { id: "coupons", label: `Coupons (${coupons.length})` },
          { id: "campaigns", label: `Campaigns (${campaigns.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
              tab === item.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState label="Loading promotions..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : tab === "coupons" ? (
        coupons.length === 0 ? (
          <EmptyState title="No coupons configured" />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Code / Name</th>
                    <th className="px-4 py-3">Discount</th>
                    <th className="px-4 py-3">Usage (Used / Limit)</th>
                    <th className="px-4 py-3">Validity</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {coupons.map((c) => (
                    <tr key={c._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-mono font-bold text-teal-700">{c.code}</p>
                        <p className="text-xs text-slate-500">{c.name}</p>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium">
                        {c.discountType === "PERCENTAGE"
                          ? `${c.discountValue}%${c.maxDiscountAmount ? ` (max ₹${c.maxDiscountAmount})` : ""}`
                          : formatCurrency(c.discountValue)}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {c.usedCount} used • {c.reservedCount} reserved / {c.totalUsageLimit || "∞"}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {new Date(c.startDate).toLocaleDateString()} → {new Date(c.expiryDate).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={c.isActive ? "emerald" : "slate"}>
                          {c.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                        <Button size="sm" variant="outline" onClick={() => openRedemptions(c)}>
                          Redemptions
                        </Button>
                        <Button size="sm" variant="secondary" onClick={() => handleToggleCoupon(c)}>
                          {c.isActive ? "Deactivate" : "Activate"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )
      ) : campaigns.length === 0 ? (
        <EmptyState title="No promotional campaigns created" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {campaigns.map((camp) => (
            <Card key={camp._id} className="p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900">{camp.name}</h3>
                <Badge tone={camp.status === "ACTIVE" ? "emerald" : "slate"}>{camp.status}</Badge>
              </div>
              <p className="text-xs text-slate-600">{camp.description}</p>
              <p className="text-xs text-slate-500">
                {new Date(camp.startDate).toLocaleDateString()} → {new Date(camp.endDate).toLocaleDateString()}
                {camp.couponId?.code ? ` • Coupon: ${camp.couponId.code}` : ""}
              </p>
              <div className="pt-2 flex justify-end">
                <Button size="sm" variant="outline" onClick={() => handleBroadcast(camp._id)}>
                  Broadcast FCM Offer
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal isOpen={couponModalOpen} onClose={() => setCouponModalOpen(false)} title="Create Coupon">
        <form onSubmit={handleCreateCoupon} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Coupon Code"
              required
              value={couponForm.code}
              onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
              placeholder="SUMMER15"
            />
            <Input
              label="Display Name"
              required
              value={couponForm.name}
              onChange={(e) => setCouponForm({ ...couponForm, name: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Select
              label="Discount Type"
              value={couponForm.discountType}
              onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value })}
            >
              <option value="PERCENTAGE">PERCENTAGE</option>
              <option value="FIXED_AMOUNT">FIXED_AMOUNT</option>
              <option value="FLAT_PRICE">FLAT_PRICE</option>
            </Select>
            <Input
              label="Value"
              type="number"
              min="0"
              required
              value={couponForm.discountValue}
              onChange={(e) => setCouponForm({ ...couponForm, discountValue: e.target.value })}
            />
            <Input
              label="Max Cap (₹)"
              type="number"
              min="0"
              value={couponForm.maxDiscountAmount}
              onChange={(e) => setCouponForm({ ...couponForm, maxDiscountAmount: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Start Date"
              type="date"
              required
              value={couponForm.startDate}
              onChange={(e) => setCouponForm({ ...couponForm, startDate: e.target.value })}
            />
            <Input
              label="Expiry Date"
              type="date"
              required
              value={couponForm.expiryDate}
              onChange={(e) => setCouponForm({ ...couponForm, expiryDate: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Min Booking Amount (₹)"
              type="number"
              min="0"
              value={couponForm.minBookingAmount}
              onChange={(e) => setCouponForm({ ...couponForm, minBookingAmount: e.target.value })}
            />
            <Input
              label="Global Usage Limit"
              type="number"
              min="1"
              value={couponForm.totalUsageLimit}
              onChange={(e) => setCouponForm({ ...couponForm, totalUsageLimit: e.target.value })}
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={couponForm.firstBookingOnly}
              onChange={(e) => setCouponForm({ ...couponForm, firstBookingOnly: e.target.checked })}
            />
            First-booking customers only
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCouponModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={submitting}>{submitting ? "Creating..." : "Create Coupon"}</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={campaignModalOpen} onClose={() => setCampaignModalOpen(false)} title="Create Promotional Campaign">
        <form onSubmit={handleCreateCampaign} className="space-y-3">
          <Input
            label="Campaign Name"
            required
            value={campaignForm.name}
            onChange={(e) => setCampaignForm({ ...campaignForm, name: e.target.value })}
          />
          <Input
            label="Description"
            value={campaignForm.description}
            onChange={(e) => setCampaignForm({ ...campaignForm, description: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Start Date"
              type="date"
              required
              value={campaignForm.startDate}
              onChange={(e) => setCampaignForm({ ...campaignForm, startDate: e.target.value })}
            />
            <Input
              label="End Date"
              type="date"
              required
              value={campaignForm.endDate}
              onChange={(e) => setCampaignForm({ ...campaignForm, endDate: e.target.value })}
            />
          </div>
          <Select
            label="Associated Coupon (Optional)"
            value={campaignForm.couponId}
            onChange={(e) => setCampaignForm({ ...campaignForm, couponId: e.target.value })}
          >
            <option value="">None</option>
            {coupons.map((c) => (
              <option key={c._id} value={c._id}>{c.code} — {c.name}</option>
            ))}
          </Select>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCampaignModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={submitting}>{submitting ? "Creating..." : "Create Campaign"}</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={redemptionsModal.open}
        onClose={() => setRedemptionsModal({ open: false, code: "", items: [] })}
        title={`Redemptions — ${redemptionsModal.code}`}
      >
        <div className="space-y-2 max-h-72 overflow-y-auto text-xs">
          {redemptionsModal.items.length === 0 ? (
            <p className="text-slate-500">No redemptions recorded yet.</p>
          ) : (
            redemptionsModal.items.map((r) => (
              <div key={r._id} className="flex items-center justify-between rounded-lg border border-slate-200 p-2.5">
                <div>
                  <p className="font-semibold text-slate-900">{r.userId?.fullName || r.userId?.email}</p>
                  <p className="text-slate-500">{r.bookingId?.bookingReference} • {formatDateTime(r.createdAt)}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-emerald-700">-{formatCurrency(r.discountAmount)}</p>
                  <Badge tone="teal">{r.status}</Badge>
                </div>
              </div>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
}
