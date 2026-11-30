import { Router } from "express";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as paymentController from "./payment.controller.js";
import { idParamSchema } from "./payment.validator.js";

const refundRouter = Router();

refundRouter.use(authenticate);

refundRouter.get("/my", paymentController.listCustomerRefunds);

refundRouter.get(
  "/:id",
  validate(idParamSchema),
  paymentController.getRefundById
);

export default refundRouter;
