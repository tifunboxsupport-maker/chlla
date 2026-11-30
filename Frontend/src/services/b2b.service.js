import { api } from "./api";

export const b2bService = {
  async login(payload) {
    const { data } = await api.post("/b2b/auth/login", payload);
    return data.data;
  },
  async register(payload) {
    const { data } = await api.post("/b2b/auth/register", payload);
    return data.data;
  },
  async getDashboard(params = {}) {
    const { data } = await api.get("/b2b/dashboard", { params });
    return data.data;
  },
  async getProfile() {
    const { data } = await api.get("/b2b/profile");
    return data.data;
  },
  async updateProfile(payload) {
    const { data } = await api.patch("/b2b/profile", payload);
    return data.data;
  },
  async getPricingCatalogue(params = {}) {
    const { data } = await api.get("/b2b/pricing", { params });
    return data.data;
  },
  async calculateQuote(payload) {
    const { data } = await api.post("/b2b/quote", payload);
    return data.data;
  },
  async listBookings(params = {}) {
    const { data } = await api.get("/b2b/bookings", { params });
    return data.data;
  },
  async getBookingDetails(id) {
    const { data } = await api.get(`/b2b/bookings/${id}`);
    return data.data;
  },
  async createVehicleBooking(payload) {
    const { data } = await api.post("/b2b/bookings/vehicle", payload);
    return data.data;
  },
  async createTourBooking(payload) {
    const { data } = await api.post("/b2b/bookings/tour", payload);
    return data.data;
  },
  async cancelBooking(id, reason) {
    const { data } = await api.post(`/b2b/bookings/${id}/cancel`, { reason });
    return data.data;
  },
  async listCommissions(params = {}) {
    const { data } = await api.get("/b2b/commissions", { params });
    return data.data;
  },
  async listPayouts() {
    const { data } = await api.get("/b2b/payouts");
    return data.data;
  },
  async requestPayout(payload) {
    const { data } = await api.post("/b2b/payouts", payload);
    return data.data;
  },
  async listCustomers(params = {}) {
    const { data } = await api.get("/b2b/customers", { params });
    return data.data;
  },
  async createCustomer(payload) {
    const { data } = await api.post("/b2b/customers", payload);
    return data.data;
  },
  async getCustomerDetails(id) {
    const { data } = await api.get(`/b2b/customers/${id}`);
    return data.data;
  },
  async updateCustomer(id, payload) {
    const { data } = await api.patch(`/b2b/customers/${id}`, payload);
    return data.data;
  },
  async listPayments(params = {}) {
    const { data } = await api.get("/b2b/payments", { params });
    return data.data;
  },
  async recordCustomerCollection(bookingId, payload) {
    const { data } = await api.post(`/b2b/payments/${bookingId}/collect`, payload);
    return data.data;
  },
  async requestBookingAssistance(bookingId, message) {
    const { data } = await api.post(`/b2b/bookings/${bookingId}/assistance`, { message });
    return data.data;
  },
  async downloadBookingDocument(bookingId, type = "CONFIRMATION") {
    const res = await api.get(`/b2b/bookings/${bookingId}/document`, {
      params: { type },
      responseType: "blob",
    });
    return res.data;
  },
  async getReports(params = {}) {
    const { data } = await api.get("/b2b/reports", { params });
    return data.data;
  },
  async exportReportsCsv(params = {}) {
    const res = await api.get("/b2b/reports/export", {
      params,
      responseType: "blob",
    });
    return res.data;
  },
};
