import { Router } from "express";
import rateLimit from "express-rate-limit";
import { validate } from "../../middlewares/validate.js";
import * as cmsController from "./cms.controller.js";
import {
  createLeadEnquirySchema,
  slugParamSchema,
  trackLeadEventSchema,
} from "./cms.validator.js";

const enquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    message: "Too many enquiry submissions. Please call +91 79912 73003 directly.",
  },
});

const cmsRouter = Router();

cmsRouter.get("/cms/site-config", cmsController.getPublicSiteConfig);
cmsRouter.get(
  "/cms/pages/:slug",
  validate({ params: slugParamSchema }),
  cmsController.getPublicPageBySlug
);
cmsRouter.get("/destinations", cmsController.listPublicDestinations);
cmsRouter.get(
  "/destinations/:slug",
  validate({ params: slugParamSchema }),
  cmsController.getPublicDestinationBySlug
);

cmsRouter.get("/seo/sitemap.xml", cmsController.getSitemapXml);
cmsRouter.get("/seo/robots.txt", cmsController.getRobotsTxt);

cmsRouter.post(
  "/leads/enquiry",
  enquiryLimiter,
  validate({ body: createLeadEnquirySchema }),
  cmsController.createLeadEnquiry
);
cmsRouter.post(
  "/leads/track",
  validate({ body: trackLeadEventSchema }),
  cmsController.trackLeadEvent
);

export default cmsRouter;
