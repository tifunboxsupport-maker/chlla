import { ApiError } from "../../utils/ApiError.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as analyticsService from "./analytics.service.js";

export const getOverview = asyncHandler(async (req, res) => {
  const data = await analyticsService.getOverviewAnalytics(req.query);
  res.status(200).json(new ApiResponse(200, data, "Overview analytics fetched"));
});

export const getRevenue = asyncHandler(async (req, res) => {
  const data = await analyticsService.getRevenueAnalytics(req.query);
  res.status(200).json(new ApiResponse(200, data, "Revenue analytics fetched"));
});

export const getVehicles = asyncHandler(async (req, res) => {
  const data = await analyticsService.getVehicleAnalytics(req.query);
  res.status(200).json(new ApiResponse(200, data, "Vehicle analytics fetched"));
});

export const getTours = asyncHandler(async (req, res) => {
  const data = await analyticsService.getTourAnalytics(req.query);
  res.status(200).json(new ApiResponse(200, data, "Tour analytics fetched"));
});

export const getCustomers = asyncHandler(async (req, res) => {
  const data = await analyticsService.getCustomerAnalytics(req.query);
  res.status(200).json(new ApiResponse(200, data, "Customer analytics fetched"));
});

export const getMarketing = asyncHandler(async (req, res) => {
  const data = await analyticsService.getMarketingAnalytics(req.query);
  res.status(200).json(new ApiResponse(200, data, "Marketing analytics fetched"));
});

export const getReviews = asyncHandler(async (req, res) => {
  const data = await analyticsService.getReviewAnalytics(req.query);
  res.status(200).json(new ApiResponse(200, data, "Review analytics fetched"));
});

export const getBookingsReport = asyncHandler(async (req, res) => {
  const data = await analyticsService.getPaginatedReport("bookings", req.query);
  res.status(200).json(new ApiResponse(200, data, "Bookings report fetched"));
});

export const getPaymentsReport = asyncHandler(async (req, res) => {
  const data = await analyticsService.getPaginatedReport("payments", req.query);
  res.status(200).json(new ApiResponse(200, data, "Payments report fetched"));
});

export const getRefundsReport = asyncHandler(async (req, res) => {
  const data = await analyticsService.getPaginatedReport("refunds", req.query);
  res.status(200).json(new ApiResponse(200, data, "Refunds report fetched"));
});

export const exportReport = asyncHandler(async (req, res) => {
  const { reportType } = req.query;
  const isFinanceReport = ["revenue", "payments", "refunds"].includes(reportType);
  if (
    isFinanceReport &&
    !req.user.roles.includes("SUPER_ADMIN") &&
    !req.user.permissions.includes("payments.read")
  ) {
    throw new ApiError(403, "Forbidden: payments.read permission required to export financial reports");
  }

  const { buffer, mimeType, filename } = await analyticsService.exportReport(
    req.user,
    req.query
  );
  res.setHeader("Content-Type", mimeType);
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.status(200).send(buffer);
});
