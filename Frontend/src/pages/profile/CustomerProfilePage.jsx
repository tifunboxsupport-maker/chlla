import { useEffect, useState } from "react";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Input from "../../components/common/Input";
import Select from "../../components/common/Select";
import Seo from "../../components/common/Seo";
import { LoadingState } from "../../components/common/StateViews";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { profileService } from "../../services/profile.service";
import { extractApiError } from "../../utils/formatters";

export default function CustomerProfilePage() {
  const { refreshUser } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    fullName: "",
    gender: "PREFER_NOT_TO_SAY",
    address: "",
    city: "",
    state: "",
    country: "",
    postalCode: "",
  });

  useEffect(() => {
    profileService
      .getCustomerProfile()
      .then((p) => {
        setForm({
          fullName: p.userId?.fullName || "",
          gender: p.gender || "PREFER_NOT_TO_SAY",
          address: p.address || "",
          city: p.city || "",
          state: p.state || "",
          country: p.country || "",
          postalCode: p.postalCode || "",
        });
      })
      .catch((err) => toast.error(extractApiError(err, "Failed to load profile")))
      .finally(() => setLoading(false));
  }, [toast]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await profileService.updateCustomerProfile(form);
      await refreshUser();
      toast.success("Profile updated successfully!");
    } catch (err) {
      toast.error(extractApiError(err, "Failed to update profile"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading profile..." />;

  return (
    <>
      <Seo title="My Profile" canonicalPath="/account/profile" />
      <Card className="p-6">
        <h1 className="text-xl font-bold text-slate-900">My Profile</h1>
        <p className="mt-1 text-sm text-slate-600">
          Update your personal and contact information.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
          <Input
            label="Full Name"
            required
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          />
          <Select
            label="Gender"
            value={form.gender}
            onChange={(e) => setForm({ ...form, gender: e.target.value })}
          >
            <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
            <option value="MALE">Male</option>
            <option value="FEMALE">Female</option>
            <option value="OTHER">Other</option>
          </Select>
          <div className="sm:col-span-2">
            <Input
              label="Street Address"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
          <Input
            label="City"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
          />
          <Input
            label="State"
            value={form.state}
            onChange={(e) => setForm({ ...form, state: e.target.value })}
          />
          <Input
            label="Country"
            value={form.country}
            onChange={(e) => setForm({ ...form, country: e.target.value })}
          />
          <Input
            label="Postal Code"
            value={form.postalCode}
            onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
          />

          <div className="sm:col-span-2 flex justify-end pt-2">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save Profile"}
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}
