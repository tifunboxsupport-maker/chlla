import { Router } from "express";
import {
  authenticate,
  authorizeUserTypes,
} from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as vehicleController from "./vehicle.controller.js";
import {
  assignDriverSchema,
  createVehicleSchema,
  idParamSchema,
  listVehiclesQuerySchema,
  updateVehicleSchema,
  updateVehicleStatusSchema,
  vehicleDriverParamSchema,
} from "./vehicle.validator.js";

const supplierVehicleRouter = Router();

supplierVehicleRouter.use(authenticate, authorizeUserTypes("SUPPLIER"));

supplierVehicleRouter.get(
  "/",
  validate(listVehiclesQuerySchema),
  vehicleController.listSupplierVehicles
);
supplierVehicleRouter.get(
  "/:id",
  validate(idParamSchema),
  vehicleController.getSupplierVehicleById
);
supplierVehicleRouter.post(
  "/",
  validate(createVehicleSchema),
  vehicleController.createSupplierVehicle
);
supplierVehicleRouter.patch(
  "/:id",
  validate(updateVehicleSchema),
  vehicleController.updateSupplierVehicle
);
supplierVehicleRouter.post(
  "/:id/submit",
  validate(idParamSchema),
  vehicleController.submitSupplierVehicle
);
supplierVehicleRouter.patch(
  "/:id/status",
  validate(updateVehicleStatusSchema),
  vehicleController.updateSupplierVehicleStatus
);
supplierVehicleRouter.post(
  "/:id/assign-driver",
  validate(assignDriverSchema),
  vehicleController.supplierAssignDriver
);
supplierVehicleRouter.delete(
  "/:id/assign-driver/:driverId",
  validate(vehicleDriverParamSchema),
  vehicleController.supplierUnassignDriver
);

export default supplierVehicleRouter;
