import { ApiResponse } from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as customizationService from "./tourCustomization.service.js";

// Sightseeing
export const listSightseeingLocations = asyncHandler(async (req, res) => {
  const data = await customizationService.listSightseeingLocations(req.query);
  res.status(200).json(new ApiResponse(200, data, "Sightseeing locations fetched"));
});

export const createSightseeingLocation = asyncHandler(async (req, res) => {
  const location = await customizationService.createSightseeingLocation(req.body);
  res.status(201).json(new ApiResponse(201, { location }, "Sightseeing location created"));
});

export const updateSightseeingLocation = asyncHandler(async (req, res) => {
  const location = await customizationService.updateSightseeingLocation(req.params.id, req.body);
  res.status(200).json(new ApiResponse(200, { location }, "Sightseeing location updated"));
});

export const deleteSightseeingLocation = asyncHandler(async (req, res) => {
  await customizationService.deleteSightseeingLocation(req.params.id);
  res.status(200).json(new ApiResponse(200, {}, "Sightseeing location deleted"));
});

// Accommodation Categories
export const listAccommodationCategories = asyncHandler(async (_req, res) => {
  const categories = await customizationService.listAccommodationCategories();
  res.status(200).json(new ApiResponse(200, { categories }, "Accommodation categories fetched"));
});

export const createAccommodationCategory = asyncHandler(async (req, res) => {
  const category = await customizationService.createAccommodationCategory(req.body);
  res.status(201).json(new ApiResponse(201, { category }, "Accommodation category created"));
});

export const updateAccommodationCategory = asyncHandler(async (req, res) => {
  const category = await customizationService.updateAccommodationCategory(req.params.id, req.body);
  res.status(200).json(new ApiResponse(200, { category }, "Accommodation category updated"));
});

export const deleteAccommodationCategory = asyncHandler(async (req, res) => {
  await customizationService.deleteAccommodationCategory(req.params.id);
  res.status(200).json(new ApiResponse(200, {}, "Accommodation category deleted"));
});

// Room Categories
export const listRoomCategories = asyncHandler(async (_req, res) => {
  const rooms = await customizationService.listRoomCategories();
  res.status(200).json(new ApiResponse(200, { rooms }, "Room categories fetched"));
});

export const createRoomCategory = asyncHandler(async (req, res) => {
  const room = await customizationService.createRoomCategory(req.body);
  res.status(201).json(new ApiResponse(201, { room }, "Room category created"));
});

export const updateRoomCategory = asyncHandler(async (req, res) => {
  const room = await customizationService.updateRoomCategory(req.params.id, req.body);
  res.status(200).json(new ApiResponse(200, { room }, "Room category updated"));
});

export const deleteRoomCategory = asyncHandler(async (req, res) => {
  await customizationService.deleteRoomCategory(req.params.id);
  res.status(200).json(new ApiResponse(200, {}, "Room category deleted"));
});

// Add-on Categories
export const listAddonCategories = asyncHandler(async (_req, res) => {
  const categories = await customizationService.listAddonCategories();
  res.status(200).json(new ApiResponse(200, { categories }, "Add-on categories fetched"));
});

export const createAddonCategory = asyncHandler(async (req, res) => {
  const category = await customizationService.createAddonCategory(req.body);
  res.status(201).json(new ApiResponse(201, { category }, "Add-on category created"));
});

export const updateAddonCategory = asyncHandler(async (req, res) => {
  const category = await customizationService.updateAddonCategory(req.params.id, req.body);
  res.status(200).json(new ApiResponse(200, { category }, "Add-on category updated"));
});

export const deleteAddonCategory = asyncHandler(async (req, res) => {
  await customizationService.deleteAddonCategory(req.params.id);
  res.status(200).json(new ApiResponse(200, {}, "Add-on category deleted"));
});

// Add-ons
export const listTourAddons = asyncHandler(async (req, res) => {
  const addons = await customizationService.listTourAddons(req.query);
  res.status(200).json(new ApiResponse(200, { addons }, "Tour add-ons fetched"));
});

export const createTourAddon = asyncHandler(async (req, res) => {
  const addon = await customizationService.createTourAddon(req.body);
  res.status(201).json(new ApiResponse(201, { addon }, "Tour add-on created"));
});

export const updateTourAddon = asyncHandler(async (req, res) => {
  const addon = await customizationService.updateTourAddon(req.params.id, req.body);
  res.status(200).json(new ApiResponse(200, { addon }, "Tour add-on updated"));
});

export const deleteTourAddon = asyncHandler(async (req, res) => {
  await customizationService.deleteTourAddon(req.params.id);
  res.status(200).json(new ApiResponse(200, {}, "Tour add-on deleted"));
});

// Tour-Specific Assignment & Itinerary
export const updateTourAccommodationOptions = asyncHandler(async (req, res) => {
  const tour = await customizationService.updateTourAccommodationOptions(req.params.id, req.body);
  res.status(200).json(new ApiResponse(200, { tour }, "Tour accommodation options updated"));
});

export const updateTourStructuredItinerary = asyncHandler(async (req, res) => {
  const tour = await customizationService.updateTourStructuredItinerary(
    req.params.id,
    req.body.itinerary || []
  );
  res.status(200).json(new ApiResponse(200, { tour }, "Tour itinerary updated"));
});

// Public Customization
export const getPublicTourCustomization = asyncHandler(async (req, res) => {
  const customization = await customizationService.getPublicTourCustomization(req.params.id);
  res.status(200).json(new ApiResponse(200, { customization }, "Tour customization fetched"));
});
