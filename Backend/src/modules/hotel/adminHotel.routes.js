import { Router } from "express";
import { requirePermission } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as hotelController from "./hotel.controller.js";
import {
  adminUpdateHotelStatusSchema,
  idParamSchema,
  updateHotelSchema,
  upsertInventorySchema,
} from "./hotel.validator.js";

const adminHotelRouter = Router();

adminHotelRouter.get(
  "/hotels",
  requirePermission("hotels.read"),
  hotelController.listAdminHotels
);
adminHotelRouter.get(
  "/hotels/:id",
  requirePermission("hotels.read"),
  validate(idParamSchema),
  hotelController.getAdminHotelById
);
adminHotelRouter.patch(
  "/hotels/:id",
  requirePermission("hotels.manage"),
  validate(updateHotelSchema),
  hotelController.adminUpdateHotel
);
adminHotelRouter.patch(
  "/hotels/:id/status",
  requirePermission("hotels.verify"),
  validate(adminUpdateHotelStatusSchema),
  hotelController.adminUpdateHotelStatus
);
adminHotelRouter.get(
  "/hotels/:id/inventory",
  requirePermission("hotels.read"),
  validate(idParamSchema),
  hotelController.getAdminInventory
);
adminHotelRouter.post(
  "/hotels/:id/inventory",
  requirePermission("hotels.manage"),
  validate(upsertInventorySchema),
  hotelController.upsertAdminInventory
);

export default adminHotelRouter;
