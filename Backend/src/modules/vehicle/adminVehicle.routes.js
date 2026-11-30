import { Router } from "express";
import { requirePermission } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as vehicleController from "./vehicle.controller.js";
import {
  assignDriverSchema,
  createCategorySchema,
  idParamSchema,
  listVehiclesQuerySchema,
  updateCategorySchema,
  updateVehicleSchema,
  updateVehicleStatusSchema,
  vehicleDriverParamSchema,
  verifyVehicleSchema,
} from "./vehicle.validator.js";

const adminVehicleRouter = Router();

// Vehicle Categories
adminVehicleRouter.get(
  "/vehicle-categories",
  requirePermission("vehicles.read"),
  vehicleController.listAdminCategories
);
adminVehicleRouter.post(
  "/vehicle-categories",
  requirePermission("vehicles.manage"),
  validate(createCategorySchema),
  vehicleController.createCategory
);
adminVehicleRouter.patch(
  "/vehicle-categories/:id",
  requirePermission("vehicles.manage"),
  validate(updateCategorySchema),
  vehicleController.updateCategory
);
adminVehicleRouter.delete(
  "/vehicle-categories/:id",
  requirePermission("vehicles.manage"),
  validate(idParamSchema),
  vehicleController.deleteCategory
);

// Vehicles
adminVehicleRouter.get(
  "/vehicles",
  requirePermission("vehicles.read"),
  validate(listVehiclesQuerySchema),
  vehicleController.listAdminVehicles
);
adminVehicleRouter.get(
  "/vehicles/:id",
  requirePermission("vehicles.read"),
  validate(idParamSchema),
  vehicleController.getAdminVehicleById
);
adminVehicleRouter.patch(
  "/vehicles/:id",
  requirePermission("vehicles.manage"),
  validate(updateVehicleSchema),
  vehicleController.updateAdminVehicle
);
adminVehicleRouter.patch(
  "/vehicles/:id/verification",
  requirePermission("vehicles.verify"),
  validate(verifyVehicleSchema),
  vehicleController.verifyVehicle
);
adminVehicleRouter.patch(
  "/vehicles/:id/status",
  requirePermission("vehicles.manage"),
  validate(updateVehicleStatusSchema),
  vehicleController.updateAdminVehicleStatus
);
adminVehicleRouter.delete(
  "/vehicles/:id",
  requirePermission("vehicles.manage"),
  validate(idParamSchema),
  vehicleController.deleteAdminVehicle
);

// Driver association
adminVehicleRouter.post(
  "/vehicles/:id/assign-driver",
  requirePermission("vehicles.manage"),
  validate(assignDriverSchema),
  vehicleController.adminAssignDriver
);
adminVehicleRouter.delete(
  "/vehicles/:id/assign-driver/:driverId",
  requirePermission("vehicles.manage"),
  validate(vehicleDriverParamSchema),
  vehicleController.adminUnassignDriver
);

export default adminVehicleRouter;
