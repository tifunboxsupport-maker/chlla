import { api } from "./api";

export const reviewService = {
  async getEligibleBookings() {
    const { data } = await api.get("/reviews/eligible-bookings");
    return data.data;
  },
  async getMyReviews() {
    const { data } = await api.get("/reviews/my-reviews");
    return data.data;
  },
  async createReview(payload) {
    const { data } = await api.post("/reviews", payload);
    return data.data.review;
  },
  async updateReview(id, payload) {
    const { data } = await api.patch(`/reviews/${id}`, payload);
    return data.data.review;
  },
  async getVehicleReviews(vehicleId, params = {}) {
    const { data } = await api.get(`/vehicles/${vehicleId}/reviews`, { params });
    return data.data;
  },
  async getTourReviews(tourId, params = {}) {
    const { data } = await api.get(`/tours/${tourId}/reviews`, { params });
    return data.data;
  },
};

export default reviewService;
