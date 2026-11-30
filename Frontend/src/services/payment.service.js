import { api } from "./api";

export const paymentService = {
  async createOrder(payload) {
    const { data } = await api.post("/payments/create-order", payload);
    return data.data;
  },
  async verifyPayment(payload) {
    const { data } = await api.post("/payments/verify", payload);
    return data.data;
  },
  async reportFailure(payload) {
    const { data } = await api.post("/payments/failure", payload);
    return data.data;
  },
  async getBookingPayments(bookingId) {
    const { data } = await api.get(`/payments/booking/${bookingId}`);
    return data.data.payments;
  },
  async getMyPayments(params = {}) {
    const { data } = await api.get("/payments/my", { params });
    return data.data;
  },
  async getMyRefunds(params = {}) {
    const { data } = await api.get("/refunds/my", { params });
    return data.data;
  },
  async requestRefund(bookingId, payload) {
    const { data } = await api.post(`/bookings/${bookingId}/refund-request`, payload);
    return data.data.refund;
  },
};
