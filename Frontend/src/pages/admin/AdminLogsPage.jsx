import { useCallback, useEffect, useState } from "react";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Input from "../../components/common/Input";
import { EmptyState, ErrorState, LoadingState } from "../../components/common/StateViews";
import { useDebouncedValue, useThrottledCallback } from "../../hooks/useDebounce";
import adminService from "../../services/admin.service";
import { extractApiError, formatDateTime } from "../../utils/formatters";

export default function AdminLogsPage() {
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 400);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await adminService.listActivityLogs({
        page,
        limit: 25,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
      });
      setLogs(res.items || res.logs || res.data || (Array.isArray(res) ? res : []));
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(extractApiError(err, "Failed to load activity logs"));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch]);

  const throttledRefresh = useThrottledCallback(loadLogs, 800);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Audit & Activity Logs</h1>
          <p className="text-sm text-slate-600">
            Immutable platform audit trail of admin actions, approvals, and system events.
          </p>
        </div>
        <Button variant="outline" onClick={throttledRefresh}>
          Refresh
        </Button>
      </div>

      <Card className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:w-80">
          <Input
            placeholder="Filter by action or module..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="text-xs text-slate-500">
          Total Events: <span className="font-semibold text-slate-900">{pagination.total}</span>
        </div>
      </Card>

      {loading ? (
        <LoadingState label="Loading activity logs..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadLogs} />
      ) : logs.length === 0 ? (
        <EmptyState title="No activity logs found" description="Admin actions will be recorded here automatically." />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Module / Entity</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {logs.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <Badge tone="slate">{log.action || "EVENT"}</Badge>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      <p className="font-medium">{log.module || log.entityType || "SYSTEM"}</p>
                      {log.entityId && <p className="text-xs text-slate-400">{log.entityId}</p>}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {log.actor?.email || log.user?.email || "System"}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 max-w-md">
                      {log.description || log.message || "—"}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </td>
                  </tr>
                ))}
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
