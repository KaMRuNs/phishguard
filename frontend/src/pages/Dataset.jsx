import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getDatasetPreview, getDatasetStats } from "../services/api";
import useAsync from "../hooks/useAsync";
import { Badge, Card, Stat, Status } from "../components/ui";

export default function Dataset() {
  const stats = useAsync(getDatasetStats);
  const preview = useAsync(() => getDatasetPreview(10));
  const s = stats.data;
  const chart = s && [
    { name: "Phishing", value: s.phishing_samples, color: "#ef4444" },
    { name: "Legitimate", value: s.legitimate_samples, color: "#10b981" },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Dataset</h1>
      <Status loading={stats.loading} error={stats.error}>
        {s && (
          <>
            <div className="grid sm:grid-cols-4 gap-3">
              <Stat label="Samples (after dedup)" value={s.total_samples.toLocaleString()} />
              <Stat label="Phishing" value={s.phishing_samples.toLocaleString()} />
              <Stat label="Legitimate" value={s.legitimate_samples.toLocaleString()} />
              <Stat label="Duplicates removed" value={s.duplicate_count.toLocaleString()} />
            </div>
            <Card title="Class distribution">
              <div style={{ height: 220 }}>
                <ResponsiveContainer>
                  <BarChart data={chart}>
                    <CartesianGrid stroke="#1e293b" />
                    <XAxis dataKey="name" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #334155" }} />
                    <Bar dataKey="value">{chart.map((c) => <Cell key={c.name} fill={c.color} />)}</Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                Sources: UCI PhiUSIIL (raw URL only; page-derived columns excluded) + Tranco legitimate hosts. URLs are normalised to host level before training. Splits: {Object.entries(s.split_sizes).map(([k, v]) => `${k} ${v.toLocaleString()}`).join(" · ")}. Missing values: {s.missing_values}.
              </p>
            </Card>
          </>
        )}
      </Status>

      <Card title="Sample rows (random, truncated)">
        <Status loading={preview.loading} error={preview.error}>
          {preview.data && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-slate-400 text-left">
                  <tr><th className="py-1 pr-3">Host (normalised)</th><th>Label</th><th>Source</th><th>Subdomains</th></tr>
                </thead>
                <tbody>
                  {preview.data.rows.map((r, i) => (
                    <tr key={i} className="border-t border-slate-800">
                      <td className="py-1 pr-3 font-mono break-all max-w-md">{r.URL}</td>
                      <td><Badge value={r.label} /></td>
                      <td>{r.source}</td>
                      <td>{r.subdomain_count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Status>
      </Card>
    </div>
  );
}
