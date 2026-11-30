import { z } from "zod";
import { REVIEW_MODERATION_STATUSES } from "../../models/index.js";

const objectIdString = z
  .string()
  .trim()
  .regex(/^[a-f\d]{24}$/i, "Invalid ID format");

export const idParamSchema = {
  params: z.object({ id: objectIdString }),
};

const rating1to5 = z.coerce.number().int().min(1).max(5);

export const createReviewSchema = {
  body: z.object({
    bookingId: objectIdString,
    targetType: z.enum(["VEHICLE", "TOUR_PACKAGE"]),
    targetId: objectIdString.optional(),
    rating: rating1to5,
    categoryRatings: z
      .object({
        vehicleCondition: rating1to5.optional(),
        cleanliness: rating1to5.optional(),
        serviceQuality: rating1to5.optional(),
        driverBehaviour: rating1to5.optional(),
        punctuality: rating1to5.optional(),
        tourOrganization: rating1to5.optional(),
        transportation: rating1to5.optional(),
        accommodationInTour: rating1to5.optional(),
        itineraryQuality: rating1to5.optional(),
        guideSupport: rating1to5.optional(),
      })
      .optional(),
    title: z.string().trim().max(150).optional(),
    comment: z.string().trim().min(5).max(2000),
    attachments: z
      .array(
        z.object({
          url: z.string().trim().url().max(1000),
          caption: z.string().trim().max(200).optional(),
        })
      )
      .max(5)
      .optional(),
  }),
};

export const updateReviewSchema = {
  params: z.object({ id: objectIdString }),
  body: z.object({
    rating: rating1to5.optional(),
    title: z.string().trim().max(150).optional(),
    comment: z.string().trim().min(5).max(2000).optional(),
  }),
};

export const moderateReviewSchema = {
  params: z.object({ id: objectIdString }),
  body: z.object({
    moderationStatus: z.enum(REVIEW_MODERATION_STATUSES),
    reason: z.string().trim().max(500).optional(),
  }),
};

export const respondReviewSchema = {
  params: z.object({ id: objectIdString }),
  body: z.object({
    text: z.string().trim().min(2).max(1500),
  }),
};
