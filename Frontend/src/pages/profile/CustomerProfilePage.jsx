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
  const { user, refreshUser } = useAuth();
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
    if (user && user.userType !== "CUSTOMER") {
      setForm((prev) => ({ ...prev, fullName: user.fullName || "" }));
      setLoading(false);
      return;
    }
    let active = true;
    profileService
      .getCustomerProfile()
      .then((p) => {
        if (!active) return;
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
      .catch((err) => {
        if (active) toast.error(extractApiError(err, "Failed to load profile"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, toast]);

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
      <Card className="rounded-2xl p-4 sm:p-6">
        <h1 className="font-display text-xl font-black text-slate-900">My Profile</h1>
        <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
          Update your personal and contact information.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 grid gap-3.5 sm:grid-cols-2 sm:gap-4">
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

          <div className="flex justify-end pt-2 sm:col-span-2">
            <Button type="submit" disabled={saving} className="w-full rounded-xl sm:w-auto">
              {saving ? "Saving..." : "Save Profile"}
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}
