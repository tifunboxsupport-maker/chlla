import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import * as b2bService from "./b2b.service.js";
import * as b2bWorkspaceService from "./b2bWorkspace.service.js";

export const register = asyncHandler(async (req, res) => {
  const data = await b2bService.registerB2BAgent(req.body, {
    ipAddress: req.ip,
    userAgent: req.get("user-agent") || "",
  });
  res
    .status(201)
    .json(
      new ApiResponse(
        201,
        data,
        "B2B agent registration submitted. Awaiting admin approval."
      )
    );
});

export const login = asyncHandler(async (req, res) => {
  const data = await b2bService.loginB2BAgent(req.body, {
    ipAddress: req.ip,
    userAgent: req.get("user-agent") || "",
  });
  res
    .status(200)
    .json(new ApiResponse(200, data, "B2B agent signed in successfully"));
});

export const getDashboard = asyncHandler(async (req, res) => {
  const [base, enhanced] = await Promise.all([
    b2bService.getB2BDashboard(req.user.id),
    b2bWorkspaceService.getB2BEnhancedDashboard(req.user.id, req.query),
  ]);
  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        {
          ...base,
          ...enhanced,
          metrics: { ...base.metrics, ...enhanced.metrics },
        },
        "B2B dashboard fetched"
      )
    );
});

export const getProfile = asyncHandler(async (req, res) => {
  const data = await b2bService.getB2BProfile(req.user.id);
  res
    .status(200)
    .json(new ApiResponse(200, data, "B2B profile fetched"));
});

export const updateProfile = asyncHandler(async (req, res) => {
  const account = await b2bService.updateB2BProfile(req.user.id, req.body);
  res
    .status(200)
    .json(new ApiResponse(200, { account }, "B2B profile updated"));
});

export const getPricingAndCatalogue = asyncHandler(async (req, res) => {
  const data = await b2bService.getB2BCatalogueAndRates(req.user.id);
  res
    .status(200)
    .json(new ApiResponse(200, data, "B2B pricing and catalogue fetched"));
});

export const getQuote = asyncHandler(async (req, res) => {
  const data = await b2bService.quoteB2BProduct(req.user.id, req.body);
  res
    .status(200)
    .json(new ApiResponse(200, data, "B2B quote calculated"));
});

export const createVehicleBooking = asyncHandler(async (req, res) => {
  const data = await b2bService.createB2BVehicleBooking(req.user.id, req.body);
  res
    .status(201)
    .json(new ApiResponse(201, data, "B2B vehicle booking created"));
});

export const createTourBooking = asyncHandler(async (req, res) => {
  const data = await b2bService.createB2BTourBooking(req.user.id, req.body);
  res
    .status(201)
    .json(new ApiResponse(201, data, "B2B tour booking created"));
});

export const listBookings = asyncHandler(async (req, res) => {
  const data = await b2bService.listB2BBookings(req.user.id, {
    status: req.query.status,
    page: Number(req.query.page) || 1,
    limit: Math.min(50, Number(req.query.limit) || 20),
  });
  res
    .status(200)
    .json(new ApiResponse(200, data, "B2B bookings fetched"));
});

export const getBookingById = asyncHandler(async (req, res) => {
  const data = await b2bService.getB2BBookingById(req.user.id, req.params.id);
  res
    .status(200)
    .json(new ApiResponse(200, data, "B2B booking details fetched"));
});

export const cancelBooking = asyncHandler(async (req, res) => {
  const data = await b2bService.cancelB2BBooking(
    req.user.id,
    req.params.id,
    req.body?.reason
  );
  res
    .status(200)
    .json(new ApiResponse(200, data, "B2B booking cancelled"));
});

export const listCommissions = asyncHandler(async (req, res) => {
  const data = await b2bService.listB2BCommissions(req.user.id, {
    status: req.query.status,
    page: Number(req.query.page) || 1,
    limit: Math.min(50, Number(req.query.limit) || 30),
  });
  res
    .status(200)
    .json(new ApiResponse(200, data, "B2B commissions fetched"));
});

export const listPayouts = asyncHandler(async (req, res) => {
  const data = await b2bService.listB2BPayouts(req.user.id);
  res
    .status(200)
    .json(new ApiResponse(200, data, "B2B payouts fetched"));
});

export const requestPayout = asyncHandler(async (req, res) => {
  const result = await b2bService.requestB2BPayout(req.user.id, req.body);
  res
    .status(201)
    .json(new ApiResponse(201, result, "Payout request submitted"));
});

export const listCustomers = asyncHandler(async (req, res) => {
  const data = await b2bWorkspaceService.listB2BCustomers(req.user.id, req.query);
  res.status(200).json(new ApiResponse(200, data, "B2B customers fetched"));
});

export const createCustomer = asyncHandler(async (req, res) => {
  const data = await b2bWorkspaceService.createB2BCustomer(req.user.id, req.body);
  res.status(201).json(new ApiResponse(201, data, "Customer added"));
});

export const getCustomerDetails = asyncHandler(async (req, res) => {
  const data = await b2bWorkspaceService.getB2BCustomerDetails(
    req.user.id,
    req.params.id
  );
  res.status(200).json(new ApiResponse(200, data, "Customer details fetched"));
});

export const updateCustomer = asyncHandler(async (req, res) => {
  const data = await b2bWorkspaceService.updateB2BCustomer(
    req.user.id,
    req.params.id,
    req.body
  );
  res.status(200).json(new ApiResponse(200, data, "Customer updated"));
});

export const listPayments = asyncHandler(async (req, res) => {
  const data = await b2bWorkspaceService.listB2BPayments(req.user.id, req.query);
  res.status(200).json(new ApiResponse(200, data, "B2B payments fetched"));
});

export const recordCustomerCollection = asyncHandler(async (req, res) => {
  const data = await b2bWorkspaceService.recordAgentCustomerCollection(
    req.user.id,
    req.params.bookingId,
    req.body
  );
  res.status(200).json(new ApiResponse(200, data, "Customer payment recorded"));
});

export const requestAssistance = asyncHandler(async (req, res) => {
  const data = await b2bWorkspaceService.requestBookingAssistance(
    req.user.id,
    req.params.id,
    req.body.message
  );
  res.status(200).json(new ApiResponse(200, data, "Assistance request submitted"));
});

export const downloadBookingDocument = asyncHandler(async (req, res) => {
  const { filename, buffer } = await b2bWorkspaceService.generateB2BBookingDocument(
    req.user.id,
    req.params.id,
    req.query.type || "CONFIRMATION"
  );
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.send(buffer);
});

export const getReports = asyncHandler(async (req, res) => {
  const data = await b2bWorkspaceService.getB2BBusinessReports(req.user.id, req.query);
  res.status(200).json(new ApiResponse(200, data, "B2B business reports fetched"));
});

export const exportReportsCsv = asyncHandler(async (req, res) => {
  const csv = await b2bWorkspaceService.exportB2BReportsCsv(req.user.id, req.query);
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="b2b-business-report.csv"');
  res.send(csv);
});
