import { api } from "./api";

export const pricingService = {
  async estimateFare(payload) {
    const { data } = await api.post("/pricing/estimate", payload);
    return data.data;
  },
};
