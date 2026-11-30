import { Router } from "express";
import {
  authenticate,
  authorizeUserTypes,
} from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as availabilityController from "./availability.controller.js";
import {
  createBlockSchema,
  idParamSchema,
  listAvailabilityQuerySchema,
  vehicleIdParamSchema,
} from "./availability.validator.js";

const supplierAvailabilityRouter = Router();

supplierAvailabilityRouter.use(authenticate, authorizeUserTypes("SUPPLIER"));

supplierAvailabilityRouter.get(
  "/",
  validate(listAvailabilityQuerySchema),
  availabilityController.listSupplierAvailability
);
supplierAvailabilityRouter.get(
  "/:vehicleId",
  validate(vehicleIdParamSchema),
  availabilityController.getSupplierVehicleCalendar
);
supplierAvailabilityRouter.post(
  "/block",
  validate(createBlockSchema),
  availabilityController.createSupplierBlock
);
supplierAvailabilityRouter.delete(
  "/:id",
  validate(idParamSchema),
  availabilityController.removeSupplierBlock
);

export default supplierAvailabilityRouter;
