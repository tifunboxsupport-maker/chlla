import { ApiResponse } from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as adminService from "./admin.service.js";
import * as adminCrmService from "./adminCrm.service.js";

export const listUsers = asyncHandler(async (req, res) => {
  const data = await adminService.listUsers(req.query);
  res.status(200).json(new ApiResponse(200, data, "Users fetched"));
});

export const getUserById = asyncHandler(async (req, res) => {
  const data = await adminService.getUserById(req.params.id);
  res.status(200).json(new ApiResponse(200, data, "User details fetched"));
});

export const createUser = asyncHandler(async (req, res) => {
  const user = await adminService.createUserByAdmin(req.user, req.body);
  res
    .status(201)
    .json(new ApiResponse(201, { user }, "User created successfully"));
});

export const updateUser = asyncHandler(async (req, res) => {
  const user = await adminService.updateUserByAdmin(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { user }, "User updated successfully"));
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await adminService.updateUserStatus(
    req.user,
    req.params.id,
    req.body.accountStatus
  );
  res
    .status(200)
    .json(new ApiResponse(200, { user }, "User status updated successfully"));
});

export const blockUser = asyncHandler(async (req, res) => {
  const user = await adminService.blockOrUnblockUser(
    req.user,
    req.params.id,
    req.body
  );
  res.status(200).json(
    new ApiResponse(
      200,
      { user },
      req.body.blocked ? "User blocked successfully" : "User unblocked successfully"
    )
  );
});

export const deleteUser = asyncHandler(async (req, res) => {
  await adminService.softDeleteUser(req.user, req.params.id);
  res
    .status(200)
    .json(new ApiResponse(200, null, "User soft-deleted successfully"));
});

export const updateUserRoles = asyncHandler(async (req, res) => {
  const user = await adminService.updateUserRoles(
    req.user,
    req.params.id,
    req.body.roleNames
  );
  res
    .status(200)
    .json(new ApiResponse(200, { user }, "User roles updated successfully"));
});

export const listRoles = asyncHandler(async (req, res) => {
  const roles = await adminService.listRoles();
  res.status(200).json(new ApiResponse(200, { roles }, "Roles fetched"));
});

export const getRoleById = asyncHandler(async (req, res) => {
  const role = await adminService.getRoleById(req.params.id);
  res.status(200).json(new ApiResponse(200, { role }, "Role fetched"));
});

export const createRole = asyncHandler(async (req, res) => {
  const role = await adminService.createRole(req.user, req.body);
  res
    .status(201)
    .json(new ApiResponse(201, { role }, "Role created successfully"));
});

export const updateRole = asyncHandler(async (req, res) => {
  const role = await adminService.updateRole(req.user, req.params.id, req.body);
  res
    .status(200)
    .json(new ApiResponse(200, { role }, "Role updated successfully"));
});

export const deleteRole = asyncHandler(async (req, res) => {
  await adminService.deleteRole(req.user, req.params.id);
  res
    .status(200)
    .json(new ApiResponse(200, null, "Role deleted successfully"));
});

export const getRoleUsers = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const data = await adminService.getRoleUsers(req.params.id, { page, limit });
  res.status(200).json(new ApiResponse(200, data, "Role users fetched"));
});

export const updateRolePermissions = asyncHandler(async (req, res) => {
  const role = await adminService.updateRolePermissions(
    req.user,
    req.params.id,
    req.body
  );
  res
    .status(200)
    .json(
      new ApiResponse(200, { role }, "Role permissions updated successfully")
    );
});

export const listPermissions = asyncHandler(async (req, res) => {
  const data = await adminService.listPermissions();
  res.status(200).json(new ApiResponse(200, data, "Permissions fetched"));
});

export const getRolesForPermission = asyncHandler(async (req, res) => {
  const data = await adminService.getRolesForPermission(req.params.code);
  res
    .status(200)
    .json(new ApiResponse(200, data, "Roles for permission fetched"));
});

export const createPermission = asyncHandler(async (req, res) => {
  const permission = await adminService.createPermission(req.user, req.body);
  res
    .status(201)
    .json(
      new ApiResponse(201, { permission }, "Permission created successfully")
    );
});

export const getDashboardOverview = asyncHandler(async (req, res) => {
  const data = await adminService.getDashboardOverview();
  res
    .status(200)
    .json(new ApiResponse(200, data, "Dashboard overview fetched"));
});

export const getRecentActivity = asyncHandler(async (req, res) => {
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const activities = await adminService.getRecentActivity(limit);
  res
    .status(200)
    .json(new ApiResponse(200, { activities }, "Recent activity fetched"));
});

export const listActivityLogs = asyncHandler(async (req, res) => {
  const data = await adminService.listActivityLogs(req.query);
  res.status(200).json(new ApiResponse(200, data, "Activity logs fetched"));
});

export const listSupportTickets = asyncHandler(async (req, res) => {
  const data = await adminService.listAdminSupportTickets(req.query);
  res.status(200).json(new ApiResponse(200, data, "Support tickets fetched"));
});

export const getSupportTicketById = asyncHandler(async (req, res) => {
  const ticket = await adminService.getAdminSupportTicketById(req.params.id);
  res.status(200).json(new ApiResponse(200, { ticket }, "Support ticket fetched"));
});

export const updateSupportTicket = asyncHandler(async (req, res) => {
  const ticket = await adminService.updateAdminSupportTicket(
    req.user,
    req.params.id,
    req.body
  );
  res.status(200).json(new ApiResponse(200, { ticket }, "Support ticket updated"));
});

export const replySupportTicket = asyncHandler(async (req, res) => {
  const ticket = await adminService.replyAdminSupportTicket(
    req.user,
    req.params.id,
    req.body
  );
  res.status(200).json(new ApiResponse(200, { ticket }, "Reply sent to customer"));
});

export const addSupportTicketNote = asyncHandler(async (req, res) => {
  const internalNotes = await adminService.addAdminSupportTicketNote(
    req.user,
    req.params.id,
    req.body.note
  );
  res.status(201).json(new ApiResponse(201, { internalNotes }, "Internal note added"));
});

export const listCrmLeads = asyncHandler(async (req, res) => {
  const data = await adminCrmService.listCrmLeads(req.query);
  res.status(200).json(new ApiResponse(200, data, "CRM leads fetched"));
});

export const createCrmLead = asyncHandler(async (req, res) => {
  const lead = await adminCrmService.createCrmLead(req.user, req.body);
  res.status(201).json(new ApiResponse(201, { lead }, "CRM lead created"));
});

export const updateCrmLead = asyncHandler(async (req, res) => {
  const lead = await adminCrmService.updateCrmLead(
    req.user,
    req.params.id,
    req.body
  );
  res.status(200).json(new ApiResponse(200, { lead }, "CRM lead updated"));
});

export const getCrmReports = asyncHandler(async (req, res) => {
  const data = await adminCrmService.getCrmReports(req.query);
  res.status(200).json(new ApiResponse(200, data, "CRM reports fetched"));
});
