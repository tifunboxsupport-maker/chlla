import { useCallback, useEffect, useState } from "react";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Input from "../../components/common/Input";
import Modal from "../../components/common/Modal";
import Select from "../../components/common/Select";
import { EmptyState, ErrorState, LoadingState } from "../../components/common/StateViews";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { hasPermission } from "../../routes/AdminRoute";
import adminService from "../../services/admin.service";
import { extractApiError, formatDateTime } from "../../utils/formatters";

export default function AdminStaffPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const canManageRoles = hasPermission(user, "roles.manage");

  const [tab, setTab] = useState("users");
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [userModal, setUserModal] = useState({
    open: false,
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    userType: "ADMIN",
    roleNames: ["ADMIN_STAFF"],
  });
  const [roleModal, setRoleModal] = useState({
    open: false,
    name: "",
    description: "",
    permissionKeys: [],
  });
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [usersRes, rolesRes, permsRes] = await Promise.all([
        adminService.listUsers({ limit: 50 }),
        adminService.listRoles().catch(() => ({ data: [] })),
        adminService.listPermissions().catch(() => ({ data: [] })),
      ]);
      setUsers(usersRes.items || usersRes.users || usersRes.data || (Array.isArray(usersRes) ? usersRes : []));
      setRoles(Array.isArray(rolesRes) ? rolesRes : rolesRes.roles || rolesRes.data || []);
      setPermissions(Array.isArray(permsRes) ? permsRes : permsRes.permissions || permsRes.data || []);
    } catch (err) {
      setError(extractApiError(err, "Failed to load staff & roles"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleBlock = async (targetUser) => {
    try {
      await adminService.blockUser(targetUser._id, !targetUser.isBlocked);
      showToast(targetUser.isBlocked ? "User unblocked" : "User blocked", "success");
      loadData();
    } catch (err) {
      showToast(extractApiError(err, "Failed to update user block status"), "error");
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await adminService.createUser({
        firstName: userModal.firstName,
        lastName: userModal.lastName,
        email: userModal.email,
        phone: userModal.phone || undefined,
        password: userModal.password,
        userType: userModal.userType,
        roleNames: userModal.roleNames,
      });
      showToast("Staff/Admin user created", "success");
      setUserModal({
        open: false,
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        password: "",
        userType: "ADMIN",
        roleNames: ["ADMIN_STAFF"],
      });
      loadData();
    } catch (err) {
      showToast(extractApiError(err, "Failed to create user"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateRole = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await adminService.createRole({
        name: roleModal.name.toUpperCase().replace(/\s+/g, "_"),
        description: roleModal.description,
        permissionKeys: roleModal.permissionKeys,
      });
      showToast("Role created", "success");
      setRoleModal({ open: false, name: "", description: "", permissionKeys: [] });
      loadData();
    } catch (err) {
      showToast(extractApiError(err, "Failed to create role"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const togglePermission = (key) => {
    setRoleModal((prev) => ({
      ...prev,
      permissionKeys: prev.permissionKeys.includes(key)
        ? prev.permissionKeys.filter((k) => k !== key)
        : [...prev.permissionKeys, key],
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Staff & RBAC Roles</h1>
          <p className="text-sm text-slate-600">
            Manage platform administrators, operations staff, and granular role-based permissions.
          </p>
        </div>
        <div className="flex gap-2">
          {tab === "users" && (
            <Button onClick={() => setUserModal((prev) => ({ ...prev, open: true }))}>
              + Add Staff User
            </Button>
          )}
          {tab === "roles" && canManageRoles && (
            <Button onClick={() => setRoleModal((prev) => ({ ...prev, open: true }))}>
              + Create Role
            </Button>
          )}
          <Button variant="outline" onClick={loadData}>
            Refresh
          </Button>
        </div>
      </div>

      <div className="flex gap-2 rounded-lg bg-slate-100 p-1 w-fit">
        {[
          { id: "users", label: "Platform Users" },
          { id: "roles", label: "Roles & Permissions" },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              tab === item.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState label="Loading staff and roles..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : tab === "users" ? (
        users.length === 0 ? (
          <EmptyState title="No users found" description="Platform users will appear here." />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Assigned Roles</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Created</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {users.map((u) => (
                    <tr key={u._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {`${u.firstName || ""} ${u.lastName || ""}`.trim() || u.email}
                        </p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={u.userType === "ADMIN" ? "teal" : "slate"}>{u.userType}</Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        {Array.isArray(u.roles) && u.roles.length
                          ? u.roles.map((r) => (typeof r === "string" ? r : r.name)).join(", ")
                          : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={u.isBlocked ? "rose" : "emerald"}>
                          {u.isBlocked ? "Blocked" : "Active"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(u.createdAt)}</td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="sm"
                          variant={u.isBlocked ? "secondary" : "danger"}
                          onClick={() => handleToggleBlock(u)}
                        >
                          {u.isBlocked ? "Unblock" : "Block"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {roles.map((role) => (
            <Card key={role._id || role.name} className="p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-slate-900">{role.name}</h3>
                <Badge tone={role.isSystem ? "teal" : "slate"}>
                  {role.isSystem ? "System Role" : "Custom Role"}
                </Badge>
              </div>
              {role.description && <p className="text-xs text-slate-600">{role.description}</p>}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(role.permissions || []).map((perm) => {
                  const key = typeof perm === "string" ? perm : perm.key;
                  return (
                    <span
                      key={key}
                      className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                    >
                      {key}
                    </span>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={userModal.open}
        onClose={() => setUserModal((prev) => ({ ...prev, open: false }))}
        title="Create Admin / Staff User"
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="First Name"
              required
              value={userModal.firstName}
              onChange={(e) => setUserModal((prev) => ({ ...prev, firstName: e.target.value }))}
            />
            <Input
              label="Last Name"
              required
              value={userModal.lastName}
              onChange={(e) => setUserModal((prev) => ({ ...prev, lastName: e.target.value }))}
            />
          </div>
          <Input
            label="Email"
            type="email"
            required
            value={userModal.email}
            onChange={(e) => setUserModal((prev) => ({ ...prev, email: e.target.value }))}
          />
          <Input
            label="Phone"
            value={userModal.phone}
            onChange={(e) => setUserModal((prev) => ({ ...prev, phone: e.target.value }))}
          />
          <Input
            label="Temporary Password"
            type="password"
            required
            value={userModal.password}
            onChange={(e) => setUserModal((prev) => ({ ...prev, password: e.target.value }))}
          />
          <Select
            label="Assign Role"
            value={userModal.roleNames[0] || "ADMIN_STAFF"}
            onChange={(e) => setUserModal((prev) => ({ ...prev, roleNames: [e.target.value] }))}
          >
            {roles.length ? (
              roles.map((r) => (
                <option key={r.name} value={r.name}>
                  {r.name}
                </option>
              ))
            ) : (
              <>
                <option value="ADMIN_STAFF">ADMIN_STAFF</option>
                <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                <option value="OPERATIONS_MANAGER">OPERATIONS_MANAGER</option>
                <option value="FINANCE_MANAGER">FINANCE_MANAGER</option>
                <option value="SUPPORT_MANAGER">SUPPORT_MANAGER</option>
              </>
            )}
          </Select>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setUserModal((prev) => ({ ...prev, open: false }))}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating..." : "Create User"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={roleModal.open}
        onClose={() => setRoleModal({ open: false, name: "", description: "", permissionKeys: [] })}
        title="Create Custom RBAC Role"
      >
        <form onSubmit={handleCreateRole} className="space-y-4">
          <Input
            label="Role Name"
            required
            value={roleModal.name}
            onChange={(e) => setRoleModal((prev) => ({ ...prev, name: e.target.value }))}
            placeholder="e.g. CONTENT_AUDITOR"
          />
          <Input
            label="Description"
            value={roleModal.description}
            onChange={(e) => setRoleModal((prev) => ({ ...prev, description: e.target.value }))}
          />
          <div>
            <p className="mb-2 text-xs font-semibold uppercase text-slate-600">Permissions</p>
            <div className="grid max-h-48 grid-cols-2 gap-2 overflow-y-auto rounded-lg border border-slate-200 p-3 text-xs">
              {permissions.map((perm) => (
                <label key={perm._id || perm.key} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={roleModal.permissionKeys.includes(perm.key)}
                    onChange={() => togglePermission(perm.key)}
                  />
                  <span>{perm.key}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRoleModal({ open: false, name: "", description: "", permissionKeys: [] })}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating..." : "Create Role"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
