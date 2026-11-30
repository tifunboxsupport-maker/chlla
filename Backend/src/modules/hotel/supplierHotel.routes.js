import { Router } from "express";
import {
  authenticate,
  authorizeUserTypes,
} from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as hotelController from "./hotel.controller.js";
import {
  createHotelPricingRuleSchema,
  createHotelSchema,
  createRoomTypeSchema,
  idParamSchema,
  updateHotelSchema,
  updateRoomTypeSchema,
  upsertInventorySchema,
} from "./hotel.validator.js";

const supplierHotelRouter = Router();

supplierHotelRouter.use(authenticate, authorizeUserTypes("SUPPLIER"));

supplierHotelRouter.post(
  "/hotels",
  validate(createHotelSchema),
  hotelController.createSupplierHotel
);
supplierHotelRouter.get("/hotels", hotelController.listSupplierHotels);
supplierHotelRouter.get(
  "/hotels/:id",
  validate(idParamSchema),
  hotelController.getSupplierHotelById
);
supplierHotelRouter.patch(
  "/hotels/:id",
  validate(updateHotelSchema),
  hotelController.updateSupplierHotel
);
supplierHotelRouter.post(
  "/hotels/:id/submit",
  validate(idParamSchema),
  hotelController.submitSupplierHotel
);
supplierHotelRouter.post(
  "/hotels/:id/rooms",
  validate(createRoomTypeSchema),
  hotelController.createSupplierRoom
);
supplierHotelRouter.patch(
  "/rooms/:id",
  validate(updateRoomTypeSchema),
  hotelController.updateSupplierRoom
);
supplierHotelRouter.post(
  "/hotels/:id/inventory",
  validate(upsertInventorySchema),
  hotelController.upsertSupplierInventory
);
supplierHotelRouter.get(
  "/hotels/:id/inventory",
  validate(idParamSchema),
  hotelController.getSupplierInventory
);
supplierHotelRouter.post(
  "/hotels/:id/pricing-rules",
  validate(createHotelPricingRuleSchema),
  hotelController.createSupplierPricingRule
);

export default supplierHotelRouter;
