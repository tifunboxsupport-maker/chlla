import { Link } from "react-router-dom";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";

export default function AdminCmsPlaceholderPage({
  title = "Module Coming Soon",
  description = "This administrative module does not have a live backend API implemented yet.",
  plannedEndpoints = [],
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
          <p className="text-sm text-slate-600">{description}</p>
        </div>
        <Badge tone="amber">Backend API Not Yet Implemented</Badge>
      </div>

      <Card className="p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">Honest Implementation Status</h2>
        <p className="text-sm text-slate-600">
          In accordance with platform architecture rules, no fake metrics or mock CRUD records are displayed here.
          Once the corresponding backend module is built and mounted under <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">/api/v1/admin/*</code>,
          this section will connect directly to live MongoDB records.
        </p>

        {plannedEndpoints.length > 0 && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
              Planned Backend Modules
            </p>
            <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
              {plannedEndpoints.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="pt-2">
          <Link to="/admin">
            <Button variant="outline">Back to Admin Overview</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
