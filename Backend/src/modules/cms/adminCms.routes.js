import { Router } from "express";
import { requirePermission } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as cmsController from "./cms.controller.js";
import {
  idParamSchema,
  updateLeadEnquirySchema,
  updatePageStatusSchema,
  updateSiteSettingsSchema,
  upsertCmsPageSchema,
  upsertDestinationSchema,
  upsertFaqSchema,
} from "./cms.validator.js";

const adminCmsRouter = Router();

adminCmsRouter.get(
  "/cms/seo-dashboard",
  requirePermission("marketing.manage", "settings.manage"),
  cmsController.getSeoDashboardStats
);

adminCmsRouter.get(
  "/cms/pages",
  requirePermission("marketing.manage", "settings.manage"),
  cmsController.listAdminPages
);
adminCmsRouter.post(
  "/cms/pages",
  requirePermission("marketing.manage", "settings.manage"),
  validate({ body: upsertCmsPageSchema }),
  cmsController.createAdminPage
);
adminCmsRouter.patch(
  "/cms/pages/:id",
  requirePermission("marketing.manage", "settings.manage"),
  validate({ params: idParamSchema, body: upsertCmsPageSchema.partial() }),
  cmsController.updateAdminPage
);
adminCmsRouter.patch(
  "/cms/pages/:id/status",
  requirePermission("marketing.manage", "settings.manage"),
  validate({ params: idParamSchema, body: updatePageStatusSchema }),
  cmsController.updateAdminPageStatus
);

adminCmsRouter.get(
  "/cms/faqs",
  requirePermission("marketing.manage", "settings.manage"),
  cmsController.listAdminFaqs
);
adminCmsRouter.post(
  "/cms/faqs",
  requirePermission("marketing.manage", "settings.manage"),
  validate({ body: upsertFaqSchema }),
  cmsController.createAdminFaq
);
adminCmsRouter.patch(
  "/cms/faqs/:id",
  requirePermission("marketing.manage", "settings.manage"),
  validate({ params: idParamSchema, body: upsertFaqSchema.partial() }),
  cmsController.updateAdminFaq
);
adminCmsRouter.delete(
  "/cms/faqs/:id",
  requirePermission("marketing.manage", "settings.manage"),
  validate({ params: idParamSchema }),
  cmsController.deleteAdminFaq
);

adminCmsRouter.get(
  "/cms/destinations",
  requirePermission("marketing.manage", "settings.manage"),
  cmsController.listAdminDestinations
);
adminCmsRouter.post(
  "/cms/destinations",
  requirePermission("marketing.manage", "settings.manage"),
  validate({ body: upsertDestinationSchema }),
  cmsController.createAdminDestination
);
adminCmsRouter.patch(
  "/cms/destinations/:id",
  requirePermission("marketing.manage", "settings.manage"),
  validate({ params: idParamSchema, body: upsertDestinationSchema.partial() }),
  cmsController.updateAdminDestination
);

adminCmsRouter.get(
  "/cms/settings",
  requirePermission("marketing.manage", "settings.manage"),
  cmsController.getAdminSiteSettings
);
adminCmsRouter.patch(
  "/cms/settings",
  requirePermission("marketing.manage", "settings.manage"),
  validate({ body: updateSiteSettingsSchema }),
  cmsController.updateAdminSiteSettings
);

adminCmsRouter.get(
  "/cms/leads",
  requirePermission("marketing.manage", "settings.manage"),
  cmsController.listAdminLeads
);
adminCmsRouter.patch(
  "/cms/leads/:id",
  requirePermission("marketing.manage", "settings.manage"),
  validate({ params: idParamSchema, body: updateLeadEnquirySchema }),
  cmsController.updateAdminLeadStatus
);

export default adminCmsRouter;
