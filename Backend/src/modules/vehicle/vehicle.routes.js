import { Router } from "express";
import { validate } from "../../middlewares/validate.js";
import * as vehicleController from "./vehicle.controller.js";
import { idParamSchema, listVehiclesQuerySchema } from "./vehicle.validator.js";

const publicVehicleRouter = Router();

publicVehicleRouter.get(
  "/vehicle-categories",
  vehicleController.listPublicCategories
);
publicVehicleRouter.get(
  "/vehicles",
  validate(listVehiclesQuerySchema),
  vehicleController.listPublicVehicles
);
publicVehicleRouter.get(
  "/vehicles/:id",
  validate(idParamSchema),
  vehicleController.getPublicVehicleById
);

export default publicVehicleRouter;
