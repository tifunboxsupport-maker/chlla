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
import { useDebouncedValue } from "../../hooks/useDebounce";
import adminService from "../../services/admin.service";
import { extractApiError, formatDateTime } from "../../utils/formatters";

const TICKET_TONE = {
  OPEN: "amber",
  ASSIGNED: "teal",
  IN_PROGRESS: "teal",
  WAITING_FOR_CUSTOMER: "rose",
  RESOLVED: "emerald",
  CLOSED: "slate",
};

export default function AdminSupportPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [tickets, setTickets] = useState([]);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 400);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selected, setSelected] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [noteText, setNoteText] = useState("");
  const [nextStatus, setNextStatus] = useState("WAITING_FOR_CUSTOMER");
  const [submitting, setSubmitting] = useState(false);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await adminService.listSupportTickets({
        limit: 40,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
      });
      setTickets(res.tickets || res.items || []);
    } catch (err) {
      setError(extractApiError(err, "Failed to load support tickets"));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const openTicket = async (id) => {
    try {
      const ticket = await adminService.getSupportTicketById(id);
      setSelected(ticket);
      setNextStatus(ticket.status || "IN_PROGRESS");
    } catch (err) {
      showToast(extractApiError(err, "Failed to open ticket"), "error");
    }
  };

  const handleReply = async (e) => {
    e.preventDefault();
    if (!selected || !replyText.trim()) return;
    setSubmitting(true);
    try {
      const updated = await adminService.replySupportTicket(selected._id, {
        message: replyText.trim(),
        status: nextStatus,
      });
      setSelected(updated);
      setReplyText("");
      showToast("Reply sent to customer", "success");
      loadTickets();
    } catch (err) {
      showToast(extractApiError(err, "Failed to send reply"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (ticketId, status) => {
    try {
      await adminService.updateSupportTicket(ticketId, { status });
      showToast(`Ticket marked ${status}`, "success");
      loadTickets();
      if (selected?._id === ticketId) {
        setSelected((prev) => ({ ...prev, status }));
      }
    } catch (err) {
      showToast(extractApiError(err, "Failed to update ticket status"), "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Customer Support Tickets</h1>
          <p className="text-sm text-slate-600">
            Respond to customer support requests, update ticket statuses, and resolve booking issues.
          </p>
        </div>
        <Button variant="outline" onClick={loadTickets}>
          Refresh
        </Button>
      </div>

      <Card className="p-4 grid gap-3 sm:grid-cols-2">
        <Input
          placeholder="Search ticket number or subject..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="OPEN">OPEN</option>
          <option value="ASSIGNED">ASSIGNED</option>
          <option value="IN_PROGRESS">IN_PROGRESS</option>
          <option value="WAITING_FOR_CUSTOMER">WAITING_FOR_CUSTOMER</option>
          <option value="RESOLVED">RESOLVED</option>
          <option value="CLOSED">CLOSED</option>
        </Select>
      </Card>

      {loading ? (
        <LoadingState label="Loading support tickets..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadTickets} />
      ) : tickets.length === 0 ? (
        <EmptyState title="No support tickets found" description="Customer support requests will appear here." />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="px-4 py-3">Ticket</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Category / Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Last Activity</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {tickets.map((t) => (
                  <tr key={t._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{t.subject}</p>
                      <p className="font-mono text-xs text-slate-500">{t.ticketNumber}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      <p>{t.userId?.fullName || "Customer"}</p>
                      <p className="text-xs text-slate-500">{t.userId?.email || "—"}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {t.category} • {t.priority}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={TICKET_TONE[t.status] || "slate"}>{t.status}</Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      <p>Last: {formatDateTime(t.lastReplyAt || t.updatedAt)}</p>
                      <p className="text-[11px] text-slate-400">Opened: {formatDateTime(t.createdAt)}</p>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      <Button size="sm" variant="outline" onClick={() => openTicket(t._id)}>
                        Manage
                      </Button>
                      {t.status !== "RESOLVED" && t.status !== "CLOSED" && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleStatusChange(t._id, "RESOLVED")}
                        >
                          Resolve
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

      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.ticketNumber} — ${selected.subject}` : "Ticket"}
      >
        {selected && (
          <div className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span>
                Customer: <strong>{selected.userId?.fullName || selected.userId?.email}</strong>
                {selected.bookingId?.bookingReference ? ` • Booking: ${selected.bookingId.bookingReference}` : ""}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    try {
                      await adminService.updateSupportTicket(selected._id, {
                        assignedTo: user?._id || user?.id,
                        status: selected.status === "OPEN" ? "ASSIGNED" : selected.status,
                      });
                      showToast("Ticket assigned to you", "success");
                      openTicket(selected._id);
                      loadTickets();
                    } catch (err) {
                      showToast(extractApiError(err, "Failed to assign ticket"), "error");
                    }
                  }}
                >
                  Assign to Me
                </Button>
                <Badge tone={TICKET_TONE[selected.status] || "slate"}>{selected.status}</Badge>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <Select
                label="Priority"
                value={selected.priority || "MEDIUM"}
                onChange={async (e) => {
                  try {
                    await adminService.updateSupportTicket(selected._id, { priority: e.target.value });
                    showToast("Priority updated", "success");
                    openTicket(selected._id);
                    loadTickets();
                  } catch (err) {
                    showToast(extractApiError(err, "Failed to update priority"), "error");
                  }
                }}
              >
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="URGENT">URGENT</option>
              </Select>
              <div className="rounded-lg bg-slate-50 p-2.5 text-[11px] text-slate-600">
                <p>Created: {formatDateTime(selected.createdAt)}</p>
                <p>Last Reply: {formatDateTime(selected.lastReplyAt || selected.updatedAt)}</p>
              </div>
            </div>

            <div className="max-h-60 space-y-2 overflow-y-auto rounded-xl bg-slate-50 p-3">
              {(selected.messages || []).map((msg, i) => (
                <div
                  key={msg._id || i}
                  className={`rounded-lg p-3 text-sm ${
                    msg.senderType === "ADMIN"
                      ? "ml-6 bg-slate-900 text-white"
                      : "mr-6 border border-slate-200 bg-white text-slate-800"
                  }`}
                >
                  <p className="text-[11px] opacity-75">
                    {msg.senderType} • {formatDateTime(msg.createdAt)}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap">{msg.message}</p>
                </div>
              ))}
            </div>

            <form onSubmit={handleReply} className="space-y-3">
              <Select
                label="Set Status After Reply"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
              >
                <option value="IN_PROGRESS">IN_PROGRESS</option>
                <option value="WAITING_FOR_CUSTOMER">WAITING_FOR_CUSTOMER</option>
                <option value="RESOLVED">RESOLVED</option>
                <option value="CLOSED">CLOSED</option>
              </Select>
              <textarea
                rows={3}
                required
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                placeholder="Write reply to customer..."
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setSelected(null)}>
                  Close
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Sending..." : "Send Reply"}
                </Button>
              </div>
            </form>

            <div className="border-t border-slate-100 pt-3 space-y-2">
              <p className="text-xs font-bold uppercase text-slate-600">Private Internal Notes</p>
              {(selected.internalNotes || []).map((n, idx) => (
                <p key={idx} className="rounded bg-amber-50 px-2.5 py-1.5 text-xs text-slate-700">
                  {n.note}
                </p>
              ))}
              <div className="flex gap-2">
                <Input
                  placeholder="Add private staff note..."
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    if (!noteText.trim()) return;
                    try {
                      await adminService.addSupportTicketNote(selected._id, noteText.trim());
                      setNoteText("");
                      showToast("Internal note added", "success");
                      openTicket(selected._id);
                    } catch (err) {
                      showToast(extractApiError(err, "Failed to add internal note"), "error");
                    }
                  }}
                >
                  Save Note
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
