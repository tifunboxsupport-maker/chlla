import { ApiResponse } from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { calculateHotelStayAvailabilityAndPrice } from "./hotelPricing.engine.js";
import * as hotelService from "./hotel.service.js";

// Public
export const listPublicHotels = asyncHandler(async (req, res) => {
  const data = await hotelService.listPublicHotels({
    city: req.query.city,
    category: req.query.category,
    page: Number(req.query.page) || 1,
    limit: Math.min(50, Number(req.query.limit) || 20),
  });
  res.status(200).json(new ApiResponse(200, data, "Hotels fetched"));
});

export const getPublicHotelBySlug = asyncHandler(async (req, res) => {
  const hotel = await hotelService.getPublicHotelBySlug(req.params.slug);
  res.status(200).json(new ApiResponse(200, { hotel }, "Hotel fetched"));
});

export const getPublicHotelRooms = asyncHandler(async (req, res) => {
  const rooms = await hotelService.getPublicHotelRooms(req.params.id);
  res.status(200).json(new ApiResponse(200, { rooms }, "Hotel rooms fetched"));
});

export const searchPublicHotels = asyncHandler(async (req, res) => {
  const data = await hotelService.searchPublicHotels(req.body);
  res.status(200).json(new ApiResponse(200, data, "Hotel search completed"));
});

export const checkHotelAvailability = asyncHandler(async (req, res) => {
  const result = await calculateHotelStayAvailabilityAndPrice(req.body);
  res
    .status(200)
    .json(new ApiResponse(200, result, "Hotel availability checked"));
});

// Supplier
export const createSupplierHotel = asyncHandler(async (req, res) => {
  const hotel = await hotelService.createSupplierHotel(req.user.id, req.body);
  res
    .status(201)
    .json(new ApiResponse(201, { hotel }, "Hotel created as DRAFT"));
});

export const listSupplierHotels = asyncHandler(async (req, res) => {
  const data = await hotelService.listSupplierHotels(req.user.id, {
    page: Number(req.query.page) || 1,
    limit: Math.min(100, Number(req.query.limit) || 20),
  });
  res.status(200).json(new ApiResponse(200, data, "Supplier hotels fetched"));
});

export const getSupplierHotelById = asyncHandler(async (req, res) => {
  const data = await hotelService.getSupplierHotelById(
    req.user.id,
    req.params.id
  );
  res.status(200).json(new ApiResponse(200, data, "Supplier hotel fetched"));
});

export const updateSupplierHotel = asyncHandler(async (req, res) => {
  const hotel = await hotelService.updateSupplierHotel(
    req.user.id,
    req.params.id,
    req.body
  );
  res.status(200).json(new ApiResponse(200, { hotel }, "Hotel updated"));
});

export const submitSupplierHotel = asyncHandler(async (req, res) => {
  const hotel = await hotelService.submitSupplierHotel(
    req.user.id,
    req.params.id
  );
  res
    .status(200)
    .json(new ApiResponse(200, { hotel }, "Hotel submitted for approval"));
});

export const createSupplierRoom = asyncHandler(async (req, res) => {
  const roomType = await hotelService.createRoomType(
    req.user,
    req.params.id,
    req.body,
    { supplierUserId: req.user.id }
  );
  res
    .status(201)
    .json(new ApiResponse(201, { roomType }, "Room type created"));
});

export const updateSupplierRoom = asyncHandler(async (req, res) => {
  const roomType = await hotelService.updateRoomType(
    req.user,
    req.params.id,
    req.body,
    { supplierUserId: req.user.id }
  );
  res
    .status(200)
    .json(new ApiResponse(200, { roomType }, "Room type updated"));
});

export const upsertSupplierInventory = asyncHandler(async (req, res) => {
  const records = await hotelService.upsertHotelInventory(
    req.user,
    req.params.id,
    req.body,
    { supplierUserId: req.user.id }
  );
  res
    .status(200)
    .json(
      new ApiResponse(200, { records }, "Hotel room inventory updated")
    );
});

export const getSupplierInventory = asyncHandler(async (req, res) => {
  const records = await hotelService.getHotelInventory(
    req.params.id,
    req.query,
    { supplierUserId: req.user.id }
  );
  res
    .status(200)
    .json(new ApiResponse(200, { records }, "Inventory calendar fetched"));
});

export const createSupplierPricingRule = asyncHandler(async (req, res) => {
  const rule = await hotelService.createHotelPricingRule(
    req.user,
    req.params.id,
    req.body,
    { supplierUserId: req.user.id }
  );
  res
    .status(201)
    .json(new ApiResponse(201, { rule }, "Hotel pricing rule created"));
});

// Admin
export const listAdminHotels = asyncHandler(async (req, res) => {
  const data = await hotelService.listAdminHotels({
    page: Number(req.query.page) || 1,
    limit: Math.min(100, Number(req.query.limit) || 20),
    search: req.query.search,
    city: req.query.city,
    status: req.query.status,
    category: req.query.category,
  });
  res.status(200).json(new ApiResponse(200, data, "Hotels fetched"));
});

export const getAdminHotelById = asyncHandler(async (req, res) => {
  const data = await hotelService.getAdminHotelById(req.params.id);
  res.status(200).json(new ApiResponse(200, data, "Hotel details fetched"));
});

export const adminUpdateHotel = asyncHandler(async (req, res) => {
  const hotel = await hotelService.adminUpdateHotel(
    req.user,
    req.params.id,
    req.body
  );
  res.status(200).json(new ApiResponse(200, { hotel }, "Hotel updated"));
});

export const adminUpdateHotelStatus = asyncHandler(async (req, res) => {
  const hotel = await hotelService.adminUpdateHotelStatus(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { hotel }, "Hotel status updated"));
});

export const getAdminInventory = asyncHandler(async (req, res) => {
  const records = await hotelService.getHotelInventory(
    req.params.id,
    req.query
  );
  res
    .status(200)
    .json(new ApiResponse(200, { records }, "Inventory calendar fetched"));
});

export const upsertAdminInventory = asyncHandler(async (req, res) => {
  const records = await hotelService.upsertHotelInventory(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { records }, "Inventory updated"));
});
