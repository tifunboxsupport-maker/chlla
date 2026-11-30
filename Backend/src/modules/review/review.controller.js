import { ApiResponse } from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as reviewService from "./review.service.js";

// Customer
export const getEligibleBookings = asyncHandler(async (req, res) => {
  const data = await reviewService.getEligibleBookingsForReview(req.user.id);
  res.status(200).json(new ApiResponse(200, data, "Eligible bookings fetched"));
});

export const createReview = asyncHandler(async (req, res) => {
  const review = await reviewService.createReview(req.user.id, req.body);
  res.status(201).json(new ApiResponse(201, { review }, "Review submitted for moderation"));
});

export const listMyReviews = asyncHandler(async (req, res) => {
  const data = await reviewService.listMyReviews(req.user.id);
  res.status(200).json(new ApiResponse(200, data, "My reviews fetched"));
});

export const updateMyReview = asyncHandler(async (req, res) => {
  const review = await reviewService.updateMyReview(
    req.user.id,
    req.params.id,
    req.body
  );
  res.status(200).json(new ApiResponse(200, { review }, "Review updated"));
});

// Public
export const getVehicleReviews = asyncHandler(async (req, res) => {
  const data = await reviewService.getPublicTargetReviews(
    "VEHICLE",
    req.params.id,
    req.query
  );
  res.status(200).json(new ApiResponse(200, data, "Vehicle reviews fetched"));
});

export const getTourReviews = asyncHandler(async (req, res) => {
  const data = await reviewService.getPublicTargetReviews(
    "TOUR_PACKAGE",
    req.params.id,
    req.query
  );
  res.status(200).json(new ApiResponse(200, data, "Tour reviews fetched"));
});

// Admin
export const listAdminReviews = asyncHandler(async (req, res) => {
  const data = await reviewService.listAdminReviews(req.query);
  res.status(200).json(new ApiResponse(200, data, "Admin reviews fetched"));
});

export const getAdminReviewById = asyncHandler(async (req, res) => {
  const review = await reviewService.getAdminReviewById(req.params.id);
  res.status(200).json(new ApiResponse(200, { review }, "Review fetched"));
});

export const moderateReview = asyncHandler(async (req, res) => {
  const review = await reviewService.moderateReview(
    req.user,
    req.params.id,
    req.body
  );
  res.status(200).json(new ApiResponse(200, { review }, "Review moderation updated"));
});

export const respondToReview = asyncHandler(async (req, res) => {
  const review = await reviewService.respondToReview(
    req.user,
    req.params.id,
    req.body
  );
  res.status(200).json(new ApiResponse(200, { review }, "Admin response published"));
});

export const getReviewStats = asyncHandler(async (req, res) => {
  const stats = await reviewService.getReviewStats();
  res.status(200).json(new ApiResponse(200, stats, "Review stats fetched"));
});
