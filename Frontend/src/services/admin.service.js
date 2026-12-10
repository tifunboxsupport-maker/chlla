import { api } from "./api";

export const adminService = {
  // Dashboard
  async getDashboardOverview() {
    const { data } = await api.get("/admin/dashboard/overview");
    return data.data;
  },
  async getRecentActivity(limit = 15) {
    const { data } = await api.get("/admin/dashboard/recent-activity", {
      params: { limit },
    });
    return data.data.activities;
  },

  // Bookings
  async getBookingStats() {
    const { data } = await api.get("/admin/bookings/stats");
    return data.data.stats;
  },
  async listBookings(params = {}) {
    const { data } = await api.get("/admin/bookings", { params });
    return data.data;
  },
  async resendBookingNotification(id) {
    const { data } = await api.post(`/admin/bookings/${id}/resend-notification`);
    return data.data.notification;
  },
  async getBookingById(id) {
    const { data } = await api.get(`/admin/bookings/${id}`);
    return data.data.booking;
  },
  async updateBookingStatus(id, payload) {
    const { data } = await api.patch(`/admin/bookings/${id}/status`, payload);
    return data.data.booking;
  },
  async assignBookingVehicle(id, payload) {
    const { data } = await api.patch(
      `/admin/bookings/${id}/assign-vehicle`,
      payload
    );
    return data.data.booking;
  },
  async assignBookingDriver(id, payload) {
    const { data } = await api.patch(
      `/admin/bookings/${id}/assign-driver`,
      payload
    );
    return data.data.booking;
  },
  async unassignBookingDriver(id) {
    const { data } = await api.delete(`/admin/bookings/${id}/assign-driver`);
    return data.data.booking;
  },
  async getEligibleAssignments(id) {
    const { data } = await api.get(`/admin/bookings/${id}/eligible-assignments`);
    return data.data;
  },
  async getFleetExpiryAlerts(days = 30) {
    const { data } = await api.get("/admin/fleet/expiry-alerts", { params: { days } });
    return data.data;
  },
  async getFleetCalendar(params = {}) {
    const { data } = await api.get("/admin/fleet/calendar", { params });
    return data.data;
  },
  async createDriver(payload) {
    const { data } = await api.post("/admin/drivers", payload);
    return data.data.driver;
  },
  async extendBookingHold(id, payload) {
    const { data } = await api.post(`/admin/bookings/${id}/extend-hold`, payload);
    return data.data.booking;
  },
  async expireStaleHolds() {
    const { data } = await api.post("/admin/bookings/expire-holds");
    return data.data;
  },
  async addBookingNote(id, note) {
    const { data } = await api.post(`/admin/bookings/${id}/internal-note`, {
      note,
    });
    return data.data.internalNotes;
  },

  // Fleet & Vehicles
  async listVehicleCategories() {
    const { data } = await api.get("/admin/vehicle-categories");
    return data.data.categories;
  },
  async createVehicleCategory(payload) {
    const { data } = await api.post("/admin/vehicle-categories", payload);
    return data.data.category;
  },
  async updateVehicleCategory(id, payload) {
    const { data } = await api.patch(`/admin/vehicle-categories/${id}`, payload);
    return data.data.category;
  },
  async listVehicles(params = {}) {
    const { data } = await api.get("/admin/vehicles", { params });
    return data.data;
  },
  async verifyVehicle(id, payload) {
    const { data } = await api.patch(`/admin/vehicles/${id}/verification`, payload);
    return data.data.vehicle;
  },
  async updateVehicleStatus(id, operationalStatus) {
    const { data } = await api.patch(`/admin/vehicles/${id}/status`, {
      operationalStatus,
    });
    return data.data.vehicle;
  },
  async listVehicleAvailability(params = {}) {
    const { data } = await api.get("/admin/vehicle-availability", { params });
    return data.data;
  },
  async createVehicleBlock(payload) {
    const { data } = await api.post("/admin/vehicle-availability/block", payload);
    return data.data.block;
  },
  async listVehiclePricing(params = {}) {
    const { data } = await api.get("/admin/vehicle-pricing", { params });
    return data.data;
  },

  // Drivers & Suppliers
  async listDrivers(params = {}) {
    const { data } = await api.get("/admin/drivers", { params });
    return data.data;
  },
  async verifyDriver(id, payload) {
    const { data } = await api.patch(`/admin/drivers/${id}/verification`, payload);
    return data.data.driver;
  },
  async listSuppliers(params = {}) {
    const { data } = await api.get("/admin/suppliers", { params });
    return data.data;
  },
  async verifySupplier(id, payload) {
    const { data } = await api.patch(`/admin/suppliers/${id}/verification`, payload);
    return data.data.supplier;
  },

  // Hotels
  async listHotels(params = {}) {
    const { data } = await api.get("/admin/hotels", { params });
    return data.data;
  },
  async getHotelById(id) {
    const { data } = await api.get(`/admin/hotels/${id}`);
    return data.data;
  },
  async updateHotelStatus(id, payload) {
    const { data } = await api.patch(`/admin/hotels/${id}/status`, payload);
    return data.data.hotel;
  },
  async getHotelInventory(id, params = {}) {
    const { data } = await api.get(`/admin/hotels/${id}/inventory`, { params });
    return data.data.records;
  },
  async upsertHotelInventory(id, payload) {
    const { data } = await api.post(`/admin/hotels/${id}/inventory`, payload);
    return data.data.records;
  },

  // Tours, Destinations & Enquiries
  async listTours(params = {}) {
    const { data } = await api.get("/admin/tours", { params });
    return data.data;
  },
  async createTour(payload) {
    const { data } = await api.post("/admin/tours", payload);
    return data.data.tour;
  },
  async updateTour(id, payload) {
    const { data } = await api.patch(`/admin/tours/${id}`, payload);
    return data.data.tour;
  },
  async deleteTour(id) {
    const { data } = await api.delete(`/admin/tours/${id}`);
    return data.data;
  },
  async listTourCategories() {
    const { data } = await api.get("/admin/tour-categories");
    return data.data;
  },
  async uploadImage(file, folder = "general") {
    const formData = new FormData();
    formData.append("image", file);
    formData.append("folder", folder);
    const { data } = await api.post("/uploads/image", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data.data;
  },
  async updateTourStatus(id, payload) {
    const { data } = await api.patch(`/admin/tours/${id}/status`, payload);
    return data.data.tour;
  },
  async listDestinations(params = {}) {
    const { data } = await api.get("/admin/destinations", { params });
    return data.data;
  },
  async createDestination(payload) {
    const { data } = await api.post("/admin/destinations", payload);
    return data.data.destination;
  },
  async listEnquiries(params = {}) {
    const { data } = await api.get("/admin/tour-enquiries", { params });
    return data.data;
  },
  async updateEnquiry(id, payload) {
    const { data } = await api.patch(`/admin/tour-enquiries/${id}`, payload);
    return data.data.enquiry;
  },
  async listTourDepartures(params = {}) {
    const { data } = await api.get("/admin/tour-departures", { params });
    return data.data;
  },
  async createTourDeparture(payload) {
    const { data } = await api.post("/admin/tour-departures", payload);
    return data.data.departure;
  },
  async updateTourDeparture(id, payload) {
    const { data } = await api.patch(`/admin/tour-departures/${id}`, payload);
    return data.data.departure;
  },
  async duplicateTourDeparture(id, payload = {}) {
    const { data } = await api.post(`/admin/tour-departures/${id}/duplicate`, payload);
    return data.data.departure;
  },
  async getDepartureBookings(id) {
    const { data } = await api.get(`/admin/tour-departures/${id}/bookings`);
    return data.data;
  },
  async listAccommodations(params = {}) {
    const { data } = await api.get("/admin/accommodations", { params });
    return data.data;
  },
  async addTourAccommodation(tourPackageId, payload) {
    const { data } = await api.post(`/admin/tour-packages/${tourPackageId}/accommodations`, payload);
    return data.data.accommodation;
  },
  async deleteTourAccommodation(id) {
    const { data } = await api.delete(`/admin/accommodations/${id}`);
    return data.data;
  },
  async listRoomInventory(params = {}) {
    const { data } = await api.get("/admin/room-inventory", { params });
    return data.data;
  },
  async getTourReports() {
    const { data } = await api.get("/admin/tour-reports");
    return data.data;
  },

  // Tour Customization: Sightseeing, Accommodation/Room Categories, Add-ons & Itinerary
  async listSightseeing(params = {}) {
    const { data } = await api.get("/admin/sightseeing", { params });
    return data.data;
  },
  async createSightseeing(payload) {
    const { data } = await api.post("/admin/sightseeing", payload);
    return data.data.location;
  },
  async updateSightseeing(id, payload) {
    const { data } = await api.patch(`/admin/sightseeing/${id}`, payload);
    return data.data.location;
  },
  async deleteSightseeing(id) {
    const { data } = await api.delete(`/admin/sightseeing/${id}`);
    return data.data;
  },
  async listAccommodationCategories() {
    const { data } = await api.get("/admin/accommodation-categories");
    return data.data.categories;
  },
  async createAccommodationCategory(payload) {
    const { data } = await api.post("/admin/accommodation-categories", payload);
    return data.data.category;
  },
  async updateAccommodationCategory(id, payload) {
    const { data } = await api.patch(`/admin/accommodation-categories/${id}`, payload);
    return data.data.category;
  },
  async deleteAccommodationCategory(id) {
    const { data } = await api.delete(`/admin/accommodation-categories/${id}`);
    return data.data;
  },
  async listRoomCategories() {
    const { data } = await api.get("/admin/room-categories");
    return data.data.rooms;
  },
  async createRoomCategory(payload) {
    const { data } = await api.post("/admin/room-categories", payload);
    return data.data.room;
  },
  async updateRoomCategory(id, payload) {
    const { data } = await api.patch(`/admin/room-categories/${id}`, payload);
    return data.data.room;
  },
  async deleteRoomCategory(id) {
    const { data } = await api.delete(`/admin/room-categories/${id}`);
    return data.data;
  },
  async listAddonCategories() {
    const { data } = await api.get("/admin/tour-addon-categories");
    return data.data.categories;
  },
  async createAddonCategory(payload) {
    const { data } = await api.post("/admin/tour-addon-categories", payload);
    return data.data.category;
  },
  async updateAddonCategory(id, payload) {
    const { data } = await api.patch(`/admin/tour-addon-categories/${id}`, payload);
    return data.data.category;
  },
  async deleteAddonCategory(id) {
    const { data } = await api.delete(`/admin/tour-addon-categories/${id}`);
    return data.data;
  },
  async listTourAddons(params = {}) {
    const { data } = await api.get("/admin/tour-addons", { params });
    return data.data.addons;
  },
  async createTourAddon(payload) {
    const { data } = await api.post("/admin/tour-addons", payload);
    return data.data.addon;
  },
  async updateTourAddon(id, payload) {
    const { data } = await api.patch(`/admin/tour-addons/${id}`, payload);
    return data.data.addon;
  },
  async deleteTourAddon(id) {
    const { data } = await api.delete(`/admin/tour-addons/${id}`);
    return data.data;
  },
  async updateTourAccommodationOptions(tourId, payload) {
    const { data } = await api.put(`/admin/tours/${tourId}/accommodation-options`, payload);
    return data.data.tour;
  },
  async updateTourStructuredItinerary(tourId, itinerary) {
    const { data } = await api.put(`/admin/tours/${tourId}/itinerary`, { itinerary });
    return data.data.tour;
  },

  // Customers & B2B
  async listCustomers(params = {}) {
    const { data } = await api.get("/admin/customers", { params });
    return data.data;
  },
  async listB2BAccounts(params = {}) {
    const { data } = await api.get("/admin/b2b-accounts", { params });
    return data.data;
  },
  async updateB2BAccount(id, payload) {
    const { data } = await api.patch(`/admin/b2b-accounts/${id}`, payload);
    return data.data.account;
  },
  async verifyB2BAccount(id, payload) {
    const { data } = await api.patch(
      `/admin/b2b-accounts/${id}/verification`,
      payload
    );
    return data.data.account;
  },

  // Payments & Refunds
  async listPayments(params = {}) {
    const { data } = await api.get("/admin/payments", { params });
    return data.data;
  },
  async listRefunds(params = {}) {
    const { data } = await api.get("/admin/refunds", { params });
    return data.data;
  },
  async approveRefund(id, remarks = "") {
    const { data } = await api.patch(`/admin/refunds/${id}/approve`, { remarks });
    return data.data.refund;
  },
  async rejectRefund(id, remarks = "") {
    const { data } = await api.patch(`/admin/refunds/${id}/reject`, { remarks });
    return data.data.refund;
  },
  async processRefund(id, remarks = "") {
    const { data } = await api.post(`/admin/refunds/${id}/process`, { remarks });
    return data.data.refund;
  },

  // Staff, Roles, Permissions & Logs
  async listUsers(params = {}) {
    const { data } = await api.get("/admin/users", { params });
    return data.data;
  },
  async createUser(payload) {
    const { data } = await api.post("/admin/users", payload);
    return data.data.user;
  },
  async blockUser(id, blocked) {
    const { data } = await api.patch(`/admin/users/${id}/block`, { blocked });
    return data.data.user;
  },
  async updateUserRoles(id, roleNames) {
    const { data } = await api.patch(`/admin/users/${id}/roles`, { roleNames });
    return data.data.user;
  },
  async listRoles() {
    const { data } = await api.get("/admin/roles");
    return data.data.roles;
  },
  async createRole(payload) {
    const { data } = await api.post("/admin/roles", payload);
    return data.data.role;
  },
  async listPermissions() {
    const { data } = await api.get("/admin/permissions");
    return data.data;
  },
  async listActivityLogs(params = {}) {
    const { data } = await api.get("/admin/activity-logs", { params });
    return data.data;
  },

  // Support Tickets
  async listSupportTickets(params = {}) {
    const { data } = await api.get("/admin/support-tickets", { params });
    return data.data;
  },
  async getSupportTicketById(id) {
    const { data } = await api.get(`/admin/support-tickets/${id}`);
    return data.data.ticket;
  },
  async updateSupportTicket(id, payload) {
    const { data } = await api.patch(`/admin/support-tickets/${id}`, payload);
    return data.data.ticket;
  },
  async replySupportTicket(id, payload) {
    const { data } = await api.post(`/admin/support-tickets/${id}/reply`, payload);
    return data.data.ticket;
  },

  // B2B Management (Agents, Pricing, Bookings, Commissions, Payouts)
  async listAdminB2BAgents(params = {}) {
    const { data } = await api.get("/admin/b2b/agents", { params });
    return data.data;
  },
  async updateAdminB2BAgentConfig(id, payload) {
    const { data } = await api.patch(`/admin/b2b/agents/${id}/config`, payload);
    return data.data.account;
  },
  async listAdminB2BPricing(params = {}) {
    const { data } = await api.get("/admin/b2b/pricing", { params });
    return data.data;
  },
  async createAdminB2BPricing(payload) {
    const { data } = await api.post("/admin/b2b/pricing", payload);
    return data.data.rule;
  },
  async updateAdminB2BPricing(id, payload) {
    const { data } = await api.patch(`/admin/b2b/pricing/${id}`, payload);
    return data.data.rule;
  },
  async deleteAdminB2BPricing(id) {
    const { data } = await api.delete(`/admin/b2b/pricing/${id}`);
    return data.data;
  },
  async listAdminB2BBookings(params = {}) {
    const { data } = await api.get("/admin/b2b/bookings", { params });
    return data.data;
  },
  async listAdminB2BCommissions(params = {}) {
    const { data } = await api.get("/admin/b2b/commissions", { params });
    return data.data;
  },
  async updateAdminB2BCommission(id, payload) {
    const { data } = await api.patch(`/admin/b2b/commissions/${id}`, payload);
    return data.data.commission;
  },
  async listAdminB2BPayouts(params = {}) {
    const { data } = await api.get("/admin/b2b/payouts", { params });
    return data.data;
  },
  async processAdminB2BPayout(id, payload) {
    const { data } = await api.patch(`/admin/b2b/payouts/${id}`, payload);
    return data.data.payout;
  },
  async addSupportTicketNote(id, note) {
    const { data } = await api.post(`/admin/support-tickets/${id}/notes`, { note });
    return data.data.internalNotes;
  },

  // Notifications & Communication Center
  async listAdminNotifications(params = {}) {
    const { data } = await api.get("/admin/notifications", { params });
    return data.data;
  },
  async sendNotification(payload) {
    const { data } = await api.post("/admin/notifications/send", payload);
    return data.data.notification;
  },
  async bulkSendNotification(payload) {
    const { data } = await api.post("/admin/notifications/bulk-send", payload);
    return data.data;
  },
  async retryNotification(id) {
    const { data } = await api.post(`/admin/notifications/${id}/retry`);
    return data.data.notification;
  },
  async listNotificationTemplates() {
    const { data } = await api.get("/admin/notification-templates");
    return data.data.templates;
  },
  async createNotificationTemplate(payload) {
    const { data } = await api.post("/admin/notification-templates", payload);
    return data.data.template;
  },
  async updateNotificationTemplate(id, payload) {
    const { data } = await api.patch(`/admin/notification-templates/${id}`, payload);
    return data.data.template;
  },
  async getCommunicationStats() {
    const { data } = await api.get("/admin/communication-stats");
    return data.data;
  },

  // Coupons, Campaigns & Promotions
  async listCoupons(params = {}) {
    const { data } = await api.get("/admin/coupons", { params });
    return data.data.coupons;
  },
  async createCoupon(payload) {
    const { data } = await api.post("/admin/coupons", payload);
    return data.data.coupon;
  },
  async updateCoupon(id, payload) {
    const { data } = await api.patch(`/admin/coupons/${id}`, payload);
    return data.data.coupon;
  },
  async deleteCoupon(id) {
    const { data } = await api.delete(`/admin/coupons/${id}`);
    return data.data;
  },
  async getCouponRedemptions(id) {
    const { data } = await api.get(`/admin/coupons/${id}/redemptions`);
    return data.data.redemptions;
  },
  async listCampaigns() {
    const { data } = await api.get("/admin/campaigns");
    return data.data.campaigns;
  },
  async createCampaign(payload) {
    const { data } = await api.post("/admin/campaigns", payload);
    return data.data.campaign;
  },
  async updateCampaign(id, payload) {
    const { data } = await api.patch(`/admin/campaigns/${id}`, payload);
    return data.data.campaign;
  },
  async broadcastCampaign(id) {
    const { data } = await api.post(`/admin/campaigns/${id}/broadcast`);
    return data.data;
  },
  async getPromotionStats() {
    const { data } = await api.get("/admin/promotions/stats");
    return data.data;
  },

  // Reviews & Feedback Moderation
  async listReviews(params = {}) {
    const { data } = await api.get("/admin/reviews", { params });
    return data.data;
  },
  async getReviewStats() {
    const { data } = await api.get("/admin/reviews/stats");
    return data.data;
  },
  async getReviewById(id) {
    const { data } = await api.get(`/admin/reviews/${id}`);
    return data.data.review;
  },
  async moderateReview(id, payload) {
    const { data } = await api.patch(`/admin/reviews/${id}/moderation`, payload);
    return data.data.review;
  },
  async respondToReview(id, payload) {
    const { data } = await api.post(`/admin/reviews/${id}/respond`, payload);
    return data.data.review;
  },

  // CMS, SEO, GBP & Leads
  async getSeoDashboardStats() {
    const { data } = await api.get("/admin/cms/seo-dashboard");
    return data.data;
  },
  async listCmsPages(params = {}) {
    const { data } = await api.get("/admin/cms/pages", { params });
    return data.data.pages;
  },
  async createCmsPage(payload) {
    const { data } = await api.post("/admin/cms/pages", payload);
    return data.data.page;
  },
  async updateCmsPage(id, payload) {
    const { data } = await api.patch(`/admin/cms/pages/${id}`, payload);
    return data.data.page;
  },
  async updateCmsPageStatus(id, payload) {
    const { data } = await api.patch(`/admin/cms/pages/${id}/status`, payload);
    return data.data.page;
  },
  async listCmsFaqs() {
    const { data } = await api.get("/admin/cms/faqs");
    return data.data.faqs;
  },
  async createCmsFaq(payload) {
    const { data } = await api.post("/admin/cms/faqs", payload);
    return data.data.faq;
  },
  async updateCmsFaq(id, payload) {
    const { data } = await api.patch(`/admin/cms/faqs/${id}`, payload);
    return data.data.faq;
  },
  async deleteCmsFaq(id) {
    const { data } = await api.delete(`/admin/cms/faqs/${id}`);
    return data.data;
  },
  async listCmsDestinations() {
    const { data } = await api.get("/admin/cms/destinations");
    return data.data.destinations;
  },
  async createCmsDestination(payload) {
    const { data } = await api.post("/admin/cms/destinations", payload);
    return data.data.destination;
  },
  async updateCmsDestination(id, payload) {
    const { data } = await api.patch(`/admin/cms/destinations/${id}`, payload);
    return data.data.destination;
  },
  async getSiteSettings() {
    const { data } = await api.get("/admin/cms/settings");
    return data.data.settings;
  },
  async updateSiteSettings(payload) {
    const { data } = await api.patch("/admin/cms/settings", payload);
    return data.data.settings;
  },
  async listAdminLeads(params = {}) {
    const { data } = await api.get("/admin/cms/leads", { params });
    return data.data;
  },
  async updateAdminLead(id, payload) {
    const { data } = await api.patch(`/admin/cms/leads/${id}`, payload);
    return data.data.lead;
  },

  // Business Analytics & Reports
  async getAnalyticsOverview(params = {}) {
    const { data } = await api.get("/admin/analytics/overview", { params });
    return data.data;
  },
  async getAnalyticsRevenue(params = {}) {
    const { data } = await api.get("/admin/analytics/revenue", { params });
    return data.data;
  },
  async getAnalyticsVehicles(params = {}) {
    const { data } = await api.get("/admin/analytics/vehicles", { params });
    return data.data;
  },
  async getAnalyticsTours(params = {}) {
    const { data } = await api.get("/admin/analytics/tours", { params });
    return data.data;
  },
  async getAnalyticsCustomers(params = {}) {
    const { data } = await api.get("/admin/analytics/customers", { params });
    return data.data;
  },
  async getAnalyticsMarketing(params = {}) {
    const { data } = await api.get("/admin/analytics/marketing", { params });
    return data.data;
  },
  async getAnalyticsReviews(params = {}) {
    const { data } = await api.get("/admin/analytics/reviews", { params });
    return data.data;
  },
  async getPaginatedReport(type, params = {}) {
    const { data } = await api.get(`/admin/reports/${type}`, { params });
    return data.data;
  },
  async downloadReportExport(params = {}) {
    const res = await api.get("/admin/reports/export", {
      params,
      responseType: "blob",
    });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute(
      "download",
      `${params.reportType || "report"}-report.${params.format || "csv"}`
    );
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
  async listAdminB2BCustomers(params = {}) {
    const { data } = await api.get("/admin/b2b/customers", { params });
    return data.data;
  },
  async listAdminB2BPayments(params = {}) {
    const { data } = await api.get("/admin/b2b/payments", { params });
    return data.data;
  },
  async settleAdminB2BPayment(id, payload) {
    const { data } = await api.patch(`/admin/b2b/payments/${id}/settle`, payload);
    return data.data;
  },
  async getAdminB2BReports(params = {}) {
    const { data } = await api.get("/admin/b2b/reports", { params });
    return data.data;
  },
  async sendAdminB2BAnnouncement(payload) {
    const { data } = await api.post("/admin/b2b/announcements", payload);
    return data.data;
  },
  async updateVehicleB2BCommission(vehicleId, payload) {
    const { data } = await api.patch(`/admin/b2b/vehicles/${vehicleId}/commission`, payload);
    return data.data;
  },
  // CRM Leads, Follow-ups & Sales Reports
  async listCrmLeads(params = {}) {
    const { data } = await api.get("/admin/crm/leads", { params });
    return data.data;
  },
  async createCrmLead(payload) {
    const { data } = await api.post("/admin/crm/leads", payload);
    return data.data.lead;
  },
  async updateCrmLead(id, payload) {
    const { data } = await api.patch(`/admin/crm/leads/${id}`, payload);
    return data.data.lead;
  },
  async getCrmReports(params = {}) {
    const { data } = await api.get("/admin/crm/reports", { params });
    return data.data;
  },
};

export default adminService;
