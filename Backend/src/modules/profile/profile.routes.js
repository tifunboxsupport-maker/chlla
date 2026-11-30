import { Router } from "express";
import {
  authenticate,
  authorizeUserTypes,
} from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as profileController from "./profile.controller.js";
import {
  updateB2BProfileSchema,
  updateCustomerProfileSchema,
  updateDriverProfileSchema,
  updateSupplierProfileSchema,
} from "./profile.validator.js";

const profileRouter = Router();

profileRouter.use(authenticate);

// Customer self-service
profileRouter.get(
  "/customer",
  authorizeUserTypes("CUSTOMER"),
  profileController.getCustomerProfile
);
profileRouter.patch(
  "/customer",
  authorizeUserTypes("CUSTOMER"),
  validate(updateCustomerProfileSchema),
  profileController.updateCustomerProfile
);

// Supplier self-service
profileRouter.get(
  "/supplier",
  authorizeUserTypes("SUPPLIER"),
  profileController.getSupplierProfile
);
profileRouter.patch(
  "/supplier",
  authorizeUserTypes("SUPPLIER"),
  validate(updateSupplierProfileSchema),
  profileController.updateSupplierProfile
);
profileRouter.post(
  "/supplier/submit",
  authorizeUserTypes("SUPPLIER"),
  profileController.submitSupplierProfile
);
profileRouter.get(
  "/supplier/drivers",
  authorizeUserTypes("SUPPLIER"),
  profileController.getSupplierDrivers
);

// Driver self-service
profileRouter.get(
  "/driver",
  authorizeUserTypes("DRIVER"),
  profileController.getDriverProfile
);
profileRouter.patch(
  "/driver",
  authorizeUserTypes("DRIVER"),
  validate(updateDriverProfileSchema),
  profileController.updateDriverProfile
);
profileRouter.post(
  "/driver/submit",
  authorizeUserTypes("DRIVER"),
  profileController.submitDriverProfile
);

// B2B self-service
profileRouter.get(
  "/b2b",
  authorizeUserTypes("B2B"),
  profileController.getB2BProfile
);
profileRouter.patch(
  "/b2b",
  authorizeUserTypes("B2B"),
  validate(updateB2BProfileSchema),
  profileController.updateB2BProfile
);
profileRouter.post(
  "/b2b/submit",
  authorizeUserTypes("B2B"),
  profileController.submitB2BProfile
);

export default profileRouter;
