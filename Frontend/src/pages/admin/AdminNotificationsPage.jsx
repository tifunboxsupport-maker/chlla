import { useCallback, useEffect, useState } from "react";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Input from "../../components/common/Input";
import Modal from "../../components/common/Modal";
import Select from "../../components/common/Select";
import { EmptyState, ErrorState, LoadingState } from "../../components/common/StateViews";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { hasPermission } from "../../routes/AdminRoute";
import adminService from "../../services/admin.service";
import { extractApiError, formatDateTime } from "../../utils/formatters";

const DELIVERY_TONE = {
  DELIVERED: "emerald",
  SENT: "emerald",
  LOGGED: "teal",
  PENDING: "amber",
  PENDING_PROVIDER: "amber",
  FAILED: "rose",
};

export default function AdminNotificationsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const canManage = hasPermission(user, "notifications.manage");

  const [tab, setTab] = useState("logs");
  const [stats, setStats] = useState(null);
  const [logs, setLogs] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [filters, setFilters] = useState({ channel: "", deliveryStatus: "", search: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [sendModalOpen, setSendModalOpen] = useState(false);
  const [sendForm, setSendForm] = useState({
    userId: "",
    channel: "PUSH",
    event: "ADMIN_NOTIFICATION",
    title: "",
    message: "",
    isPromotional: false,
  });

  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkForm, setBulkForm] = useState({
    targetUserType: "CUSTOMER",
    channel: "PUSH",
    title: "",
    message: "",
    isPromotional: true,
  });

  const [tplModalOpen, setTplModalOpen] = useState(false);
  const [tplForm, setTplForm] = useState({
    name: "",
    eventKey: "",
    channel: "PUSH",
    subject: "",
    body: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [statsRes, logsRes, tplRes] = await Promise.all([
        adminService.getCommunicationStats(),
        adminService.listAdminNotifications({
          limit: 40,
          ...(filters.channel ? { channel: filters.channel } : {}),
          ...(filters.deliveryStatus ? { deliveryStatus: filters.deliveryStatus } : {}),
          ...(filters.search ? { search: filters.search } : {}),
        }),
        adminService.listNotificationTemplates().catch(() => []),
      ]);
      setStats(statsRes);
      setLogs(logsRes.notifications || []);
      setTemplates(tplRes || []);
    } catch (err) {
      setError(extractApiError(err, "Failed to load communication center"));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRetry = async (id) => {
    try {
      await adminService.retryNotification(id);
      showToast("Notification retry processed", "success");
      loadData();
    } catch (err) {
      showToast(extractApiError(err, "Retry failed"), "error");
    }
  };

  const handleSendIndividual = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await adminService.sendNotification(sendForm);
      showToast("Notification dispatched", "success");
      setSendModalOpen(false);
      setSendForm({ userId: "", channel: "PUSH", event: "ADMIN_NOTIFICATION", title: "", message: "", isPromotional: false });
      loadData();
    } catch (err) {
      showToast(extractApiError(err, "Failed to send notification"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleBulkSend = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await adminService.bulkSendNotification(bulkForm);
      showToast(`Announcement processed for ${res.recipientCount} consented user(s)`, "success");
      setBulkModalOpen(false);
      setBulkForm({ targetUserType: "CUSTOMER", channel: "PUSH", title: "", message: "", isPromotional: true });
      loadData();
    } catch (err) {
      showToast(extractApiError(err, "Failed to send bulk announcement"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateTemplate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await adminService.createNotificationTemplate(tplForm);
      showToast("Notification template created", "success");
      setTplModalOpen(false);
      setTplForm({ name: "", eventKey: "", channel: "PUSH", subject: "", body: "" });
      loadData();
    } catch (err) {
      showToast(extractApiError(err, "Failed to create template"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Communication Center &amp; FCM Push</h1>
          <p className="text-sm text-slate-600">
            Manage Firebase Cloud Messaging (FCM) push notifications, delivery logs, retries, and templates.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canManage && (
            <>
              <Button size="sm" onClick={() => setSendModalOpen(true)}>
                Send Notification
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setBulkModalOpen(true)}>
                Bulk Announcement
              </Button>
              <Button size="sm" variant="outline" onClick={() => setTplModalOpen(true)}>
                + New Template
              </Button>
            </>
          )}
          <Button size="sm" variant="outline" onClick={loadData}>
            Refresh
          </Button>
        </div>
      </div>

      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Card className="p-4">
            <p className="text-xs text-slate-500">Total Notifications</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{stats.total}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">Delivered / Sent</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">{stats.deliveredOrSent}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">Pending / Provider Pending</p>
            <p className="mt-1 text-2xl font-bold text-amber-600">{stats.pending}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">Failed</p>
            <p className="mt-1 text-2xl font-bold text-rose-600">{stats.failed}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">Active FCM Tokens</p>
            <p className="mt-1 text-2xl font-bold text-teal-700">{stats.activeDeviceTokens}</p>
            <Badge tone={stats.fcmConfigured ? "emerald" : "amber"}>
              {stats.fcmConfigured ? "FCM Admin Ready" : "FCM Env Pending"}
            </Badge>
          </Card>
        </div>
      )}

      <div className="flex gap-2 rounded-lg bg-slate-100 p-1 w-fit">
        {[
          { id: "logs", label: "Communication Logs" },
          { id: "templates", label: `Templates (${templates.length})` },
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
        <LoadingState label="Loading communication center..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : tab === "logs" ? (
        <>
          <Card className="p-4 grid gap-3 sm:grid-cols-3">
            <Input
              placeholder="Search title, event, or message..."
              value={filters.search}
              onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
            />
            <Select
              value={filters.channel}
              onChange={(e) => setFilters((p) => ({ ...p, channel: e.target.value }))}
            >
              <option value="">All Channels</option>
              <option value="IN_APP">IN_APP</option>
              <option value="PUSH">PUSH (FCM)</option>
              <option value="EMAIL">EMAIL</option>
              <option value="SMS">SMS</option>
              <option value="WHATSAPP">WHATSAPP</option>
            </Select>
            <Select
              value={filters.deliveryStatus}
              onChange={(e) => setFilters((p) => ({ ...p, deliveryStatus: e.target.value }))}
            >
              <option value="">All Delivery Statuses</option>
              <option value="DELIVERED">DELIVERED</option>
              <option value="SENT">SENT</option>
              <option value="PENDING_PROVIDER">PENDING_PROVIDER</option>
              <option value="FAILED">FAILED</option>
            </Select>
          </Card>

          {logs.length === 0 ? (
            <EmptyState title="No notifications found" />
          ) : (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Recipient</th>
                      <th className="px-4 py-3">Event / Message</th>
                      <th className="px-4 py-3">Channel</th>
                      <th className="px-4 py-3">Delivery</th>
                      <th className="px-4 py-3">Created</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {logs.map((n) => (
                      <tr key={n._id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 text-xs">
                          <p className="font-semibold text-slate-900">{n.userId?.fullName || "User"}</p>
                          <p className="text-slate-500">{n.userId?.email || "—"}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">{n.title}</p>
                          <p className="text-xs text-slate-500 line-clamp-1">{n.message}</p>
                          {n.lastError && <p className="text-[11px] text-rose-600">{n.lastError}</p>}
                        </td>
                        <td className="px-4 py-3 text-xs font-medium">{n.channel}</td>
                        <td className="px-4 py-3">
                          <Badge tone={DELIVERY_TONE[n.deliveryStatus] || "slate"}>
                            {n.deliveryStatus}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(n.createdAt)}</td>
                        <td className="px-4 py-3 text-right">
                          {canManage && ["FAILED", "PENDING_PROVIDER", "PENDING"].includes(n.deliveryStatus) && (
                            <Button size="sm" variant="outline" onClick={() => handleRetry(n._id)}>
                              Retry ({n.retryCount}/{n.maxRetries})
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
        </>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {templates.map((tpl) => (
            <Card key={tpl._id} className="p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-slate-900">{tpl.name}</h3>
                <Badge tone={tpl.isActive ? "emerald" : "slate"}>{tpl.channel}</Badge>
              </div>
              <p className="font-mono text-xs text-teal-700">{tpl.eventKey}</p>
              <p className="text-xs text-slate-600">{tpl.body}</p>
            </Card>
          ))}
        </div>
      )}

      <Modal isOpen={sendModalOpen} onClose={() => setSendModalOpen(false)} title="Send Individual Notification">
        <form onSubmit={handleSendIndividual} className="space-y-3">
          <Input
            label="Recipient User ID"
            required
            value={sendForm.userId}
            onChange={(e) => setSendForm({ ...sendForm, userId: e.target.value })}
            placeholder="Paste Customer User ID"
          />
          <Select
            label="Channel"
            value={sendForm.channel}
            onChange={(e) => setSendForm({ ...sendForm, channel: e.target.value })}
          >
            <option value="PUSH">PUSH (Firebase FCM)</option>
            <option value="IN_APP">IN_APP</option>
            <option value="EMAIL">EMAIL</option>
            <option value="SMS">SMS</option>
          </Select>
          <Input
            label="Title"
            required
            value={sendForm.title}
            onChange={(e) => setSendForm({ ...sendForm, title: e.target.value })}
          />
          <Input
            label="Message"
            required
            value={sendForm.message}
            onChange={(e) => setSendForm({ ...sendForm, message: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setSendModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={submitting}>{submitting ? "Sending..." : "Send"}</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={bulkModalOpen} onClose={() => setBulkModalOpen(false)} title="Send Bulk Announcement">
        <form onSubmit={handleBulkSend} className="space-y-3">
          <Select
            label="Target Audience"
            value={bulkForm.targetUserType}
            onChange={(e) => setBulkForm({ ...bulkForm, targetUserType: e.target.value })}
          >
            <option value="CUSTOMER">Customers</option>
            <option value="ALL">All Platform Users</option>
          </Select>
          <Select
            label="Channel"
            value={bulkForm.channel}
            onChange={(e) => setBulkForm({ ...bulkForm, channel: e.target.value })}
          >
            <option value="PUSH">PUSH (FCM)</option>
            <option value="IN_APP">IN_APP</option>
          </Select>
          <Input
            label="Title"
            required
            value={bulkForm.title}
            onChange={(e) => setBulkForm({ ...bulkForm, title: e.target.value })}
          />
          <Input
            label="Message"
            required
            value={bulkForm.message}
            onChange={(e) => setBulkForm({ ...bulkForm, message: e.target.value })}
          />
          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={bulkForm.isPromotional}
              onChange={(e) => setBulkForm({ ...bulkForm, isPromotional: e.target.checked })}
            />
            Promotional message (sends only to users with promotional consent)
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setBulkModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={submitting}>{submitting ? "Sending..." : "Send Announcement"}</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={tplModalOpen} onClose={() => setTplModalOpen(false)} title="Create Notification Template">
        <form onSubmit={handleCreateTemplate} className="space-y-3">
          <Input
            label="Template Name"
            required
            value={tplForm.name}
            onChange={(e) => setTplForm({ ...tplForm, name: e.target.value })}
          />
          <Input
            label="Event Key"
            required
            value={tplForm.eventKey}
            onChange={(e) => setTplForm({ ...tplForm, eventKey: e.target.value.toUpperCase() })}
            placeholder="e.g. TRIP_COMPLETED"
          />
          <Input
            label="Subject"
            value={tplForm.subject}
            onChange={(e) => setTplForm({ ...tplForm, subject: e.target.value })}
          />
          <Input
            label="Body (supports {{customerName}}, {{bookingReference}})"
            required
            value={tplForm.body}
            onChange={(e) => setTplForm({ ...tplForm, body: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setTplModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={submitting}>{submitting ? "Saving..." : "Create Template"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
