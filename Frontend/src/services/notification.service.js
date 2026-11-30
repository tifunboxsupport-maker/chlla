import { api } from "./api";

export const notificationService = {
  async listNotifications(params = {}) {
    const { data } = await api.get("/notifications", { params });
    return data.data;
  },
  async markRead(id) {
    const { data } = await api.patch(`/notifications/${id}/read`);
    return data.data.notification;
  },
  async markAllRead() {
    const { data } = await api.patch("/notifications/read-all");
    return data.data;
  },
  async getPreferences() {
    const { data } = await api.get("/notifications/preferences");
    return data.data;
  },
  async updatePreferences(payload) {
    const { data } = await api.patch("/notifications/preferences", payload);
    return data.data;
  },
  async registerFcmToken(payload) {
    const { data } = await api.post("/notifications/fcm-token", payload);
    return data.data.deviceToken;
  },
  async unregisterFcmToken(token) {
    const { data } = await api.delete("/notifications/fcm-token", {
      data: { token },
    });
    return data.data;
  },
};

export default notificationService;
