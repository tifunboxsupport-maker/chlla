import { api } from "./api";

export const tourService = {
  async listPublicTours(params = {}) {
    const { data } = await api.get("/tours", { params });
    return data.data;
  },
  async searchPublicTours(payload = {}) {
    const { data } = await api.post("/tours/search", payload);
    return data.data;
  },
  async getTourBySlug(slug) {
    const { data } = await api.get(`/tours/${slug}`);
    return data.data.tour;
  },
  async getTourDepartures(tourId) {
    const { data } = await api.get(`/tours/${tourId}/departures`);
    return data.data.departures;
  },
  async getTourCustomization(tourId) {
    const { data } = await api.get(`/tours/${tourId}/customization`);
    return data.data.customization;
  },
  async calculateTourPrice(payload) {
    const { data } = await api.post("/tours/calculate-price", payload);
    return data.data;
  },
  async createEnquiry(payload) {
    const { data } = await api.post("/tour-enquiries", payload);
    return data.data.enquiry;
  },
};

export default tourService;
