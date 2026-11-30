import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Input from "../../components/common/Input";
import Seo from "../../components/common/Seo";
import { EmptyState, LoadingState } from "../../components/common/StateViews";
import { useToast } from "../../context/ToastContext";
import { profileService } from "../../services/profile.service";
import { extractApiError } from "../../utils/formatters";

export default function SavedAddressesPage() {
  const toast = useToast();
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [newAddr, setNewAddr] = useState({
    label: "Home",
    addressLine: "",
    city: "",
    postalCode: "",
  });

  useEffect(() => {
    profileService
      .getCustomerProfile()
      .then((p) => setAddresses(p.savedAddresses || []))
      .catch((err) => toast.error(extractApiError(err, "Failed to load addresses")))
      .finally(() => setLoading(false));
  }, [toast]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newAddr.addressLine.trim()) return;
    setSaving(true);
    try {
      const updatedList = [...addresses, newAddr];
      const updated = await profileService.updateCustomerProfile({
        savedAddresses: updatedList,
      });
      setAddresses(updated.savedAddresses || []);
      setNewAddr({ label: "Home", addressLine: "", city: "", postalCode: "" });
      toast.success("Address saved!");
    } catch (err) {
      toast.error(extractApiError(err, "Failed to save address"));
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (idx) => {
    setSaving(true);
    try {
      const updatedList = addresses.filter((_, i) => i !== idx);
      const updated = await profileService.updateCustomerProfile({
        savedAddresses: updatedList,
      });
      setAddresses(updated.savedAddresses || []);
      toast.success("Address removed.");
    } catch (err) {
      toast.error(extractApiError(err, "Failed to remove address"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading saved addresses..." />;

  return (
    <>
      <Seo title="Saved Addresses" canonicalPath="/account/addresses" />
      <div className="space-y-6">
        <Card className="p-6">
          <h1 className="text-xl font-bold text-slate-900">Saved Addresses</h1>
          <form onSubmit={handleAdd} className="mt-4 grid gap-3 sm:grid-cols-4">
            <Input
              label="Label"
              value={newAddr.label}
              onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
            />
            <div className="sm:col-span-2">
              <Input
                label="Address Line"
                required
                placeholder="House / Street / Landmark"
                value={newAddr.addressLine}
                onChange={(e) =>
                  setNewAddr({ ...newAddr, addressLine: e.target.value })
                }
              />
            </div>
            <Input
              label="City"
              value={newAddr.city}
              onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
            />
            <div className="sm:col-span-4 flex justify-end">
              <Button type="submit" size="sm" disabled={saving}>
                <Plus className="h-4 w-4" />
                Add Address
              </Button>
            </div>
          </form>
        </Card>

        {addresses.length === 0 ? (
          <EmptyState
            title="No saved addresses"
            description="Add your home, office, or frequent pickup addresses above."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {addresses.map((addr, idx) => (
              <Card key={addr._id || idx} className="flex items-start justify-between p-4">
                <div>
                  <span className="text-xs font-bold uppercase text-teal-700">
                    {addr.label}
                  </span>
                  <p className="mt-1 text-sm font-medium text-slate-900">
                    {addr.addressLine}
                  </p>
                  {addr.city && (
                    <p className="text-xs text-slate-500">{addr.city}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleRemove(idx)}
                  aria-label="Remove address"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </Card>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
