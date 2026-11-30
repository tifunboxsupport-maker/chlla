import { Router } from "express";
import { requirePermission } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as paymentController from "./payment.controller.js";
import {
  adminRefundActionSchema,
  idParamSchema,
  listPaymentsQuerySchema,
  listRefundsQuerySchema,
} from "./payment.validator.js";

const adminPaymentRouter = Router();

adminPaymentRouter.get(
  "/payments",
  requirePermission("payments.read"),
  validate(listPaymentsQuerySchema),
  paymentController.listAdminPayments
);
adminPaymentRouter.get(
  "/payments/:id",
  requirePermission("payments.read"),
  validate(idParamSchema),
  paymentController.getAdminPaymentById
);

adminPaymentRouter.get(
  "/refunds",
  requirePermission("payments.read"),
  validate(listRefundsQuerySchema),
  paymentController.listAdminRefunds
);
adminPaymentRouter.get(
  "/refunds/:id",
  requirePermission("payments.read"),
  validate(idParamSchema),
  paymentController.getRefundById
);
adminPaymentRouter.patch(
  "/refunds/:id/approve",
  requirePermission("refunds.manage"),
  validate(adminRefundActionSchema),
  paymentController.approveRefund
);
adminPaymentRouter.patch(
  "/refunds/:id/reject",
  requirePermission("refunds.manage"),
  validate(adminRefundActionSchema),
  paymentController.rejectRefund
);
adminPaymentRouter.post(
  "/refunds/:id/process",
  requirePermission("refunds.manage"),
  validate(adminRefundActionSchema),
  paymentController.processRefund
);

export default adminPaymentRouter;
