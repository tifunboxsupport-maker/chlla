import { Router } from "express";
import {
  authenticate,
  authorizeUserTypes,
} from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as customerController from "./customer.controller.js";
import {
  addWishlistItemSchema,
  createReviewSchema,
  createSupportTicketSchema,
  deleteRequestSchema,
  idParamSchema,
  replySupportTicketSchema,
  updateReviewSchema,
} from "./customer.validator.js";

const customerRouter = Router();

customerRouter.use(authenticate, authorizeUserTypes("CUSTOMER"));

customerRouter.get("/dashboard", customerController.getDashboard);

// Notifications
customerRouter.get("/notifications", customerController.listNotifications);
customerRouter.patch(
  "/notifications/read-all",
  customerController.markAllNotificationsRead
);
customerRouter.patch(
  "/notifications/:id/read",
  validate(idParamSchema),
  customerController.markNotificationRead
);

// Support tickets
customerRouter.get("/support-tickets", customerController.listSupportTickets);
customerRouter.post(
  "/support-tickets",
  validate(createSupportTicketSchema),
  customerController.createSupportTicket
);
customerRouter.get(
  "/support-tickets/:id",
  validate(idParamSchema),
  customerController.getSupportTicketById
);
customerRouter.post(
  "/support-tickets/:id/reply",
  validate(replySupportTicketSchema),
  customerController.replySupportTicket
);

// Reviews & Ratings
customerRouter.get("/reviews", customerController.listReviews);
customerRouter.post(
  "/reviews",
  validate(createReviewSchema),
  customerController.createReview
);
customerRouter.patch(
  "/reviews/:id",
  validate(updateReviewSchema),
  customerController.updateReview
);
customerRouter.delete(
  "/reviews/:id",
  validate(idParamSchema),
  customerController.deleteReview
);

// Wishlist / Saved items
customerRouter.get("/wishlist", customerController.listWishlist);
customerRouter.post(
  "/wishlist",
  validate(addWishlistItemSchema),
  customerController.addWishlistItem
);
customerRouter.delete(
  "/wishlist/:id",
  validate(idParamSchema),
  customerController.removeWishlistItem
);

// Account deletion request
customerRouter.post(
  "/profile/delete-request",
  validate(deleteRequestSchema),
  customerController.requestAccountDeletion
);

export default customerRouter;
