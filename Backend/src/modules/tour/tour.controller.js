import { ApiResponse } from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { calculateTourPriceEstimate } from "./tourPricing.engine.js";
import * as tourService from "./tour.service.js";

// Public Destinations & Categories
export const listPublicDestinations = asyncHandler(async (req, res) => {
  const data = await tourService.listPublicDestinations({
    country: req.query.country,
    isFeatured:
      req.query.isFeatured !== undefined
        ? req.query.isFeatured === "true"
        : undefined,
    page: Number(req.query.page) || 1,
    limit: Math.min(50, Number(req.query.limit) || 20),
  });
  res.status(200).json(new ApiResponse(200, data, "Destinations fetched"));
});

export const getPublicDestinationBySlug = asyncHandler(async (req, res) => {
  const destination = await tourService.getPublicDestinationBySlug(
    req.params.slug
  );
  res
    .status(200)
    .json(new ApiResponse(200, { destination }, "Destination fetched"));
});

export const listPublicTourCategories = asyncHandler(async (req, res) => {
  const categories = await tourService.listTourCategories({ activeOnly: true });
  res
    .status(200)
    .json(new ApiResponse(200, { categories }, "Tour categories fetched"));
});

// Public Tours & Enquiries
export const listPublicTours = asyncHandler(async (req, res) => {
  const data = await tourService.listPublicTours({
    classification: req.query.classification,
    page: Number(req.query.page) || 1,
    limit: Math.min(50, Number(req.query.limit) || 20),
  });
  res.status(200).json(new ApiResponse(200, data, "Tour packages fetched"));
});

export const getPublicTourBySlug = asyncHandler(async (req, res) => {
  const tour = await tourService.getPublicTourBySlug(req.params.slug);
  res.status(200).json(new ApiResponse(200, { tour }, "Tour package fetched"));
});

export const searchPublicTours = asyncHandler(async (req, res) => {
  const data = await tourService.searchPublicTours(req.body);
  res.status(200).json(new ApiResponse(200, data, "Tour search completed"));
});

export const calculateTourPrice = asyncHandler(async (req, res) => {
  const estimate = await calculateTourPriceEstimate(req.body);
  res
    .status(200)
    .json(new ApiResponse(200, estimate, "Tour price calculated"));
});

export const getPublicTourDepartures = asyncHandler(async (req, res) => {
  const departures = await tourService.getPublicTourDepartures(req.params.id);
  res
    .status(200)
    .json(new ApiResponse(200, { departures }, "Tour departures fetched"));
});

export const createTourEnquiry = asyncHandler(async (req, res) => {
  const enquiry = await tourService.createTourEnquiry(req.body, null);
  res
    .status(201)
    .json(new ApiResponse(201, { enquiry }, "Tour enquiry submitted"));
});

// Supplier Tours
export const createSupplierTour = asyncHandler(async (req, res) => {
  const tour = await tourService.createSupplierTour(req.user.id, req.body);
  res
    .status(201)
    .json(new ApiResponse(201, { tour }, "Tour package created as DRAFT"));
});

export const listSupplierTours = asyncHandler(async (req, res) => {
  const data = await tourService.listSupplierTours(req.user.id, {
    page: Number(req.query.page) || 1,
    limit: Math.min(100, Number(req.query.limit) || 20),
  });
  res.status(200).json(new ApiResponse(200, data, "Supplier tours fetched"));
});

export const updateSupplierTour = asyncHandler(async (req, res) => {
  const tour = await tourService.updateSupplierTour(
    req.user.id,
    req.params.id,
    req.body
  );
  res.status(200).json(new ApiResponse(200, { tour }, "Tour package updated"));
});

export const submitSupplierTour = asyncHandler(async (req, res) => {
  const tour = await tourService.submitSupplierTour(req.user.id, req.params.id);
  res
    .status(200)
    .json(new ApiResponse(200, { tour }, "Tour submitted for approval"));
});

