import { api } from "./api";

export const vehicleService = {
  async getCategories() {
    const { data } = await api.get("/vehicle-categories");
    return data.data.categories;
  },
  async searchVehicles(params) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, v]) => v !== undefined && v !== null && v !== ""
      )
    );
    const { data } = await api.get("/vehicles/search", { params: cleanParams });
    return data.data;
  },
  async listPublicVehicles(params = {}) {
    const { data } = await api.get("/vehicles", { params });
    return data.data;
  },
  async getVehicleById(id) {
    const { data } = await api.get(`/vehicles/${id}`);
    return data.data.vehicle;
  },
  async getVehicleAvailability(id, params = {}) {
    const { data } = await api.get(`/vehicles/${id}/availability`, { params });
    return data.data;
  },
  async checkAvailability(payload) {
    const { data } = await api.post("/vehicles/check-availability", payload);
    return data.data;
  },
};
