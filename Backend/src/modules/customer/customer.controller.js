import { ApiResponse } from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as customerService from "./customer.service.js";

export const getDashboard = asyncHandler(async (req, res) => {
  const data = await customerService.getCustomerDashboard(req.user.id);
  res
    .status(200)
    .json(new ApiResponse(200, data, "Customer dashboard fetched"));
});

export const listNotifications = asyncHandler(async (req, res) => {
  const data = await customerService.listCustomerNotifications(
    req.user.id,
    req.query
  );
  res.status(200).json(new ApiResponse(200, data, "Notifications fetched"));
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await customerService.markNotificationRead(
    req.user.id,
    req.params.id
  );
  res
    .status(200)
    .json(new ApiResponse(200, { notification }, "Notification marked as read"));
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  const result = await customerService.markAllNotificationsRead(req.user.id);
  res
    .status(200)
    .json(new ApiResponse(200, result, "All notifications marked as read"));
});

export const createSupportTicket = asyncHandler(async (req, res) => {
  const ticket = await customerService.createSupportTicket(
    req.user.id,
    req.body
  );
  res
    .status(201)
    .json(new ApiResponse(201, { ticket }, "Support ticket created"));
});

export const listSupportTickets = asyncHandler(async (req, res) => {
  const data = await customerService.listCustomerSupportTickets(
    req.user.id,
    req.query
  );
  res.status(200).json(new ApiResponse(200, data, "Support tickets fetched"));
});

export const getSupportTicketById = asyncHandler(async (req, res) => {
  const ticket = await customerService.getCustomerSupportTicketById(
    req.user.id,
    req.params.id
  );
  res.status(200).json(new ApiResponse(200, { ticket }, "Support ticket fetched"));
});

export const replySupportTicket = asyncHandler(async (req, res) => {
  const ticket = await customerService.replyCustomerSupportTicket(
    req.user.id,
    req.params.id,
    req.body
  );
  res.status(200).json(new ApiResponse(200, { ticket }, "Reply sent"));
});

export const listReviews = asyncHandler(async (req, res) => {
  const data = await customerService.listCustomerReviews(req.user.id);
  res.status(200).json(new ApiResponse(200, data, "Reviews fetched"));
});

export const createReview = asyncHandler(async (req, res) => {
  const review = await customerService.createCustomerReview(
    req.user.id,
    req.body
  );
  res.status(201).json(new ApiResponse(201, { review }, "Review submitted"));
});

export const updateReview = asyncHandler(async (req, res) => {
  const review = await customerService.updateCustomerReview(
    req.user.id,
    req.params.id,
    req.body
  );
  res.status(200).json(new ApiResponse(200, { review }, "Review updated"));
});

export const deleteReview = asyncHandler(async (req, res) => {
  const result = await customerService.deleteCustomerReview(
    req.user.id,
    req.params.id
  );
  res.status(200).json(new ApiResponse(200, result, "Review deleted"));
});

export const listWishlist = asyncHandler(async (req, res) => {
  const items = await customerService.listCustomerWishlist(req.user.id);
  res.status(200).json(new ApiResponse(200, { items }, "Wishlist fetched"));
});

export const addWishlistItem = asyncHandler(async (req, res) => {
  const item = await customerService.addWishlistItem(req.user.id, req.body);
  res.status(201).json(new ApiResponse(201, { item }, "Item saved to wishlist"));
});

export const removeWishlistItem = asyncHandler(async (req, res) => {
  const result = await customerService.removeWishlistItem(
    req.user.id,
    req.params.id
  );
  res
    .status(200)
    .json(new ApiResponse(200, result, "Item removed from wishlist"));
});

export const requestAccountDeletion = asyncHandler(async (req, res) => {
  const result = await customerService.requestAccountDeletion(
    req.user.id,
    req.body
  );
  res.status(200).json(new ApiResponse(200, result, result.message));
});
