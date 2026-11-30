import { useCallback, useEffect, useState } from "react";
import { MessageSquare, Plus } from "lucide-react";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Input from "../../components/common/Input";
import Modal from "../../components/common/Modal";
import Select from "../../components/common/Select";
import Seo from "../../components/common/Seo";
import { EmptyState, ErrorState, LoadingState } from "../../components/common/StateViews";
import { useToast } from "../../context/ToastContext";
import { bookingService } from "../../services/booking.service";
import customerService from "../../services/customer.service";
import { extractApiError, formatDateTime } from "../../utils/formatters";

const TICKET_TONE = {
  OPEN: "amber",
  IN_PROGRESS: "teal",
  WAITING_FOR_CUSTOMER: "rose",
  RESOLVED: "emerald",
  CLOSED: "slate",
};

export default function SupportTicketsPage() {
  const toast = useToast();
  const [tickets, setTickets] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    bookingId: "",
    category: "GENERAL",
    priority: "MEDIUM",
    subject: "",
    description: "",
    attachmentUrl: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const [activeTicket, setActiveTicket] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [replying, setReplying] = useState(false);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [ticketRes, bookingRes] = await Promise.all([
        customerService.listSupportTickets({
          limit: 30,
          ...(statusFilter ? { status: statusFilter } : {}),
        }),
        bookingService.getMyBookings({ limit: 20 }).catch(() => ({ bookings: [] })),
      ]);
      setTickets(ticketRes.tickets || []);
      setBookings(bookingRes.bookings || []);
    } catch (err) {
      setError(extractApiError(err, "Unable to load support tickets"));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await customerService.createSupportTicket({
        bookingId: form.bookingId || undefined,
        category: form.category,
        priority: form.priority,
        subject: form.subject,
        description: form.description,
        attachments: form.attachmentUrl
          ? [{ fileName: "Attachment", fileUrl: form.attachmentUrl }]
          : [],
      });
      toast.success("Support ticket created");
      setCreateOpen(false);
      setForm({
        bookingId: "",
        category: "GENERAL",
        priority: "MEDIUM",
        subject: "",
        description: "",
        attachmentUrl: "",
      });
      loadTickets();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to create support ticket"));
    } finally {
      setSubmitting(false);
    }
  };

  const openTicketThread = async (ticketId) => {
    try {
      const data = await customerService.getSupportTicketById(ticketId);
      setActiveTicket(data);
    } catch (err) {
      toast.error(extractApiError(err, "Unable to open ticket conversation"));
    }
  };

  const handleReply = async (e) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim()) return;
    setReplying(true);
    try {
      const updated = await customerService.replySupportTicket(activeTicket._id, {
        message: replyText.trim(),
      });
      setActiveTicket(updated);
      setReplyText("");
      toast.success("Reply sent");
      loadTickets();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to send reply"));
    } finally {
      setReplying(false);
    }
  };

  return (
    <>
      <Seo title="Customer Support" canonicalPath="/account/support" />
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Customer Support</h1>
            <p className="text-sm text-slate-600">
              Raise booking-related or general support requests and chat with our support team.
            </p>
          </div>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" />
            New Support Ticket
          </Button>
        </div>

        <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="w-full sm:w-64">
            <Select
              label="Filter by Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="OPEN">OPEN</option>
              <option value="IN_PROGRESS">IN_PROGRESS</option>
              <option value="WAITING_FOR_CUSTOMER">WAITING_FOR_CUSTOMER</option>
              <option value="RESOLVED">RESOLVED</option>
              <option value="CLOSED">CLOSED</option>
            </Select>
          </div>
          <span className="text-xs text-slate-500">Total Tickets: {tickets.length}</span>
        </Card>

        {loading ? (
          <LoadingState label="Loading support tickets..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadTickets} />
        ) : tickets.length === 0 ? (
          <EmptyState
            title="No support tickets"
            description="Need help with a booking or payment? Create a support ticket above."
          />
        ) : (
          <div className="space-y-3">
            {tickets.map((t) => (
              <Card key={t._id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-teal-700">
                        {t.ticketNumber}
                      </span>
                      <Badge tone={TICKET_TONE[t.status] || "slate"}>{t.status}</Badge>
                      <Badge tone="slate">{t.category}</Badge>
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-slate-900">{t.subject}</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Updated {formatDateTime(t.lastReplyAt || t.updatedAt)}
                      {t.bookingId?.bookingReference
                        ? ` • Booking: ${t.bookingId.bookingReference}`
                        : ""}
                    </p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => openTicketThread(t._id)}>
                    <MessageSquare className="mr-1.5 h-3.5 w-3.5" />
                    View Conversation
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Create Support Ticket">
        <form onSubmit={handleCreate} className="space-y-4">
          <Select
            label="Related Booking (Optional)"
            value={form.bookingId}
            onChange={(e) => setForm({ ...form, bookingId: e.target.value })}
          >
            <option value="">General Support (No specific booking)</option>
            {bookings.map((b) => (
              <option key={b._id} value={b._id}>
                {b.bookingReference} — {b.bookingType} ({b.bookingStatus})
              </option>
            ))}
          </Select>

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              <option value="GENERAL">General</option>
              <option value="BOOKING">Booking Issue</option>
              <option value="PAYMENT">Payment Issue</option>
              <option value="CANCELLATION">Cancellation</option>
              <option value="REFUND">Refund</option>
              <option value="VEHICLE">Vehicle Issue</option>
              <option value="DRIVER">Driver Issue</option>
              <option value="TOUR">Tour Package Issue</option>
              <option value="ACCOMMODATION">Accommodation Issue</option>
              <option value="TECHNICAL">Technical Issue</option>
              <option value="OTHER">Other</option>
            </Select>
            <Select
              label="Priority"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
            >
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </Select>
          </div>

          <Input
            label="Subject"
            required
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
            placeholder="Brief summary of your issue"
          />

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Message
            </label>
            <textarea
              rows={4}
              required
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe your issue in detail..."
            />
          </div>

          <Input
            label="Attachment URL (Optional)"
            type="url"
            value={form.attachmentUrl}
            onChange={(e) => setForm({ ...form, attachmentUrl: e.target.value })}
            placeholder="https://..."
          />

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Submitting..." : "Submit Ticket"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(activeTicket)}
        onClose={() => setActiveTicket(null)}
        title={activeTicket ? `${activeTicket.ticketNumber} — ${activeTicket.subject}` : "Ticket"}
      >
        {activeTicket && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs">
              <Badge tone={TICKET_TONE[activeTicket.status] || "slate"}>
                {activeTicket.status}
              </Badge>
              <span className="text-slate-500">Category: {activeTicket.category}</span>
            </div>

            <div className="max-h-64 space-y-2.5 overflow-y-auto rounded-xl bg-slate-50 p-3">
              {(activeTicket.messages || []).map((msg, idx) => (
                <div
                  key={msg._id || idx}
                  className={`rounded-lg p-3 text-sm ${
                    msg.senderType === "CUSTOMER"
                      ? "ml-6 bg-teal-600 text-white"
                      : "mr-6 border border-slate-200 bg-white text-slate-800"
                  }`}
                >
                  <p className="text-[11px] font-semibold opacity-80">
                    {msg.senderType === "CUSTOMER" ? "You" : "Support Team"} •{" "}
                    {formatDateTime(msg.createdAt)}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap">{msg.message}</p>
                </div>
              ))}
            </div>

            {activeTicket.status !== "CLOSED" ? (
              <form onSubmit={handleReply} className="space-y-3">
                <textarea
                  rows={3}
                  required
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                  placeholder="Write a reply..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                />
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setActiveTicket(null)}>
                    Close
                  </Button>
                  <Button type="submit" disabled={replying}>
                    {replying ? "Sending..." : "Send Reply"}
                  </Button>
                </div>
              </form>
            ) : (
              <p className="text-xs text-slate-500">
                This ticket is closed. Please create a new ticket if you need further help.
              </p>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
