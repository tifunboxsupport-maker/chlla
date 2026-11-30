import { ApiResponse } from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as notifService from "./notification.service.js";

// Customer
export const listUserNotifications = asyncHandler(async (req, res) => {
  const data = await notifService.listUserNotifications(req.user.id, req.query);
  res.status(200).json(new ApiResponse(200, data, "Notifications fetched"));
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await notifService.markNotificationRead(
    req.user.id,
    req.params.id
  );
  res
    .status(200)
    .json(new ApiResponse(200, { notification }, "Notification marked as read"));
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  const result = await notifService.markAllNotificationsRead(req.user.id);
  res
    .status(200)
    .json(new ApiResponse(200, result, "All notifications marked as read"));
});

export const getNotificationPreferences = asyncHandler(async (req, res) => {
  const data = await notifService.getNotificationPreferences(req.user.id);
  res
    .status(200)
    .json(new ApiResponse(200, data, "Notification preferences fetched"));
});

export const updateNotificationPreferences = asyncHandler(async (req, res) => {
  const data = await notifService.updateNotificationPreferences(
    req.user.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, data, "Notification preferences updated"));
});

export const registerFcmToken = asyncHandler(async (req, res) => {
  const deviceToken = await notifService.registerFcmToken(
    req.user.id,
    req.body,
    req.get("user-agent") || ""
  );
  res
    .status(201)
    .json(new ApiResponse(201, { deviceToken }, "FCM device token registered"));
});

export const unregisterFcmToken = asyncHandler(async (req, res) => {
  const result = await notifService.unregisterFcmToken(
    req.user.id,
    req.body.token
  );
  res
    .status(200)
    .json(new ApiResponse(200, result, "FCM device token removed"));
});

// Admin
export const listAdminNotifications = asyncHandler(async (req, res) => {
  const data = await notifService.listAdminNotifications(req.query);
  res.status(200).json(new ApiResponse(200, data, "Notifications fetched"));
});

export const sendIndividualNotification = asyncHandler(async (req, res) => {
  const notification = await notifService.sendIndividualNotification(
    req.user,
    req.body
  );
  res
    .status(201)
    .json(new ApiResponse(201, { notification }, "Notification dispatched"));
});

export const sendBulkAnnouncement = asyncHandler(async (req, res) => {
  const result = await notifService.sendBulkAnnouncement(req.user, req.body);
  res
    .status(201)
    .json(new ApiResponse(201, result, "Bulk announcement processed"));
});

export const retryNotification = asyncHandler(async (req, res) => {
  const notification = await notifService.retryNotification(
    req.user,
    req.params.id
  );
  res
    .status(200)
    .json(new ApiResponse(200, { notification }, "Notification retry processed"));
});

export const listTemplates = asyncHandler(async (req, res) => {
  const templates = await notifService.listTemplates();
  res
    .status(200)
    .json(new ApiResponse(200, { templates }, "Notification templates fetched"));
});

export const createTemplate = asyncHandler(async (req, res) => {
  const template = await notifService.createTemplate(req.user, req.body);
  res
    .status(201)
    .json(new ApiResponse(201, { template }, "Notification template created"));
});

export const updateTemplate = asyncHandler(async (req, res) => {
  const template = await notifService.updateTemplate(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { template }, "Notification template updated"));
});

export const getCommunicationStats = asyncHandler(async (req, res) => {
  const stats = await notifService.getCommunicationStats();
  res
    .status(200)
    .json(new ApiResponse(200, stats, "Communication statistics fetched"));
});