export const upsertSupplierItinerary = asyncHandler(async (req, res) => {
  const tour = await tourService.upsertTourItinerary(
    req.user,
    req.params.id,
    req.body.itinerary,
    { supplierUserId: req.user.id }
  );
  res
    .status(200)
    .json(new ApiResponse(200, { tour }, "Tour itinerary updated"));
});

export const createSupplierTourPricing = asyncHandler(async (req, res) => {
  const pricing = await tourService.createTourPricing(
    req.user,
    req.params.id,
    req.body,
    { supplierUserId: req.user.id }
  );
  res
    .status(201)
    .json(new ApiResponse(201, { pricing }, "Tour pricing created"));
});

export const createSupplierDeparture = asyncHandler(async (req, res) => {
  const departure = await tourService.createTourDeparture(
    req.user,
    req.params.id,
    req.body,
    { supplierUserId: req.user.id }
  );
  res
    .status(201)
    .json(new ApiResponse(201, { departure }, "Tour departure created"));
});

// Admin
export const listAdminDestinations = asyncHandler(async (req, res) => {
  const data = await tourService.listAdminDestinations({
    page: Number(req.query.page) || 1,
    limit: Math.min(100, Number(req.query.limit) || 20),
    search: req.query.search,
  });
  res.status(200).json(new ApiResponse(200, data, "Destinations fetched"));
});

export const createDestination = asyncHandler(async (req, res) => {
  const destination = await tourService.createDestination(req.user, req.body);
  res
    .status(201)
    .json(new ApiResponse(201, { destination }, "Destination created"));
});

export const updateDestination = asyncHandler(async (req, res) => {
  const destination = await tourService.updateDestination(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { destination }, "Destination updated"));
});

export const listAdminTourCategories = asyncHandler(async (req, res) => {
  const categories = await tourService.listTourCategories({ activeOnly: false });
  res
    .status(200)
    .json(new ApiResponse(200, { categories }, "Tour categories fetched"));
});

export const createTourCategory = asyncHandler(async (req, res) => {
  const category = await tourService.createTourCategory(req.user, req.body);
  res
    .status(201)
    .json(new ApiResponse(201, { category }, "Tour category created"));
});

export const listAdminTours = asyncHandler(async (req, res) => {
  const data = await tourService.listAdminTours({
    page: Number(req.query.page) || 1,
    limit: Math.min(100, Number(req.query.limit) || 20),
    approvalStatus: req.query.approvalStatus,
    publicationStatus: req.query.publicationStatus,
    classification: req.query.classification,
  });
  res.status(200).json(new ApiResponse(200, data, "Tour packages fetched"));
});

export const adminCreateTour = asyncHandler(async (req, res) => {
  const tour = await tourService.adminCreateTour(req.user, req.body);
  res
    .status(201)
    .json(new ApiResponse(201, { tour }, "Tour package created successfully"));
});

export const adminUpdateTour = asyncHandler(async (req, res) => {
  const tour = await tourService.adminUpdateTour(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { tour }, "Tour package updated successfully"));
});

export const adminDeleteTour = asyncHandler(async (req, res) => {
  const result = await tourService.adminDeleteTour(req.user, req.params.id);
  res
    .status(200)
    .json(new ApiResponse(200, result, "Tour package deleted successfully"));
});

export const adminUpdateTourStatus = asyncHandler(async (req, res) => {
  const tour = await tourService.adminUpdateTourStatus(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { tour }, "Tour package status updated"));
});

export const listAdminEnquiries = asyncHandler(async (req, res) => {
  const data = await tourService.listAdminEnquiries({
    page: Number(req.query.page) || 1,
    limit: Math.min(100, Number(req.query.limit) || 20),
    status: req.query.status,
    assignedTo: req.query.assignedTo,
  });
  res.status(200).json(new ApiResponse(200, data, "Tour enquiries fetched"));
});

export const adminUpdateEnquiry = asyncHandler(async (req, res) => {
  const enquiry = await tourService.adminUpdateEnquiry(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { enquiry }, "Tour enquiry updated"));
});
