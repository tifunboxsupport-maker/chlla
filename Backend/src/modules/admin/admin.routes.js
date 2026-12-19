import { Router } from "express";
import {
  authenticate,
  authorizeUserTypes,
  requirePermission,
} from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as adminController from "./admin.controller.js";
import * as adminProfilesController from "./adminProfiles.controller.js";
import adminVehicleRouter from "../vehicle/adminVehicle.routes.js";
import adminPricingRouter from "../pricing/adminPricing.routes.js";
import adminAvailabilityRouter from "../availability/adminAvailability.routes.js";
import adminBookingRouter from "../booking/adminBooking.routes.js";
import adminPaymentRouter from "../payment/adminPayment.routes.js";
import adminHotelRouter from "../hotel/adminHotel.routes.js";
import adminTourRouter from "../tour/adminTour.routes.js";
import adminNotificationRouter from "../notification/adminNotification.routes.js";
import adminPromotionRouter from "../promotion/adminPromotion.routes.js";
import adminReviewRouter from "../review/adminReview.routes.js";
import adminCmsRouter from "../cms/adminCms.routes.js";
import adminAnalyticsRouter from "../analytics/adminAnalytics.routes.js";
import adminB2bRouter from "../b2b/adminB2b.routes.js";
import {
  blockUserSchema,
  createPermissionSchema,
  createRoleSchema,
  createUserByAdminSchema,
  idParamSchema,
  listActivityLogsQuerySchema,
  listUsersQuerySchema,
  updateRolePermissionsSchema,
  updateRoleSchema,
  updateUserByAdminSchema,
  updateUserRolesSchema,
  updateUserStatusSchema,
} from "./admin.validator.js";
import {
  adminUpdateB2BSchema,
  adminUpdateCustomerSchema,
  adminUpdateDriverSchema,
  adminUpdateSupplierSchema,
  listB2BQuerySchema,
  listCustomersQuerySchema,
  listDriversQuerySchema,
  listSuppliersQuerySchema,
  verifyB2BSchema,
  verifyDriverSchema,
  verifySupplierSchema,
} from "./adminProfiles.validator.js";

const adminRouter = Router();

adminRouter.use(authenticate, authorizeUserTypes("ADMIN"));

// Admin Users
adminRouter.get(
  "/users",
  requirePermission("users.read"),
  validate(listUsersQuerySchema),
  adminController.listUsers
);

adminRouter.get(
  "/users/:id",
  requirePermission("users.read"),
  validate(idParamSchema),
  adminController.getUserById
);

adminRouter.post(
  "/users",
  requirePermission("users.create"),
  validate(createUserByAdminSchema),
  adminController.createUser
);

adminRouter.patch(
  "/users/:id",
  requirePermission("users.update"),
  validate(updateUserByAdminSchema),
  adminController.updateUser
);

adminRouter.patch(
  "/users/:id/status",
  requirePermission("users.update"),
  validate(updateUserStatusSchema),
  adminController.updateUserStatus
);

adminRouter.patch(
  "/users/:id/block",
  requirePermission("users.update"),
  validate(blockUserSchema),
  adminController.blockUser
);

adminRouter.delete(
  "/users/:id",
  requirePermission("users.delete"),
  validate(idParamSchema),
  adminController.deleteUser
);

adminRouter.patch(
  "/users/:id/roles",
  requirePermission("roles.manage"),
  validate(updateUserRolesSchema),
  adminController.updateUserRoles
);

// Roles
adminRouter.get(
  "/roles",
  requirePermission("roles.read"),
  adminController.listRoles
);

adminRouter.get(
  "/roles/:id",
  requirePermission("roles.read"),
  validate(idParamSchema),
  adminController.getRoleById
);

adminRouter.post(
  "/roles",
  requirePermission("roles.manage"),
  validate(createRoleSchema),
  adminController.createRole
);

adminRouter.patch(
  "/roles/:id",
  requirePermission("roles.manage"),
  validate(updateRoleSchema),
  adminController.updateRole
);

adminRouter.delete(
  "/roles/:id",
  requirePermission("roles.manage"),
  validate(idParamSchema),
  adminController.deleteRole
);

adminRouter.get(
  "/roles/:id/users",
  requirePermission("roles.read", "users.read"),
  validate(idParamSchema),
  adminController.getRoleUsers
);

adminRouter.patch(
  "/roles/:id/permissions",
  requirePermission("permissions.manage"),
  validate(updateRolePermissionsSchema),
  adminController.updateRolePermissions
);

// Permissions
adminRouter.get(
  "/permissions",
  requirePermission("roles.read"),
  adminController.listPermissions
);

adminRouter.get(
  "/permissions/:code/roles",
  requirePermission("roles.read"),
  adminController.getRolesForPermission
);

adminRouter.post(
  "/permissions",
  requirePermission("permissions.manage"),
  validate(createPermissionSchema),
  adminController.createPermission
);

// Dashboard
adminRouter.get(
  "/dashboard/overview",
  requirePermission("users.read"),
  adminController.getDashboardOverview
);

adminRouter.get(
  "/dashboard/recent-activity",
  requirePermission("users.read"),
  adminController.getRecentActivity
);

// Audit Logs (read-only)
adminRouter.get(
  "/activity-logs",
  requirePermission("audit.read"),
  validate(listActivityLogsQuerySchema),
  adminController.listActivityLogs
);

