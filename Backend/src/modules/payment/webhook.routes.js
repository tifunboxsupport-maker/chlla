import { Router } from "express";
import * as paymentController from "./payment.controller.js";

const webhookRouter = Router();

webhookRouter.post("/razorpay", paymentController.razorpayWebhook);

export default webhookRouter;
