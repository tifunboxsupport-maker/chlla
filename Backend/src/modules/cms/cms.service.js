import { ensureCmsSeeded } from "../../config/seedCms.js";
import {
  ActivityLog,
  CmsPage,
  Destination,
  FaqItem,
  LeadEnquiry,
  LeadEvent,
  SiteSettings,
  TourPackage,
  Vehicle,
} from "../../models/index.js";
import { ApiError } from "../../utils/ApiError.js";
import { ttlCache } from "../../utils/cache.js";

function sanitizeString(val) {
  if (typeof val !== "string") return val;
  return val
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, "")
    .replace(/\son\w+\s*=\s*(['"]).*?\1/gi, "")
    .replace(/javascript:/gi, "")
    .trim();
}

function sanitizeDeep(obj) {
  if (typeof obj === "string") return sanitizeString(obj);
  if (Array.isArray(obj)) return obj.map(sanitizeDeep);
  if (obj && typeof obj === "object") {
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
      out[k] = sanitizeDeep(v);
    }
    return out;
  }
  return obj;
}

function normalizeSlug(slug) {
  return String(slug || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function assertPublishReady(page) {
  const missing = [];
  if (!page.h1?.trim()) missing.push("H1 heading");
  if (!page.seo?.title?.trim()) missing.push("SEO title");
  if (!page.seo?.description?.trim()) missing.push("Meta description");
  if (missing.length > 0) {
    throw new ApiError(
      400,
      `Cannot publish incomplete page. Missing: ${missing.join(", ")}`
    );
  }
}

// ==================== PUBLIC CMS & SEO ====================

export const getPublicSiteConfig = async () => {
  const cached = ttlCache.get("cms:site-config");
  if (cached) return cached;

  await ensureCmsSeeded();
  const [settings, faqs] = await Promise.all([
    SiteSettings.findOne({ key: "MAIN" }).lean(),
    FaqItem.find({ isPublished: true }).sort({ displayOrder: 1, createdAt: 1 }).lean(),
  ]);
  const result = {
    businessProfile: settings?.businessProfile || {},
    searchConsole: {
      preferredDomain: settings?.searchConsole?.preferredDomain,
      verificationMetaTag: settings?.searchConsole?.verificationMetaTag,
      ga4MeasurementId: settings?.searchConsole?.ga4MeasurementId,
      gtmContainerId: settings?.searchConsole?.gtmContainerId,
    },
    faqs,
  };
  ttlCache.set("cms:site-config", result, 300_000);
  return result;
};

export const getPublicPageBySlug = async (slug) => {
  const cleanSlug = normalizeSlug(slug);
  const cacheKey = `cms:page:${cleanSlug}`;
  const cached = ttlCache.get(cacheKey);
  if (cached) return cached;

  await ensureCmsSeeded();
  const page = await CmsPage.findOne({
    slug: cleanSlug,
    $or: [
      { status: "PUBLISHED" },
      { status: "SCHEDULED", scheduledPublishAt: { $lte: new Date() } },
    ],
  }).lean();
  if (!page) {
    throw new ApiError(404, "Page not found");
  }
  ttlCache.set(cacheKey, page, 300_000);
  return page;
};

export const listPublicDestinations = async () => {
  const cached = ttlCache.get("cms:destinations");
  if (cached) return cached;

  await ensureCmsSeeded();
  const destinations = await Destination.find({ isActive: true })
    .sort({ isFeatured: -1, name: 1 })
    .lean();
  ttlCache.set("cms:destinations", destinations, 300_000);
  return destinations;
};

export const getPublicDestinationBySlug = async (slug) => {
  await ensureCmsSeeded();
  const destination = await Destination.findOne({
    slug: normalizeSlug(slug),
    isActive: true,
  }).lean();
  if (!destination) {
    throw new ApiError(404, "Destination not found");
  }
  const relatedTours = await TourPackage.find({
    publicationStatus: "PUBLISHED",
    $or: [
      { destinationCity: new RegExp(destination.name, "i") },
      { title: new RegExp(destination.name, "i") },
    ],
  })
    .select("title slug durationDays durationNights destinationCity basePricePerPerson mainImage")
    .limit(6)
    .lean();
  return { destination, relatedTours };
};

// ==================== SITEMAP.XML & ROBOTS.TXT ====================

function xmlEscape(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export const generateSitemapXml = async () => {
  await ensureCmsSeeded();
  const settings = await SiteSettings.findOne({ key: "MAIN" }).lean();
  const baseUrl = (
    settings?.searchConsole?.preferredDomain || "https://challabrotherstourtravels.com"
  ).replace(/\/$/, "");

  const [cmsPages, destinations, tours, vehicles] = await Promise.all([
    CmsPage.find({
      status: "PUBLISHED",
      "seo.noIndex": { $ne: true },
    })
      .select("slug pageType updatedAt")
      .lean(),
    Destination.find({ isActive: true }).select("slug updatedAt").lean(),
    TourPackage.find({ publicationStatus: "PUBLISHED" })
      .select("_id slug updatedAt")
      .lean(),
    Vehicle.find({ operationalStatus: "ACTIVE", verificationStatus: "APPROVED" })
      .select("_id updatedAt")
      .lean(),
  ]);

  const urls = [];
  const addUrl = (path, lastmod, priority = "0.8", changefreq = "weekly") => {
    urls.push({
      loc: `${baseUrl}${path}`,
      lastmod: lastmod ? new Date(lastmod).toISOString().split("T")[0] : undefined,
      priority,
      changefreq,
    });
  };

  addUrl("/", new Date(), "1.0", "daily");
  addUrl("/vehicles", new Date(), "0.9", "daily");
  addUrl("/tours", new Date(), "0.9", "daily");
  addUrl("/destinations", new Date(), "0.8", "weekly");

  for (const p of cmsPages) {
    if (p.slug === "home") continue;
    addUrl(`/${p.slug}`, p.updatedAt, p.pageType === "SERVICE" ? "0.9" : "0.6", "weekly");
  }
  for (const d of destinations) {
    addUrl(`/destinations/${d.slug}`, d.updatedAt, "0.8", "weekly");
  }
  for (const t of tours) {
    addUrl(`/tours/${t._id}`, t.updatedAt, "0.8", "weekly");
  }
  for (const v of vehicles) {
    addUrl(`/vehicles/${v._id}`, v.updatedAt, "0.7", "weekly");
  }

  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((u) => {
      const lm = u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : "";
      return `  <url>\n    <loc>${xmlEscape(u.loc)}</loc>${lm}\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`;
    }),
    "</urlset>",
  ];

  return { xml: lines.join("\n"), urlCount: urls.length, sitemapUrl: `${baseUrl}/sitemap.xml` };
};

export const generateRobotsTxt = async () => {
  await ensureCmsSeeded();
  const settings = await SiteSettings.findOne({ key: "MAIN" }).lean();
  const baseUrl = (
    settings?.searchConsole?.preferredDomain || "https://challabrotherstourtravels.com"
  ).replace(/\/$/, "");
  const custom = settings?.searchConsole?.robotsCustomRules?.trim();

  const rules = [
    "User-agent: *",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /admin/*",
    "Disallow: /login",
    "Disallow: /register",
    "Disallow: /forgot-password",
    "Disallow: /reset-password",
    "Disallow: /account",
    "Disallow: /account/*",
    "Disallow: /api/",
    ...(custom ? [custom] : []),
    "",
    `Sitemap: ${baseUrl}/sitemap.xml`,
  ];

  return rules.join("\n");
};

// ==================== LEADS & CONVERSION TRACKING ====================

export const createLeadEnquiry = async (payload, ipAddress = "") => {
  if (payload.website && String(payload.website).trim().length > 0) {
    throw new ApiError(400, "Spam submission rejected");
  }
  const clean = sanitizeDeep(payload);
  const enquiry = await LeadEnquiry.create({
    enquiryType: clean.enquiryType || "CONTACT",
    sourcePage: clean.sourcePage || "/",
    fullName: clean.fullName,
    phone: clean.phone,
    email: clean.email || "",
    pickupLocation: clean.pickupLocation || "",
    dropLocation: clean.dropLocation || "",
    travelDate: clean.travelDate || "",
    vehicleType: clean.vehicleType || "",
    message: clean.message || "",
    ipAddress,
  });

  const eventMap = {
    CONTACT: "CONTACT_FORM",
    TAXI: "VEHICLE_ENQUIRY",
    VEHICLE: "VEHICLE_ENQUIRY",
    TOUR: "TOUR_ENQUIRY",
    BOOKING: "BOOKING_ENQUIRY",
  };
  await LeadEvent.create({
    eventType: eventMap[enquiry.enquiryType] || "CONTACT_FORM",
    pagePath: enquiry.sourcePage,
    label: enquiry.enquiryType,
  });

  return enquiry;
};

export const trackLeadEvent = async (payload) => {
  const clean = sanitizeDeep(payload);
  return LeadEvent.create({
    eventType: clean.eventType,
    pagePath: clean.pagePath || "/",
    label: clean.label || "",
  });
};

// ==================== ADMIN CMS, SEO & GBP MANAGEMENT ====================

export const listAdminPages = async ({ pageType, status } = {}) => {
  await ensureCmsSeeded();
  const filter = {};
  if (pageType) filter.pageType = pageType;
  if (status) filter.status = status;
  return CmsPage.find(filter).sort({ pageType: 1, title: 1 }).lean();
};

export const createAdminPage = async (actor, payload) => {
  const clean = sanitizeDeep(payload);
  const slug = normalizeSlug(clean.slug);
  const existing = await CmsPage.findOne({ slug });
  if (existing) {
    throw new ApiError(409, `A CMS page with slug "/${slug}" already exists`);
  }

  if (clean.status === "PUBLISHED") {
    assertPublishReady(clean);
  }

  const page = await CmsPage.create({
    ...clean,
    slug,
    publishedAt: clean.status === "PUBLISHED" ? new Date() : null,
    createdBy: actor.id,
    updatedBy: actor.id,
  });

  await ActivityLog.create({
    actorUserId: actor.id,
    action: "CMS_PAGE_CREATED",
    entityType: "CmsPage",
    entityId: page._id.toString(),
    changes: { slug: page.slug, status: page.status },
  });
  ttlCache.invalidatePrefix("cms:");

  return page;
};

export const updateAdminPage = async (actor, id, payload) => {
  const page = await CmsPage.findById(id);
  if (!page) throw new ApiError(404, "CMS page not found");

  const clean = sanitizeDeep(payload);
  const nextSlug = normalizeSlug(clean.slug || page.slug);
  if (nextSlug !== page.slug) {
    const dup = await CmsPage.findOne({ slug: nextSlug, _id: { $ne: page._id } });
    if (dup) {
      throw new ApiError(409, `Slug "/${nextSlug}" is already in use`);
    }
  }

  const nextStatus = clean.status || page.status;
  if (nextStatus === "PUBLISHED") {
    assertPublishReady({ ...page.toObject(), ...clean });
  }

  Object.assign(page, clean, {
    slug: nextSlug,
    updatedBy: actor.id,
    ...(nextStatus === "PUBLISHED" && !page.publishedAt ? { publishedAt: new Date() } : {}),
  });
  await page.save();

  await ActivityLog.create({
    actorUserId: actor.id,
    action: "CMS_PAGE_UPDATED",
    entityType: "CmsPage",
    entityId: page._id.toString(),
    changes: { slug: page.slug, status: page.status },
  });
  ttlCache.invalidatePrefix("cms:");

  return page;
};

export const updateAdminPageStatus = async (actor, id, { status, scheduledPublishAt }) => {
  const page = await CmsPage.findById(id);
  if (!page) throw new ApiError(404, "CMS page not found");

  if (status === "PUBLISHED") {
    assertPublishReady(page);
    page.publishedAt = new Date();
  }
  page.status = status;
  page.scheduledPublishAt = scheduledPublishAt ? new Date(scheduledPublishAt) : null;
  page.updatedBy = actor.id;
  await page.save();

  await ActivityLog.create({
    actorUserId: actor.id,
    action: "CMS_PAGE_STATUS_UPDATED",
    entityType: "CmsPage",
    entityId: page._id.toString(),
    changes: { slug: page.slug, status },
  });

  return page;
};

export const listAdminFaqs = async () => {
  await ensureCmsSeeded();
  return FaqItem.find().sort({ displayOrder: 1, createdAt: -1 }).lean();
};

export const createAdminFaq = async (actor, payload) => {
  const clean = sanitizeDeep(payload);
  const faq = await FaqItem.create({
    ...clean,
    createdBy: actor.id,
    updatedBy: actor.id,
  });
  await ActivityLog.create({
    actorUserId: actor.id,
    action: "CMS_FAQ_CREATED",
    entityType: "FaqItem",
    entityId: faq._id.toString(),
    changes: { question: faq.question },
  });
  return faq;
};

export const updateAdminFaq = async (actor, id, payload) => {
  const faq = await FaqItem.findByIdAndUpdate(
    id,
    { ...sanitizeDeep(payload), updatedBy: actor.id },
    { new: true, runValidators: true }
  );
  if (!faq) throw new ApiError(404, "FAQ not found");
  await ActivityLog.create({
    actorUserId: actor.id,
    action: "CMS_FAQ_UPDATED",
    entityType: "FaqItem",
    entityId: faq._id.toString(),
    changes: { question: faq.question },
  });
  return faq;
};

export const deleteAdminFaq = async (actor, id) => {
  const faq = await FaqItem.findByIdAndDelete(id);
  if (!faq) throw new ApiError(404, "FAQ not found");
  await ActivityLog.create({
    actorUserId: actor.id,
    action: "CMS_FAQ_DELETED",
    entityType: "FaqItem",
    entityId: id,
  });
  return { deleted: true };
};

export const listAdminDestinations = async () => {
  await ensureCmsSeeded();
  return Destination.find().sort({ isFeatured: -1, name: 1 }).lean();
};

export const upsertAdminDestination = async (actor, payload, id = null) => {
  const clean = sanitizeDeep(payload);
  const slug = normalizeSlug(clean.slug);

  const dupFilter = id ? { slug, _id: { $ne: id } } : { slug };
  const dup = await Destination.findOne(dupFilter);
  if (dup) {
    throw new ApiError(409, `Destination slug "${slug}" already exists`);
  }

  let dest;
  if (id) {
    dest = await Destination.findByIdAndUpdate(
      id,
      { ...clean, slug, updatedBy: actor.id },
      { new: true, runValidators: true }
    );
    if (!dest) throw new ApiError(404, "Destination not found");
  } else {
    dest = await Destination.create({
      ...clean,
      slug,
      createdBy: actor.id,
      updatedBy: actor.id,
    });
  }

  await ActivityLog.create({
    actorUserId: actor.id,
    action: id ? "CMS_DESTINATION_UPDATED" : "CMS_DESTINATION_CREATED",
    entityType: "Destination",
    entityId: dest._id.toString(),
    changes: { slug: dest.slug, name: dest.name },
  });

  return dest;
};

export const getAdminSiteSettings = async () => {
  await ensureCmsSeeded();
  return SiteSettings.findOne({ key: "MAIN" }).lean();
};

export const updateAdminSiteSettings = async (actor, payload) => {
  await ensureCmsSeeded();
  const clean = sanitizeDeep(payload);
  const settings = await SiteSettings.findOne({ key: "MAIN" });
  if (clean.businessProfile) {
    settings.businessProfile = {
      ...settings.businessProfile.toObject(),
      ...clean.businessProfile,
    };
  }
  if (clean.searchConsole) {
    settings.searchConsole = {
      ...settings.searchConsole.toObject(),
      ...clean.searchConsole,
    };
  }
  settings.updatedBy = actor.id;
  await settings.save();

  await ActivityLog.create({
    actorUserId: actor.id,
    action: "SITE_SETTINGS_UPDATED",
    entityType: "SiteSettings",
    entityId: settings._id.toString(),
  });
  ttlCache.invalidatePrefix("cms:");

  return settings;
};

export const listAdminLeads = async ({ status, enquiryType } = {}) => {
  const filter = {};
  if (status) filter.status = status;
  if (enquiryType) filter.enquiryType = enquiryType;

  const [enquiries, eventAgg] = await Promise.all([
    LeadEnquiry.find(filter).sort({ createdAt: -1 }).limit(100).lean(),
    LeadEvent.aggregate([
      { $group: { _id: "$eventType", count: { $sum: 1 } } },
    ]),
  ]);

  const eventCounts = {};
  for (const row of eventAgg) {
    eventCounts[row._id] = row.count;
  }

  return { enquiries, eventCounts };
};

export const updateAdminLeadStatus = async (actor, id, payload) => {
  const lead = await LeadEnquiry.findByIdAndUpdate(
    id,
    { status: payload.status, adminNotes: sanitizeString(payload.adminNotes || "") },
    { new: true }
  );
  if (!lead) throw new ApiError(404, "Enquiry not found");
  await ActivityLog.create({
    actorUserId: actor.id,
    action: "LEAD_ENQUIRY_UPDATED",
    entityType: "LeadEnquiry",
    entityId: lead._id.toString(),
    changes: { status: lead.status },
  });
  return lead;
};

export const getSeoDashboardStats = async () => {
  await ensureCmsSeeded();
  const [pages, destinations, faqs, settings, sitemapData, enquiryCount, eventAgg] =
    await Promise.all([
      CmsPage.find().lean(),
      Destination.find({ isActive: true }).lean(),
      FaqItem.countDocuments({ isPublished: true }),
      SiteSettings.findOne({ key: "MAIN" }).lean(),
      generateSitemapXml(),
      LeadEnquiry.countDocuments(),
      LeadEvent.aggregate([{ $group: { _id: "$eventType", count: { $sum: 1 } } }]),
    ]);

  const publishedPages = pages.filter((p) => p.status === "PUBLISHED");
  const missingSeoTitle = publishedPages.filter((p) => !p.seo?.title?.trim()).length;
  const missingMetaDesc = publishedPages.filter((p) => !p.seo?.description?.trim()).length;
  const missingH1 = publishedPages.filter((p) => !p.h1?.trim()).length;
  const missingCanonical = publishedPages.filter((p) => !p.seo?.canonicalUrl?.trim()).length;
  const missingImageAlt = publishedPages.filter(
    (p) => (p.heroImage && !p.heroImageAlt?.trim()) ||
      (p.contentSections || []).some((s) => s.imageUrl && !s.imageAlt?.trim())
  ).length;

  const eventCounts = {};
  for (const row of eventAgg) {
    eventCounts[row._id] = row.count;
  }

  return {
    totalPages: pages.length,
    publishedPages: publishedPages.length,
    draftOrUnpublishedPages: pages.length - publishedPages.length,
    activeDestinations: destinations.length,
    publishedFaqs: faqs,
    audit: {
      missingSeoTitle,
      missingMetaDesc,
      missingH1,
      missingCanonical,
      missingImageAlt,
    },
    sitemap: {
      status: "READY",
      urlCount: sitemapData.urlCount,
      sitemapUrl: sitemapData.sitemapUrl,
    },
    robots: {
      status: "READY",
      blocksPrivateRoutes: true,
    },
    searchConsole: {
      configured: Boolean(
        settings?.searchConsole?.verificationMetaTag?.trim() ||
          settings?.searchConsole?.verificationFileName?.trim()
      ),
      verificationMethod: settings?.searchConsole?.verificationMethod || "HTML_TAG",
      preferredDomain: settings?.searchConsole?.preferredDomain,
    },
    leads: {
      totalEnquiries: enquiryCount,
      eventCounts,
    },
  };
};
