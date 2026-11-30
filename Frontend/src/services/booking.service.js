import { api } from "./api";

export const bookingService = {
  async createBooking(payload) {
    const { data } = await api.post("/bookings", payload);
    return data.data;
  },
  async estimateVehicleBooking(payload) {
    const { data } = await api.post("/bookings/vehicle/estimate", payload);
    return data.data.estimate;
  },
  async createVehicleBooking(payload) {
    const { data } = await api.post("/bookings/vehicle", payload);
    return data.data;
  },
  async estimateTourBooking(payload) {
    const { data } = await api.post("/bookings/tour/estimate", payload);
    return data.data.estimate;
  },
  async createTourBooking(payload) {
    const { data } = await api.post("/bookings/tour", payload);
    return data.data;
  },
  async getBookingInvoice(id) {
    const { data } = await api.get(`/bookings/${id}/invoice`);
    return data.data.invoice;
  },
  async getMyBookings(params = {}) {
    const { data } = await api.get("/bookings", { params });
    return data.data;
  },
  async getBookingById(id) {
    const { data } = await api.get(`/bookings/${id}`);
    return data.data.booking;
  },
  async getCancellationEstimate(id) {
    const { data } = await api.get(`/bookings/${id}/cancellation-estimate`);
    return data.data.estimate;
  },
  async cancelBooking(id, reason) {
    const { data } = await api.post(`/bookings/${id}/cancel`, { reason });
    return data.data.booking;
  },
};
