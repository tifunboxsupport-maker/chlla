import { Router } from "express";
import rateLimit from "express-rate-limit";
import { requirePermission } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as notifController from "./notification.controller.js";
import {
  adminBulkSendSchema,
  adminSendNotificationSchema,
  createTemplateSchema,
  idParamSchema,
  updateTemplateSchema,
} from "./notification.validator.js";

const adminNotificationRouter = Router();

const sendRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    message: "Too many notification dispatch requests, please slow down.",
  },
});

adminNotificationRouter.get(
  "/notifications",
  requirePermission("notifications.read"),
  notifController.listAdminNotifications
);
adminNotificationRouter.post(
  "/notifications/send",
  requirePermission("notifications.manage"),
  sendRateLimiter,
  validate(adminSendNotificationSchema),
  notifController.sendIndividualNotification
);
adminNotificationRouter.post(
  "/notifications/bulk-send",
  requirePermission("notifications.manage"),
  sendRateLimiter,
  validate(adminBulkSendSchema),
  notifController.sendBulkAnnouncement
);
adminNotificationRouter.post(
  "/notifications/:id/retry",
  requirePermission("notifications.manage"),
  validate(idParamSchema),
  notifController.retryNotification
);

adminNotificationRouter.get(
  "/notification-templates",
  requirePermission("notifications.read"),
  notifController.listTemplates
);
adminNotificationRouter.post(
  "/notification-templates",
  requirePermission("notifications.manage"),
  validate(createTemplateSchema),
  notifController.createTemplate
);
adminNotificationRouter.patch(
  "/notification-templates/:id",
  requirePermission("notifications.manage"),
  validate(updateTemplateSchema),
  notifController.updateTemplate
);

adminNotificationRouter.get(
  "/communication-logs",
  requirePermission("notifications.read"),
  notifController.listAdminNotifications
);
adminNotificationRouter.get(
  "/communication-stats",
  requirePermission("notifications.read"),
  notifController.getCommunicationStats
);

export default adminNotificationRouter;
