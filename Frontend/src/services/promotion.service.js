import { api } from "./api";

export const promotionService = {
  async listPublicPromotions() {
    const { data } = await api.get("/promotions");
    return data.data;
  },
  async listEligiblePromotions(params = {}) {
    const { data } = await api.get("/promotions/eligible", { params });
    return data.data.coupons;
  },
  async validateCoupon(payload) {
    const { data } = await api.post("/coupons/validate", payload);
    return data.data.coupon;
  },
};

export default promotionService;