// Customers
adminRouter.get(
  "/customers",
  requirePermission("customers.read"),
  validate(listCustomersQuerySchema),
  adminProfilesController.listCustomers
);
adminRouter.get(
  "/customers/:id",
  requirePermission("customers.read"),
  validate(idParamSchema),
  adminProfilesController.getCustomerById
);
adminRouter.patch(
  "/customers/:id",
  requirePermission("customers.manage"),
  validate({ ...idParamSchema, ...adminUpdateCustomerSchema }),
  adminProfilesController.updateCustomer
);

// Suppliers
adminRouter.get(
  "/suppliers",
  requirePermission("suppliers.read"),
  validate(listSuppliersQuerySchema),
  adminProfilesController.listSuppliers
);
adminRouter.get(
  "/suppliers/:id",
  requirePermission("suppliers.read"),
  validate(idParamSchema),
  adminProfilesController.getSupplierById
);
adminRouter.patch(
  "/suppliers/:id",
  requirePermission("suppliers.manage"),
  validate({ ...idParamSchema, ...adminUpdateSupplierSchema }),
  adminProfilesController.updateSupplier
);
adminRouter.patch(
  "/suppliers/:id/verification",
  requirePermission("suppliers.verify"),
  validate({ ...idParamSchema, ...verifySupplierSchema }),
  adminProfilesController.verifySupplier
);

// Drivers
adminRouter.get(
  "/drivers",
  requirePermission("drivers.read"),
  validate(listDriversQuerySchema),
  adminProfilesController.listDrivers
);
adminRouter.get(
  "/drivers/:id",
  requirePermission("drivers.read"),
  validate(idParamSchema),
  adminProfilesController.getDriverById
);
adminRouter.patch(
  "/drivers/:id",
  requirePermission("drivers.manage"),
  validate({ ...idParamSchema, ...adminUpdateDriverSchema }),
  adminProfilesController.updateDriver
);
adminRouter.patch(
  "/drivers/:id/verification",
  requirePermission("drivers.verify"),
  validate({ ...idParamSchema, ...verifyDriverSchema }),
  adminProfilesController.verifyDriver
);

// B2B Accounts
adminRouter.get(
  "/b2b-accounts",
  requirePermission("b2b.read"),
  validate(listB2BQuerySchema),
  adminProfilesController.listB2BAccounts
);
adminRouter.get(
  "/b2b-accounts/:id",
  requirePermission("b2b.read"),
  validate(idParamSchema),
  adminProfilesController.getB2BAccountById
);
adminRouter.patch(
  "/b2b-accounts/:id",
  requirePermission("b2b.manage"),
  validate({ ...idParamSchema, ...adminUpdateB2BSchema }),
  adminProfilesController.updateB2BAccount
);
adminRouter.patch(
  "/b2b-accounts/:id/verification",
  requirePermission("b2b.verify"),
  validate({ ...idParamSchema, ...verifyB2BSchema }),
  adminProfilesController.verifyB2BAccount
);

// Support Tickets
adminRouter.get(
  "/support-tickets",
  requirePermission("support.read"),
  adminController.listSupportTickets
);
adminRouter.get(
  "/support-tickets/:id",
  requirePermission("support.read"),
  validate(idParamSchema),
  adminController.getSupportTicketById
);
adminRouter.patch(
  "/support-tickets/:id",
  requirePermission("support.manage"),
  validate(idParamSchema),
  adminController.updateSupportTicket
);
adminRouter.post(
  "/support-tickets/:id/reply",
  requirePermission("support.manage"),
  validate(idParamSchema),
  adminController.replySupportTicket
);
adminRouter.post(
  "/support-tickets/:id/notes",
  requirePermission("support.manage"),
  validate(idParamSchema),
  adminController.addSupportTicketNote
);
adminRouter.get(
  "/support/tickets",
  requirePermission("support.read"),
  adminController.listSupportTickets
);
adminRouter.get(
  "/support/tickets/:id",
  requirePermission("support.read"),
  validate(idParamSchema),
  adminController.getSupportTicketById
);
adminRouter.patch(
  "/support/tickets/:id",
  requirePermission("support.manage"),
  validate(idParamSchema),
  adminController.updateSupportTicket
);
adminRouter.post(
  "/support/tickets/:id/replies",
  requirePermission("support.manage"),
  validate(idParamSchema),
  adminController.replySupportTicket
);
adminRouter.post(
  "/support/tickets/:id/notes",
  requirePermission("support.manage"),
  validate(idParamSchema),
  adminController.addSupportTicketNote
);

// CRM Leads, Follow-ups & Sales Reports
adminRouter.get(
  "/crm/leads",
  requirePermission("bookings.read"),
  adminController.listCrmLeads
);
adminRouter.post(
  "/crm/leads",
  requirePermission("bookings.manage"),
  adminController.createCrmLead
);
adminRouter.patch(
  "/crm/leads/:id",
  requirePermission("bookings.manage"),
  validate(idParamSchema),
  adminController.updateCrmLead
);
adminRouter.get(
  "/crm/reports",
  requirePermission("reports.read"),
  adminController.getCrmReports
);

adminRouter.use("/", adminVehicleRouter);
adminRouter.use("/", adminPricingRouter);
adminRouter.use("/", adminAvailabilityRouter);
adminRouter.use("/", adminBookingRouter);
adminRouter.use("/", adminPaymentRouter);
adminRouter.use("/", adminHotelRouter);
adminRouter.use("/", adminTourRouter);
adminRouter.use("/", adminNotificationRouter);
adminRouter.use("/", adminPromotionRouter);
adminRouter.use("/", adminReviewRouter);
adminRouter.use("/", adminCmsRouter);
adminRouter.use("/", adminAnalyticsRouter);
adminRouter.use("/", adminB2bRouter);

export default adminRouter;
