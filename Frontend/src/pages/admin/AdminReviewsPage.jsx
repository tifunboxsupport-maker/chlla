import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  EyeOff,
  Flag,
  MessageSquareReply,
  ShieldAlert,
  Star,
  XCircle,
} from "lucide-react";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Input from "../../components/common/Input";
import Modal from "../../components/common/Modal";
import Select from "../../components/common/Select";
import Seo from "../../components/common/Seo";
import { EmptyState, ErrorState, LoadingState } from "../../components/common/StateViews";
import { useToast } from "../../context/ToastContext";
import adminService from "../../services/admin.service";
import { extractApiError, formatDateTime } from "../../utils/formatters";

const STATUS_TONE = {
  APPROVED: "emerald",
  PENDING: "amber",
  REJECTED: "rose",
  HIDDEN: "slate",
  FLAGGED: "amber",
};

export default function AdminReviewsPage() {
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filters, setFilters] = useState({
    search: "",
    moderationStatus: "",
    bookingCategory: "",
    rating: "",
  });

  const [modModal, setModModal] = useState({
    open: false,
    review: null,
    status: "APPROVED",
    reason: "",
  });
  const [respModal, setRespModal] = useState({
    open: false,
    review: null,
    text: "",
  });
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (filters.search.trim()) params.search = filters.search.trim();
      if (filters.moderationStatus) params.moderationStatus = filters.moderationStatus;
      if (filters.bookingCategory) params.bookingCategory = filters.bookingCategory;
      if (filters.rating) params.rating = filters.rating;

      const [statsRes, listRes] = await Promise.all([
        adminService.getReviewStats(),
        adminService.listReviews(params),
      ]);
      setStats(statsRes);
      setReviews(listRes.reviews || []);
    } catch (err) {
      setError(extractApiError(err, "Unable to load reviews"));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleModerateSubmit = async (e) => {
    e.preventDefault();
    if (!modModal.review) return;
    setSaving(true);
    try {
      await adminService.moderateReview(modModal.review._id, {
        moderationStatus: modModal.status,
        reason: modModal.reason,
      });
      toast.success(`Review marked ${modModal.status}`);
      setModModal({ open: false, review: null, status: "APPROVED", reason: "" });
      loadData();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to update moderation status"));
    } finally {
      setSaving(false);
    }
  };

  const handleRespondSubmit = async (e) => {
    e.preventDefault();
    if (!respModal.review) return;
    setSaving(true);
    try {
      await adminService.respondToReview(respModal.review._id, {
        text: respModal.text,
      });
      toast.success("Official response published");
      setRespModal({ open: false, review: null, text: "" });
      loadData();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to publish response"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Seo title="Admin Reviews & Feedback" canonicalPath="/admin/reviews" />
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Reviews, Ratings &amp; Feedback Moderation
          </h1>
          <p className="text-sm text-slate-600">
            Moderate verified-booking customer reviews and publish official responses.
          </p>
        </div>

        {stats && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <Card className="p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">Total Reviews</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.total || 0}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">Avg Approved Rating</p>
              <p className="mt-1 flex items-center gap-1.5 text-2xl font-extrabold text-amber-600">
                <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
                {(stats.averageApprovedRating || 0).toFixed(2)}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">Pending Queue</p>
              <p className="mt-1 text-2xl font-extrabold text-amber-600">{stats.pending || 0}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">Approved</p>
              <p className="mt-1 text-2xl font-extrabold text-emerald-700">{stats.approved || 0}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">Flagged / Rejected</p>
              <p className="mt-1 text-2xl font-extrabold text-rose-600">
                {(stats.flagged || 0) + (stats.rejected || 0)}
              </p>
            </Card>
          </div>
        )}

        <Card className="p-4">
          <div className="grid gap-3 md:grid-cols-4">
            <Input
              label="Search"
              placeholder="Booking ref, title, comment..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            />
            <Select
              label="Moderation Status"
              value={filters.moderationStatus}
              onChange={(e) => setFilters({ ...filters, moderationStatus: e.target.value })}
            >
              <option value="">All Statuses</option>
              <option value="PENDING">PENDING</option>
              <option value="APPROVED">APPROVED</option>
              <option value="REJECTED">REJECTED</option>
              <option value="HIDDEN">HIDDEN</option>
              <option value="FLAGGED">FLAGGED</option>
            </Select>
            <Select
              label="Category"
              value={filters.bookingCategory}
              onChange={(e) => setFilters({ ...filters, bookingCategory: e.target.value })}
            >
              <option value="">All Categories</option>
              <option value="VEHICLE_RENTAL">Vehicle Rental</option>
              <option value="TOUR_PACKAGE">Tour Package</option>
            </Select>
            <Select
              label="Rating"
              value={filters.rating}
              onChange={(e) => setFilters({ ...filters, rating: e.target.value })}
            >
              <option value="">All Ratings</option>
              <option value="5">5 Stars</option>
              <option value="4">4 Stars</option>
              <option value="3">3 Stars</option>
              <option value="2">2 Stars</option>
              <option value="1">1 Star</option>
            </Select>
          </div>
        </Card>

        {loading ? (
          <LoadingState label="Loading reviews..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadData} />
        ) : reviews.length === 0 ? (
          <EmptyState title="No reviews found" description="Try adjusting the filters above." />
        ) : (
          <div className="space-y-3">
            {reviews.map((rev) => (
              <Card key={rev._id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={STATUS_TONE[rev.moderationStatus] || "slate"}>
                        {rev.moderationStatus}
                      </Badge>
                      <Badge tone="teal">{rev.targetType}</Badge>
                      <span className="text-xs font-semibold text-slate-700">
                        {rev.bookingReference || rev.bookingId?.bookingReference}
                      </span>
                      <span className="text-xs text-slate-500">
                        • {rev.targetTitle}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-0.5 text-amber-500">
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star key={i} className="h-4 w-4 fill-current" />
                        ))}
                      </div>
                      <span className="text-xs font-medium text-slate-600">
                        by {rev.userId?.fullName || "Customer"} ({rev.userId?.email || "—"})
                      </span>
                      <span className="text-xs text-slate-400">
                        • {formatDateTime(rev.createdAt)}
                      </span>
                    </div>

                    {rev.title && (
                      <h3 className="text-sm font-bold text-slate-900">{rev.title}</h3>
                    )}
                    <p className="text-sm text-slate-700">{rev.comment}</p>

                    {rev.moderationReason && (
                      <p className="text-xs text-rose-700">
                        Moderation note: {rev.moderationReason}
                      </p>
                    )}

                    {rev.adminResponse?.text && (
                      <div className="rounded-xl border border-teal-100 bg-teal-50/70 p-3 text-xs text-teal-900">
                        <span className="font-bold">Official Response: </span>
                        {rev.adminResponse.text}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setModModal({
                          open: true,
                          review: rev,
                          status: "APPROVED",
                          reason: "",
                        })
                      }
                    >
                      <CheckCircle2 className="mr-1 h-3.5 w-3.5 text-emerald-600" />
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setModModal({
                          open: true,
                          review: rev,
                          status: "REJECTED",
                          reason: rev.moderationReason || "",
                        })
                      }
                    >
                      <XCircle className="mr-1 h-3.5 w-3.5 text-rose-600" />
                      Reject
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setModModal({
                          open: true,
                          review: rev,
                          status: "HIDDEN",
                          reason: rev.moderationReason || "",
                        })
                      }
                    >
                      <EyeOff className="mr-1 h-3.5 w-3.5 text-slate-600" />
                      Hide
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setModModal({
                          open: true,
                          review: rev,
                          status: "FLAGGED",
                          reason: rev.moderationReason || "",
                        })
                      }
                    >
                      <Flag className="mr-1 h-3.5 w-3.5 text-amber-600" />
                      Flag
                    </Button>
                    <Button
                      size="sm"
                      onClick={() =>
                        setRespModal({
                          open: true,
                          review: rev,
                          text: rev.adminResponse?.text || "",
                        })
                      }
                    >
                      <MessageSquareReply className="mr-1 h-3.5 w-3.5" />
                      Respond
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal
        isOpen={modModal.open}
        onClose={() => setModModal({ open: false, review: null, status: "APPROVED", reason: "" })}
        title="Moderate Review"
      >
        <form onSubmit={handleModerateSubmit} className="space-y-4">
          <Select
            label="Moderation Status"
            value={modModal.status}
            onChange={(e) => setModModal({ ...modModal, status: e.target.value })}
          >
            <option value="APPROVED">APPROVED (Publicly Visible)</option>
            <option value="REJECTED">REJECTED</option>
            <option value="HIDDEN">HIDDEN</option>
            <option value="FLAGGED">FLAGGED</option>
            <option value="PENDING">PENDING</option>
          </Select>

          <Input
            label="Moderation Reason / Audit Note"
            placeholder="Reason for approval, rejection, or hiding..."
            value={modModal.reason}
            onChange={(e) => setModModal({ ...modModal, reason: e.target.value })}
          />

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                setModModal({ open: false, review: null, status: "APPROVED", reason: "" })
              }
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              <ShieldAlert className="mr-1 h-4 w-4" />
              {saving ? "Saving..." : "Apply Moderation"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={respModal.open}
        onClose={() => setRespModal({ open: false, review: null, text: "" })}
        title="Publish Official Admin Response"
      >
        <form onSubmit={handleRespondSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Official Response
            </label>
            <textarea
              rows={4}
              required
              minLength={3}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              placeholder="Thank you for your feedback..."
              value={respModal.text}
              onChange={(e) => setRespModal({ ...respModal, text: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRespModal({ open: false, review: null, text: "" })}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Publishing..." : "Publish Response"}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
