import { Router } from "express";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as notifController from "./notification.controller.js";
import {
  idParamSchema,
  registerFcmTokenSchema,
  unregisterFcmTokenSchema,
  updatePreferencesSchema,
} from "./notification.validator.js";

const notificationRouter = Router();

notificationRouter.use(authenticate);

notificationRouter.get("/", notifController.listUserNotifications);
notificationRouter.patch("/read-all", notifController.markAllNotificationsRead);
notificationRouter.get("/preferences", notifController.getNotificationPreferences);
notificationRouter.patch(
  "/preferences",
  validate(updatePreferencesSchema),
  notifController.updateNotificationPreferences
);
notificationRouter.post(
  "/fcm-token",
  validate(registerFcmTokenSchema),
  notifController.registerFcmToken
);
notificationRouter.delete(
  "/fcm-token",
  validate(unregisterFcmTokenSchema),
  notifController.unregisterFcmToken
);
notificationRouter.patch(
  "/:id/read",
  validate(idParamSchema),
  notifController.markNotificationRead
);

export default notificationRouter;
