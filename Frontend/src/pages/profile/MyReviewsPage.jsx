import { useCallback, useEffect, useState } from "react";
import { MessageSquareReply, Star } from "lucide-react";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Input from "../../components/common/Input";
import Modal from "../../components/common/Modal";
import Select from "../../components/common/Select";
import Seo from "../../components/common/Seo";
import { EmptyState, ErrorState, LoadingState } from "../../components/common/StateViews";
import { useToast } from "../../context/ToastContext";
import reviewService from "../../services/review.service";
import { extractApiError, formatDateTime } from "../../utils/formatters";

const MODERATION_TONE = {
  APPROVED: "emerald",
  PENDING: "amber",
  REJECTED: "rose",
  HIDDEN: "slate",
  FLAGGED: "amber",
};

export default function MyReviewsPage() {
  const toast = useToast();
  const [reviews, setReviews] = useState([]);
  const [eligibleBookings, setEligibleBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingReview, setEditingReview] = useState(null);
  const [form, setForm] = useState({
    bookingId: "",
    rating: "5",
    title: "",
    comment: "",
    cleanliness: "",
    punctuality: "",
    valueForMoney: "",
    vehicleCondition: "",
    driverBehavior: "",
    tourExperience: "",
    accommodation: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [myData, eligData] = await Promise.all([
        reviewService.getMyReviews(),
        reviewService.getEligibleBookings(),
      ]);
      setReviews(myData.reviews || []);
      setEligibleBookings(eligData.eligibleBookings || []);
    } catch (err) {
      setError(extractApiError(err, "Unable to load reviews"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingReview(null);
    setForm({
      bookingId: eligibleBookings[0]?._id || "",
      rating: "5",
      title: "",
      comment: "",
      cleanliness: "",
      punctuality: "",
      valueForMoney: "",
      vehicleCondition: "",
      driverBehavior: "",
      tourExperience: "",
      accommodation: "",
    });
    setModalOpen(true);
  };

  const openEditModal = (review) => {
    setEditingReview(review);
    const cr = review.categoryRatings || {};
    setForm({
      bookingId: review.bookingId?._id || review.bookingId,
      rating: String(review.rating),
      title: review.title || "",
      comment: review.comment || "",
      cleanliness: cr.cleanliness ? String(cr.cleanliness) : "",
      punctuality: cr.punctuality ? String(cr.punctuality) : "",
      valueForMoney: cr.valueForMoney ? String(cr.valueForMoney) : "",
      vehicleCondition: cr.vehicleCondition ? String(cr.vehicleCondition) : "",
      driverBehavior: cr.driverBehavior ? String(cr.driverBehavior) : "",
      tourExperience: cr.tourExperience ? String(cr.tourExperience) : "",
      accommodation: cr.accommodation ? String(cr.accommodation) : "",
    });
    setModalOpen(true);
  };

  const buildCategoryRatings = () => {
    const out = {};
    const keys = [
      "cleanliness",
      "punctuality",
      "valueForMoney",
      "vehicleCondition",
      "driverBehavior",
      "tourExperience",
      "accommodation",
    ];
    for (const k of keys) {
      if (form[k]) out[k] = Number(form[k]);
    }
    return Object.keys(out).length ? out : undefined;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const categoryRatings = buildCategoryRatings();
      if (editingReview) {
        await reviewService.updateReview(editingReview._id, {
          rating: Number(form.rating),
          title: form.title,
          comment: form.comment,
          ...(categoryRatings ? { categoryRatings } : {}),
        });
        toast.success("Review updated and sent for moderation");
      } else {
        const booking = eligibleBookings.find((b) => b._id === form.bookingId);
        if (!booking) {
          toast.error("Please select an eligible completed booking");
          setSubmitting(false);
          return;
        }
        const isTour = booking.bookingCategory === "TOUR_PACKAGE";
        const targetType = isTour ? "TOUR_PACKAGE" : "VEHICLE";
        const targetId = isTour ? booking.tourPackageId : booking.vehicleId;

        await reviewService.createReview({
          bookingId: booking._id,
          targetType,
          targetId,
          rating: Number(form.rating),
          title: form.title,
          comment: form.comment,
          ...(categoryRatings ? { categoryRatings } : {}),
        });
        toast.success("Review submitted for moderation");
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to save review"));
    } finally {
      setSubmitting(false);
    }
  };

  const selectedBooking = eligibleBookings.find((b) => b._id === form.bookingId);
  const isTourContext = editingReview
    ? editingReview.targetType === "TOUR_PACKAGE"
    : selectedBooking?.bookingCategory === "TOUR_PACKAGE";

  return (
    <>
      <Seo title="My Reviews" canonicalPath="/account/reviews" />
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Reviews &amp; Ratings</h1>
            <p className="text-sm text-slate-600">
              Share verified feedback on your completed vehicle and tour bookings.
            </p>
          </div>
          {eligibleBookings.length > 0 && (
            <Button onClick={openCreateModal}>Write a Review</Button>
          )}
        </div>

        {loading ? (
          <LoadingState label="Loading your reviews..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadData} />
        ) : reviews.length === 0 ? (
          <EmptyState
            title="No reviews submitted yet"
            description={
              eligibleBookings.length > 0
                ? "You have completed bookings eligible for review."
                : "Complete a booking first to leave a verified rating."
            }
          />
        ) : (
          <div className="space-y-3">
            {reviews.map((rev) => (
              <Card key={rev._id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="teal">{rev.targetType}</Badge>
                      <Badge tone={MODERATION_TONE[rev.moderationStatus] || "slate"}>
                        {rev.moderationStatus}
                      </Badge>
                      <span className="text-xs text-slate-500">
                        {rev.bookingReference || rev.bookingId?.bookingReference || ""}
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-semibold text-slate-900">
                      {rev.title || rev.targetTitle || "Verified Review"}
                    </h3>
                    <div className="mt-1 flex items-center gap-1 text-amber-500">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="h-4 w-4 fill-current" />
                      ))}
                    </div>
                    <p className="mt-2 text-sm text-slate-700">{rev.comment}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      Submitted {formatDateTime(rev.createdAt)}
                      {rev.editedAt ? ` • Edited ${formatDateTime(rev.editedAt)}` : ""}
                    </p>

                    {rev.adminResponse?.text && (
                      <div className="mt-3 rounded-xl border border-teal-100 bg-teal-50/70 p-3 text-xs text-teal-900">
                        <div className="flex items-center gap-1.5 font-bold">
                          <MessageSquareReply className="h-3.5 w-3.5 text-teal-700" />
                          Official Response
                          {rev.adminResponse.respondedByName
                            ? ` — ${rev.adminResponse.respondedByName}`
                            : ""}
                        </div>
                        <p className="mt-1 text-teal-800">{rev.adminResponse.text}</p>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => openEditModal(rev)}>
                      Edit
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingReview ? "Edit Review (Re-submitted for Moderation)" : "Submit Verified Review"}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {!editingReview && (
            <Select
              label="Completed Booking"
              required
              value={form.bookingId}
              onChange={(e) => setForm({ ...form, bookingId: e.target.value })}
            >
              {eligibleBookings.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.bookingReference} —{" "}
                  {b.bookingCategory === "TOUR_PACKAGE"
                    ? b.tourSnapshot?.name || "Tour Package"
                    : b.vehicleSnapshot?.vehicleName || b.bookingType}
                </option>
              ))}
            </Select>
          )}

          <Select
            label="Overall Rating"
            value={form.rating}
            onChange={(e) => setForm({ ...form, rating: e.target.value })}
          >
            <option value="5">5 Stars — Excellent</option>
            <option value="4">4 Stars — Very Good</option>
            <option value="3">3 Stars — Good</option>
            <option value="2">2 Stars — Fair</option>
            <option value="1">1 Star — Poor</option>
          </Select>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Select
              label="Cleanliness (Opt)"
              value={form.cleanliness}
              onChange={(e) => setForm({ ...form, cleanliness: e.target.value })}
            >
              <option value="">Skip</option>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{n} ★</option>
              ))}
            </Select>
            <Select
              label="Punctuality (Opt)"
              value={form.punctuality}
              onChange={(e) => setForm({ ...form, punctuality: e.target.value })}
            >
              <option value="">Skip</option>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{n} ★</option>
              ))}
            </Select>
            <Select
              label="Value (Opt)"
              value={form.valueForMoney}
              onChange={(e) => setForm({ ...form, valueForMoney: e.target.value })}
            >
              <option value="">Skip</option>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{n} ★</option>
              ))}
            </Select>

            {isTourContext ? (
              <>
                <Select
                  label="Tour Experience"
                  value={form.tourExperience}
                  onChange={(e) => setForm({ ...form, tourExperience: e.target.value })}
                >
                  <option value="">Skip</option>
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} ★</option>
                  ))}
                </Select>
                <Select
                  label="Accommodation"
                  value={form.accommodation}
                  onChange={(e) => setForm({ ...form, accommodation: e.target.value })}
                >
                  <option value="">Skip</option>
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} ★</option>
                  ))}
                </Select>
              </>
            ) : (
              <>
                <Select
                  label="Vehicle Condition"
                  value={form.vehicleCondition}
                  onChange={(e) => setForm({ ...form, vehicleCondition: e.target.value })}
                >
                  <option value="">Skip</option>
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} ★</option>
                  ))}
                </Select>
                <Select
                  label="Driver Behavior"
                  value={form.driverBehavior}
                  onChange={(e) => setForm({ ...form, driverBehavior: e.target.value })}
                >
                  <option value="">Skip</option>
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} ★</option>
                  ))}
                </Select>
              </>
            )}
          </div>

          <Input
            label="Headline (Optional)"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Great service and clean vehicle"
          />

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Your Feedback
            </label>
            <textarea
              rows={4}
              required
              minLength={5}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              value={form.comment}
              onChange={(e) => setForm({ ...form, comment: e.target.value })}
              placeholder="Share your experience..."
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : editingReview ? "Update Review" : "Submit Review"}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
