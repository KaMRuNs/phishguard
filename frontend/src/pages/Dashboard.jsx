import { Link } from "react-router-dom";
import { checkHealth, getHistory } from "../services/api";
import useAsync from "../hooks/useAsync";
import { Badge, Card, Stat, Status } from "../components/ui";

export default function Dashboard() {
  const health = useAsync(checkHealth);
  const hist = useAsync(getHistory);
  const items = hist.data?.items || [];
  const count = (lvl) => items.filter((i) => i.risk_level === lvl).length;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p className="text-slate-400">Intelligent phishing URL detection using rules, Logistic Regression and Random Forest, explained by Gemini AI.</p>

      <Card title="System status">
        <Status loading={health.loading} error={health.error}>
          {health.data && (
            <div className="grid sm:grid-cols-3 gap-3 text-sm">
              <div>API: <Badge value="low" label={health.data.status} /></div>
              <div>ML models: <Badge value={health.data.ml_models_loaded ? "low" : "high"} label={health.data.ml_models_loaded ? "loaded" : "missing"} /></div>
              <div>Database: <Badge value={health.data.database_connected ? "low" : "high"} label={health.data.database_connected ? "connected" : "down"} /></div>
              <div>Gemini AI: <Badge value={health.data.ai_status === "configured" ? "low" : "medium"} label={health.data.ai_status} /></div>
            </div>
          )}
        </Status>
      </Card>

      <div className="grid sm:grid-cols-4 gap-3">
        <Stat label="Total scans" value={items.length} />
        <Stat label="High risk" value={count("high")} />
        <Stat label="Medium risk" value={count("medium")} />
        <Stat label="Low risk" value={count("low")} />
      </div>

      <Card title="Recent scans">
        {items.length === 0 ? (
          <p className="text-slate-400">No scans yet. <Link to="/scanner" className="text-blue-400 underline">Scan a URL</Link></p>
        ) : (
          <ul className="divide-y divide-slate-800">
            {items.slice(0, 5).map((i) => (
              <li key={i.analysis_id} className="py-2 flex justify-between gap-3">
                <span className="truncate font-mono text-sm">{i.url}</span>
                <Badge value={i.risk_level} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
