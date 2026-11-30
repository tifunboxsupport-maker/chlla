import { z } from "zod";
import { CMS_PAGE_STATUSES, CMS_PAGE_TYPES } from "../../models/CmsPage.model.js";
import { FAQ_CATEGORIES } from "../../models/FaqItem.model.js";
import { LEAD_ENQUIRY_STATUSES, LEAD_ENQUIRY_TYPES } from "../../models/LeadEnquiry.model.js";
import { LEAD_EVENT_TYPES } from "../../models/LeadEvent.model.js";

export const slugParamSchema = z.object({
  slug: z.string().trim().min(1).max(160),
});

export const idParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid ID"),
});

export const upsertCmsPageSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(1)
    .max(150)
    .regex(/^[a-z0-9-]+$/, "Slug must contain only lowercase letters, numbers, and hyphens"),
  pageType: z.enum(CMS_PAGE_TYPES).default("SERVICE"),
  title: z.string().trim().min(2).max(200),
  h1: z.string().trim().max(220).optional().default(""),
  subtitle: z.string().trim().max(500).optional().default(""),
  heroImage: z.string().trim().max(500).optional().default(""),
  heroImageAlt: z.string().trim().max(200).optional().default(""),
  contentSections: z
    .array(
      z.object({
        heading: z.string().trim().max(200).optional().default(""),
        body: z.string().trim().max(10000).optional().default(""),
        imageUrl: z.string().trim().max(500).optional().default(""),
        imageAlt: z.string().trim().max(200).optional().default(""),
      })
    )
    .optional(),
  highlights: z.array(z.string().trim().max(300)).optional(),
  vehicleCategories: z.array(z.string().trim().max(100)).optional(),
  routeInfo: z
    .object({
      origin: z.string().trim().max(150).optional().default(""),
      destination: z.string().trim().max(150).optional().default(""),
      distanceNote: z.string().trim().max(200).optional().default(""),
      travelTimeNote: z.string().trim().max(200).optional().default(""),
    })
    .optional(),
  faqs: z
    .array(
      z.object({
        question: z.string().trim().min(3).max(300),
        answer: z.string().trim().min(3).max(2000),
      })
    )
    .optional(),
  internalLinks: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(120),
        to: z.string().trim().min(1).max(200),
      })
    )
    .optional(),
  targetKeywords: z.array(z.string().trim().max(120)).optional(),
  seo: z
    .object({
      title: z.string().trim().max(160).optional().default(""),
      description: z.string().trim().max(320).optional().default(""),
      canonicalUrl: z.string().trim().max(300).optional().default(""),
      ogImage: z.string().trim().max(500).optional().default(""),
      noIndex: z.boolean().optional().default(false),
    })
    .optional(),
  status: z.enum(CMS_PAGE_STATUSES).optional(),
  scheduledPublishAt: z.string().datetime().nullable().optional(),
});

export const updatePageStatusSchema = z.object({
  status: z.enum(CMS_PAGE_STATUSES),
  scheduledPublishAt: z.string().datetime().nullable().optional(),
});

export const upsertFaqSchema = z.object({
  question: z.string().trim().min(5).max(300),
  answer: z.string().trim().min(5).max(2500),
  category: z.enum(FAQ_CATEGORIES).optional().default("GENERAL"),
  pageSlug: z.string().trim().max(150).optional().default("home"),
  displayOrder: z.coerce.number().int().min(0).optional().default(0),
  isPublished: z.boolean().optional().default(true),
  includeInSchema: z.boolean().optional().default(true),
});

export const upsertDestinationSchema = z.object({
  name: z.string().trim().min(2).max(150),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(150)
    .regex(/^[a-z0-9-]+$/, "Slug must contain only lowercase letters, numbers, and hyphens"),
  shortDescription: z.string().trim().max(500).optional().default(""),
  description: z.string().trim().max(5000).optional().default(""),
  country: z.string().trim().min(2).max(100).default("India"),
  state: z.string().trim().max(100).optional().default(""),
  city: z.string().trim().max(100).optional().default(""),
  destinationType: z.string().trim().optional().default("PILGRIMAGE"),
  mainImage: z.string().trim().max(500).optional().default(""),
  popularAttractions: z.array(z.string().trim().max(200)).optional(),
  bestTimeToVisit: z.string().trim().max(150).optional().default(""),
  recommendedDuration: z.string().trim().max(100).optional().default(""),
  localTravelInfo: z.string().trim().max(1000).optional().default(""),
  seo: z
    .object({
      title: z.string().trim().max(160).optional().default(""),
      description: z.string().trim().max(320).optional().default(""),
      keywords: z.array(z.string().trim().max(100)).optional(),
    })
    .optional(),
  isActive: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
});

export const updateSiteSettingsSchema = z.object({
  businessProfile: z.record(z.any()).optional(),
  searchConsole: z.record(z.any()).optional(),
});

export const createLeadEnquirySchema = z.object({
  enquiryType: z.enum(LEAD_ENQUIRY_TYPES).optional().default("CONTACT"),
  sourcePage: z.string().trim().max(200).optional().default("/"),
  fullName: z.string().trim().min(2, "Name is required").max(120),
  phone: z.string().trim().min(7, "Valid phone number is required").max(30),
  email: z.string().trim().email("Invalid email").or(z.literal("")).optional().default(""),
  pickupLocation: z.string().trim().max(200).optional().default(""),
  dropLocation: z.string().trim().max(200).optional().default(""),
  travelDate: z.string().trim().max(50).optional().default(""),
  vehicleType: z.string().trim().max(100).optional().default(""),
  message: z.string().trim().max(2000).optional().default(""),
  website: z.string().max(0).optional(), // honeypot anti-spam field
});

export const updateLeadEnquirySchema = z.object({
  status: z.enum(LEAD_ENQUIRY_STATUSES),
  adminNotes: z.string().trim().max(1000).optional().default(""),
});

export const trackLeadEventSchema = z.object({
  eventType: z.enum(LEAD_EVENT_TYPES),
  pagePath: z.string().trim().max(200).optional().default("/"),
  label: z.string().trim().max(150).optional().default(""),
});
