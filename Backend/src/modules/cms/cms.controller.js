import { ApiResponse } from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as cmsService from "./cms.service.js";

// ==================== PUBLIC ====================

export const getPublicSiteConfig = asyncHandler(async (_req, res) => {
  const data = await cmsService.getPublicSiteConfig();
  res.status(200).json(new ApiResponse(200, data, "Site config fetched"));
});

export const getPublicPageBySlug = asyncHandler(async (req, res) => {
  const page = await cmsService.getPublicPageBySlug(req.params.slug);
  res.status(200).json(new ApiResponse(200, { page }, "CMS page fetched"));
});

export const listPublicDestinations = asyncHandler(async (_req, res) => {
  const destinations = await cmsService.listPublicDestinations();
  res.status(200).json(new ApiResponse(200, { destinations }, "Destinations fetched"));
});

export const getPublicDestinationBySlug = asyncHandler(async (req, res) => {
  const data = await cmsService.getPublicDestinationBySlug(req.params.slug);
  res.status(200).json(new ApiResponse(200, data, "Destination fetched"));
});

export const getSitemapXml = asyncHandler(async (_req, res) => {
  const { xml } = await cmsService.generateSitemapXml();
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.status(200).send(xml);
});

export const getRobotsTxt = asyncHandler(async (_req, res) => {
  const txt = await cmsService.generateRobotsTxt();
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.status(200).send(txt);
});

export const createLeadEnquiry = asyncHandler(async (req, res) => {
  const enquiry = await cmsService.createLeadEnquiry(req.body, req.ip || "");
  res
    .status(201)
    .json(new ApiResponse(201, { enquiry }, "Enquiry submitted successfully"));
});

export const trackLeadEvent = asyncHandler(async (req, res) => {
  await cmsService.trackLeadEvent(req.body);
  res.status(201).json(new ApiResponse(201, { tracked: true }, "Event tracked"));
});

// ==================== ADMIN ====================

export const getSeoDashboardStats = asyncHandler(async (_req, res) => {
  const stats = await cmsService.getSeoDashboardStats();
  res.status(200).json(new ApiResponse(200, stats, "SEO dashboard stats fetched"));
});

export const listAdminPages = asyncHandler(async (req, res) => {
  const pages = await cmsService.listAdminPages(req.query);
  res.status(200).json(new ApiResponse(200, { pages }, "CMS pages fetched"));
});

export const createAdminPage = asyncHandler(async (req, res) => {
  const page = await cmsService.createAdminPage(req.user, req.body);
  res.status(201).json(new ApiResponse(201, { page }, "CMS page created"));
});

export const updateAdminPage = asyncHandler(async (req, res) => {
  const page = await cmsService.updateAdminPage(req.user, req.params.id, req.body);
  res.status(200).json(new ApiResponse(200, { page }, "CMS page updated"));
});

export const updateAdminPageStatus = asyncHandler(async (req, res) => {
  const page = await cmsService.updateAdminPageStatus(req.user, req.params.id, req.body);
  res.status(200).json(new ApiResponse(200, { page }, "CMS page status updated"));
});

export const listAdminFaqs = asyncHandler(async (_req, res) => {
  const faqs = await cmsService.listAdminFaqs();
  res.status(200).json(new ApiResponse(200, { faqs }, "FAQs fetched"));
});

export const createAdminFaq = asyncHandler(async (req, res) => {
  const faq = await cmsService.createAdminFaq(req.user, req.body);
  res.status(201).json(new ApiResponse(201, { faq }, "FAQ created"));
});

export const updateAdminFaq = asyncHandler(async (req, res) => {
  const faq = await cmsService.updateAdminFaq(req.user, req.params.id, req.body);
  res.status(200).json(new ApiResponse(200, { faq }, "FAQ updated"));
});

export const deleteAdminFaq = asyncHandler(async (req, res) => {
  const data = await cmsService.deleteAdminFaq(req.user, req.params.id);
  res.status(200).json(new ApiResponse(200, data, "FAQ deleted"));
});

export const listAdminDestinations = asyncHandler(async (_req, res) => {
  const destinations = await cmsService.listAdminDestinations();
  res.status(200).json(new ApiResponse(200, { destinations }, "Destinations fetched"));
});

export const createAdminDestination = asyncHandler(async (req, res) => {
  const destination = await cmsService.upsertAdminDestination(req.user, req.body);
  res.status(201).json(new ApiResponse(201, { destination }, "Destination created"));
});

export const updateAdminDestination = asyncHandler(async (req, res) => {
  const destination = await cmsService.upsertAdminDestination(
    req.user,
    req.body,
    req.params.id
  );
  res.status(200).json(new ApiResponse(200, { destination }, "Destination updated"));
});

export const getAdminSiteSettings = asyncHandler(async (_req, res) => {
  const settings = await cmsService.getAdminSiteSettings();
  res.status(200).json(new ApiResponse(200, { settings }, "Site settings fetched"));
});

export const updateAdminSiteSettings = asyncHandler(async (req, res) => {
  const settings = await cmsService.updateAdminSiteSettings(req.user, req.body);
  res.status(200).json(new ApiResponse(200, { settings }, "Site settings updated"));
});

export const listAdminLeads = asyncHandler(async (req, res) => {
  const data = await cmsService.listAdminLeads(req.query);
  res.status(200).json(new ApiResponse(200, data, "Leads fetched"));
});

export const updateAdminLeadStatus = asyncHandler(async (req, res) => {
  const lead = await cmsService.updateAdminLeadStatus(req.user, req.params.id, req.body);
  res.status(200).json(new ApiResponse(200, { lead }, "Lead updated"));
});
