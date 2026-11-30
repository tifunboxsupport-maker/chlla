import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import * as adminB2bService from "./adminB2b.service.js";

export const listAgents = asyncHandler(async (req, res) => {
  const data = await adminB2bService.listAdminB2BAgents({
    search: req.query.search,
    verificationStatus: req.query.verificationStatus,
    accountStatus: req.query.accountStatus,
    pricingPlan: req.query.pricingPlan,
    page: Number(req.query.page) || 1,
    limit: Math.min(100, Number(req.query.limit) || 30),
  });
  res.status(200).json(new ApiResponse(200, data, "B2B agents fetched"));
});

export const updateAgentConfig = asyncHandler(async (req, res) => {
  const account = await adminB2bService.updateAdminB2BAgentConfig(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { account }, "B2B agent configuration updated"));
});

export const listPricingRules = asyncHandler(async (req, res) => {
  const data = await adminB2bService.listB2BPricingRules({
    b2bAccountId: req.query.b2bAccountId,
    productType: req.query.productType,
  });
  res
    .status(200)
    .json(new ApiResponse(200, data, "B2B pricing rules fetched"));
});

export const createPricingRule = asyncHandler(async (req, res) => {
  const rule = await adminB2bService.createB2BPricingRule(req.user, req.body);
  res
    .status(201)
    .json(new ApiResponse(201, { rule }, "B2B pricing rule created"));
});

export const updatePricingRule = asyncHandler(async (req, res) => {
  const rule = await adminB2bService.updateB2BPricingRule(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { rule }, "B2B pricing rule updated"));
});

export const deletePricingRule = asyncHandler(async (req, res) => {
  const data = await adminB2bService.deleteB2BPricingRule(
    req.user,
    req.params.id
  );
  res
    .status(200)
    .json(new ApiResponse(200, data, "B2B pricing rule deleted"));
});

export const listBookings = asyncHandler(async (req, res) => {
  const data = await adminB2bService.listAdminB2BBookings({
    b2bAccountId: req.query.b2bAccountId,
    status: req.query.status,
    page: Number(req.query.page) || 1,
    limit: Math.min(100, Number(req.query.limit) || 30),
  });
  res.status(200).json(new ApiResponse(200, data, "B2B bookings fetched"));
});

export const listCommissions = asyncHandler(async (req, res) => {
  const data = await adminB2bService.listAdminB2BCommissions({
    b2bAccountId: req.query.b2bAccountId,
    status: req.query.status,
    page: Number(req.query.page) || 1,
    limit: Math.min(100, Number(req.query.limit) || 30),
  });
  res.status(200).json(new ApiResponse(200, data, "B2B commissions fetched"));
});

export const updateCommissionStatus = asyncHandler(async (req, res) => {
  const commission = await adminB2bService.updateAdminB2BCommissionStatus(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { commission }, "Commission status updated"));
});

export const listPayouts = asyncHandler(async (req, res) => {
  const data = await adminB2bService.listAdminB2BPayouts({
    b2bAccountId: req.query.b2bAccountId,
    status: req.query.status,
  });
  res.status(200).json(new ApiResponse(200, data, "B2B payouts fetched"));
});

export const processPayout = asyncHandler(async (req, res) => {
  const payout = await adminB2bService.processAdminB2BPayout(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { payout }, "B2B payout updated"));
});

export const listCustomers = asyncHandler(async (req, res) => {
  const data = await adminB2bService.listAdminB2BCustomers({
    b2bAccountId: req.query.b2bAccountId,
    search: req.query.search,
  });
  res.status(200).json(new ApiResponse(200, data, "B2B customers fetched"));
});

export const listPayments = asyncHandler(async (req, res) => {
  const data = await adminB2bService.listAdminB2BPayments({
    b2bAccountId: req.query.b2bAccountId,
    status: req.query.status,
  });
  res.status(200).json(new ApiResponse(200, data, "B2B payment ledgers fetched"));
});

export const settlePlatformPayment = asyncHandler(async (req, res) => {
  const payment = await adminB2bService.recordAdminPlatformSettlement(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { payment }, "Platform payment settled"));
});

export const getReports = asyncHandler(async (req, res) => {
  const data = await adminB2bService.getAdminB2BReports({
    b2bAccountId: req.query.b2bAccountId,
  });
  res.status(200).json(new ApiResponse(200, data, "Admin B2B reports fetched"));
});

export const sendAnnouncement = asyncHandler(async (req, res) => {
  const data = await adminB2bService.sendAdminB2BAnnouncement(req.user, req.body);
  res.status(200).json(new ApiResponse(200, data, "Announcement sent"));
});

export const updateVehicleCommission = asyncHandler(async (req, res) => {
  const vehicle = await adminB2bService.updateVehicleB2BCommission(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { vehicle }, "Vehicle B2B commission updated"));
});
