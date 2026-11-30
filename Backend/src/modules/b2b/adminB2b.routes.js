import { Router } from "express";
import { requirePermission } from "../../middlewares/auth.middleware.js";
import * as adminB2bController from "./adminB2b.controller.js";

const adminB2bRouter = Router();

adminB2bRouter.get(
  "/b2b/agents",
  requirePermission("b2b.read"),
  adminB2bController.listAgents
);
adminB2bRouter.patch(
  "/b2b/agents/:id/config",
  requirePermission("b2b.manage"),
  adminB2bController.updateAgentConfig
);

adminB2bRouter.get(
  "/b2b/pricing",
  requirePermission("b2b.read"),
  adminB2bController.listPricingRules
);
adminB2bRouter.post(
  "/b2b/pricing",
  requirePermission("b2b.manage"),
  adminB2bController.createPricingRule
);
adminB2bRouter.patch(
  "/b2b/pricing/:id",
  requirePermission("b2b.manage"),
  adminB2bController.updatePricingRule
);
adminB2bRouter.delete(
  "/b2b/pricing/:id",
  requirePermission("b2b.manage"),
  adminB2bController.deletePricingRule
);

adminB2bRouter.get(
  "/b2b/bookings",
  requirePermission("b2b.read"),
  adminB2bController.listBookings
);
adminB2bRouter.get(
  "/b2b/commissions",
  requirePermission("b2b.read"),
  adminB2bController.listCommissions
);
adminB2bRouter.patch(
  "/b2b/commissions/:id",
  requirePermission("b2b.manage"),
  adminB2bController.updateCommissionStatus
);

adminB2bRouter.get(
  "/b2b/payouts",
  requirePermission("b2b.read"),
  adminB2bController.listPayouts
);
adminB2bRouter.patch(
  "/b2b/payouts/:id",
  requirePermission("b2b.manage"),
  adminB2bController.processPayout
);

adminB2bRouter.get(
  "/b2b/customers",
  requirePermission("b2b.read"),
  adminB2bController.listCustomers
);
adminB2bRouter.get(
  "/b2b/payments",
  requirePermission("b2b.read"),
  adminB2bController.listPayments
);
adminB2bRouter.patch(
  "/b2b/payments/:id/settle",
  requirePermission("b2b.manage"),
  adminB2bController.settlePlatformPayment
);
adminB2bRouter.get(
  "/b2b/reports",
  requirePermission("b2b.read"),
  adminB2bController.getReports
);
adminB2bRouter.post(
  "/b2b/announcements",
  requirePermission("b2b.manage"),
  adminB2bController.sendAnnouncement
);
adminB2bRouter.patch(
  "/b2b/vehicles/:id/commission",
  requirePermission("vehicles.read"),
  adminB2bController.updateVehicleCommission
);

export default adminB2bRouter;
