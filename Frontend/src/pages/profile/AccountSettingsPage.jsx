import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Input from "../../components/common/Input";
import Modal from "../../components/common/Modal";
import Seo from "../../components/common/Seo";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { authService } from "../../services/auth.service";
import customerService from "../../services/customer.service";
import { extractApiError } from "../../utils/formatters";

export default function AccountSettingsPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
  });
  const [saving, setSaving] = useState(false);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteForm, setDeleteForm] = useState({ password: "", reason: "" });
  const [requestingDelete, setRequestingDelete] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authService.changePassword(form);
      setForm({ currentPassword: "", newPassword: "" });
      toast.success("Password updated successfully!");
    } catch (err) {
      toast.error(extractApiError(err, "Unable to change password"));
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const handleDeleteRequest = async (e) => {
    e.preventDefault();
    setRequestingDelete(true);
    try {
      const res = await customerService.requestAccountDeletion(deleteForm);
      toast.success(res.message || "Account deletion request submitted");
      setDeleteModalOpen(false);
      setDeleteForm({ password: "", reason: "" });
    } catch (err) {
      toast.error(extractApiError(err, "Unable to submit deletion request"));
    } finally {
      setRequestingDelete(false);
    }
  };

  return (
    <>
      <Seo title="Account Security & Settings" canonicalPath="/account/settings" />
      <div className="space-y-4 sm:space-y-6">
        <Card className="rounded-2xl p-4 sm:p-6">
          <h1 className="font-display text-xl font-black text-slate-900">
            Password &amp; Security
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Update your password to keep your account secure.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 max-w-md space-y-3.5 sm:space-y-4">
            <Input
              label="Current Password"
              type="password"
              required
              value={form.currentPassword}
              onChange={(e) =>
                setForm({ ...form, currentPassword: e.target.value })
              }
            />
            <Input
              label="New Password"
              type="password"
              required
              placeholder="Min 8 chars, upper, lower & number"
              value={form.newPassword}
              onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
            />
            <Button type="submit" disabled={saving} className="w-full rounded-xl sm:w-auto">
              {saving ? "Updating..." : "Change Password"}
            </Button>
          </form>
        </Card>

        <Card className="flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 className="text-base font-bold text-slate-900">Active Session</h2>
            <p className="text-xs text-slate-600 sm:text-sm">
              Signed in as <span className="font-medium text-slate-900">{user?.email}</span>.
            </p>
          </div>
          <Button variant="outline" onClick={handleLogout} className="w-full rounded-xl sm:w-auto">
            Sign Out
          </Button>
        </Card>

        <Card className="flex flex-col gap-3 rounded-2xl border-rose-200 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 className="text-base font-bold text-rose-700">Request Account Deletion</h2>
            <p className="text-xs text-slate-600 sm:text-sm">
              Submit a verified request to permanently close your customer account.
            </p>
          </div>
          <Button
            variant="danger"
            onClick={() => setDeleteModalOpen(true)}
            className="w-full rounded-xl sm:w-auto"
          >
            Request Deletion
          </Button>
        </Card>
      </div>

      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Confirm Account Deletion Request"
      >
        <form onSubmit={handleDeleteRequest} className="space-y-4">
          <p className="text-sm text-slate-600">
            For your security, please confirm your current password to submit an account deletion request.
          </p>
          <Input
            label="Current Password"
            type="password"
            required
            value={deleteForm.password}
            onChange={(e) => setDeleteForm({ ...deleteForm, password: e.target.value })}
          />
          <Input
            label="Reason (Optional)"
            value={deleteForm.reason}
            onChange={(e) => setDeleteForm({ ...deleteForm, reason: e.target.value })}
            placeholder="Let us know why you are leaving"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDeleteModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" disabled={requestingDelete}>
              {requestingDelete ? "Submitting..." : "Submit Request"}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
