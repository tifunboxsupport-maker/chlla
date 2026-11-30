import { Router } from "express";
import { requirePermission } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as availabilityController from "./availability.controller.js";
import {
  adminUpdateBlockSchema,
  createBlockSchema,
  idParamSchema,
  listAvailabilityQuerySchema,
  vehicleIdParamSchema,
} from "./availability.validator.js";

const adminAvailabilityRouter = Router();

adminAvailabilityRouter.get(
  "/vehicle-availability",
  requirePermission("vehicles.read"),
  validate(listAvailabilityQuerySchema),
  availabilityController.listAdminAvailability
);
adminAvailabilityRouter.get(
  "/vehicle-availability/:vehicleId",
  requirePermission("vehicles.read"),
  validate(vehicleIdParamSchema),
  availabilityController.getAdminVehicleCalendar
);
adminAvailabilityRouter.post(
  "/vehicle-availability/block",
  requirePermission("vehicles.manage"),
  validate(createBlockSchema),
  availabilityController.createAdminBlock
);
adminAvailabilityRouter.patch(
  "/vehicle-availability/:id",
  requirePermission("vehicles.manage"),
  validate(adminUpdateBlockSchema),
  availabilityController.updateAdminBlock
);
adminAvailabilityRouter.delete(
  "/vehicle-availability/:id",
  requirePermission("vehicles.manage"),
  validate(idParamSchema),
  availabilityController.deleteAdminBlock
);

export default adminAvailabilityRouter;
