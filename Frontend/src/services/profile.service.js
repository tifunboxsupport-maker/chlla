import { api } from "./api";

export const profileService = {
  async getCustomerProfile() {
    const { data } = await api.get("/profile/customer");
    return data.data.profile;
  },
  async updateCustomerProfile(payload) {
    const { data } = await api.patch("/profile/customer", payload);
    return data.data.profile;
  },
};
