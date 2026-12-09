import { useCallback, useEffect, useState } from "react";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Input from "../../components/common/Input";
import { EmptyState, ErrorState, LoadingState } from "../../components/common/StateViews";
import { useDebouncedValue, useThrottledCallback } from "../../hooks/useDebounce";
import adminService from "../../services/admin.service";
import { extractApiError, formatDateTime } from "../../utils/formatters";

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 400);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await adminService.listCustomers({
        page,
        limit: 20,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
      });
      setCustomers(res.items || res.customers || res.data || (Array.isArray(res) ? res : []));
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(extractApiError(err, "Failed to load customers"));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch]);

  const throttledRefresh = useThrottledCallback(loadCustomers, 800);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Customers Management</h1>
          <p className="text-sm text-slate-600">
            View B2C customer accounts, loyalty status, and contact details.
          </p>
        </div>
        <Button variant="outline" onClick={throttledRefresh}>
          Refresh
        </Button>
      </div>

      <Card className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:w-80">
          <Input
            placeholder="Search customer name, email, or phone..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="text-xs text-slate-500">
          Total Customers: <span className="font-semibold text-slate-900">{pagination.total}</span>
        </div>
      </Card>

      {loading ? (
        <LoadingState label="Loading customers..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadCustomers} />
      ) : customers.length === 0 ? (
        <EmptyState title="No customers found" description="No registered customers matched your search." />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Email & Phone</th>
                  <th className="px-4 py-3">Account Status</th>
                  <th className="px-4 py-3">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {customers.map((cust) => {
                  const user = cust.user || cust;
                  return (
                    <tr key={cust._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {user.firstName ? `${user.firstName} ${user.lastName || ""}`.trim() : user.name || "Customer"}
                        </p>
                        <p className="text-xs text-slate-500">ID: {cust._id}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        <p>{user.email || "—"}</p>
                        <p className="text-xs text-slate-500">{user.phone || "No phone"}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={user.isBlocked ? "rose" : "emerald"}>
                          {user.isBlocked ? "Blocked" : user.status || "Active"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {formatDateTime(cust.createdAt || user.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
              <span>
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
