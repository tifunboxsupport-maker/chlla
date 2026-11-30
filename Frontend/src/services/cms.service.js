import { api } from "./api";

export const cmsService = {
  async getSiteConfig() {
    const { data } = await api.get("/cms/site-config");
    return data.data;
  },
  async getPageBySlug(slug) {
    const { data } = await api.get(`/cms/pages/${slug}`);
    return data.data.page;
  },
  async listDestinations() {
    const { data } = await api.get("/destinations");
    return data.data.destinations;
  },
  async getDestinationBySlug(slug) {
    const { data } = await api.get(`/destinations/${slug}`);
    return data.data;
  },
  async submitEnquiry(payload) {
    const { data } = await api.post("/leads/enquiry", payload);
    return data.data.enquiry;
  },
  trackEvent(eventType, pagePath = window.location.pathname, label = "") {
    api
      .post("/leads/track", { eventType, pagePath, label })
      .catch(() => {});
  },
};

export default cmsService;
