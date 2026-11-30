import { api } from "./api";

export const customerService = {
  async getDashboard() {
    const { data } = await api.get("/customer/dashboard");
    return data.data;
  },

  // Notifications
  async listNotifications(params = {}) {
    const { data } = await api.get("/customer/notifications", { params });
    return data.data;
  },
  async markNotificationRead(id) {
    const { data } = await api.patch(`/customer/notifications/${id}/read`);
    return data.data.notification;
  },
  async markAllNotificationsRead() {
    const { data } = await api.patch("/customer/notifications/read-all");
    return data.data;
  },

  // Support Tickets
  async listSupportTickets(params = {}) {
    const { data } = await api.get("/customer/support-tickets", { params });
    return data.data;
  },
  async createSupportTicket(payload) {
    const { data } = await api.post("/customer/support-tickets", payload);
    return data.data.ticket;
  },
  async getSupportTicketById(id) {
    const { data } = await api.get(`/customer/support-tickets/${id}`);
    return data.data.ticket;
  },
  async replySupportTicket(id, payload) {
    const { data } = await api.post(
      `/customer/support-tickets/${id}/reply`,
      payload
    );
    return data.data.ticket;
  },

  // Reviews
  async listReviews() {
    const { data } = await api.get("/customer/reviews");
    return data.data;
  },
  async createReview(payload) {
    const { data } = await api.post("/customer/reviews", payload);
    return data.data.review;
  },
  async updateReview(id, payload) {
    const { data } = await api.patch(`/customer/reviews/${id}`, payload);
    return data.data.review;
  },
  async deleteReview(id) {
    const { data } = await api.delete(`/customer/reviews/${id}`);
    return data.data;
  },

  // Wishlist
  async listWishlist() {
    const { data } = await api.get("/customer/wishlist");
    return data.data.items;
  },
  async addWishlistItem(payload) {
    const { data } = await api.post("/customer/wishlist", payload);
    return data.data.item;
  },
  async removeWishlistItem(id) {
    const { data } = await api.delete(`/customer/wishlist/${id}`);
    return data.data;
  },

  // Account deletion request
  async requestAccountDeletion(payload) {
    const { data } = await api.post("/customer/profile/delete-request", payload);
    return data.data;
  },
};

export default customerService;
