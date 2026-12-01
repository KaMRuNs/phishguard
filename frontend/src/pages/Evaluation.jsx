import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getEvaluation } from "../services/api";
import useAsync from "../hooks/useAsync";
import { Card, Status, pct } from "../components/ui";

const NAMES = { logistic_regression: "Logistic Regression", random_forest: "Random Forest" };

function Matrix({ cm }) {
  const [[tn, fp], [fn, tp]] = cm;
  const cell = (v, bad) => (
    <td className={`p-3 text-center font-mono ${bad ? "bg-red-500/15" : "bg-emerald-500/15"}`}>{v.toLocaleString()}</td>
  );
  return (
    <table className="text-sm border border-slate-700">
      <thead>
        <tr><th className="p-2" /><th className="p-2 text-slate-400">Pred. legit</th><th className="p-2 text-slate-400">Pred. phishing</th></tr>
      </thead>
      <tbody>
        <tr><th className="p-2 text-slate-400 text-left">Actual legit</th>{cell(tn)}{cell(fp, true)}</tr>
        <tr><th className="p-2 text-slate-400 text-left">Actual phishing</th>{cell(fn, true)}{cell(tp)}</tr>
      </tbody>
    </table>
  );
}

export default function Evaluation() {
  const { data, error, loading } = useAsync(getEvaluation);
  const models = data && Object.entries(data.models);
  const metrics = ["accuracy", "precision", "recall", "f1_score", "false_positive_rate"];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Model Evaluation</h1>
      <Status loading={loading} error={error}>
        {data && (
          <>
            <Card title="Held-out test set metrics">
              <table className="w-full text-sm">
                <thead className="text-slate-400 text-left">
                  <tr><th className="py-1">Metric</th>{models.map(([k]) => <th key={k}>{NAMES[k]}</th>)}</tr>
                </thead>
                <tbody>
                  {metrics.map((m) => (
                    <tr key={m} className="border-t border-slate-800">
                      <td className="py-1.5">{m.replaceAll("_", " ")}</td>
                      {models.map(([k, v]) => <td key={k} className="font-mono">{pct(v[m])}</td>)}
                    </tr>
                  ))}
                  <tr className="border-t border-slate-800">
                    <td className="py-1.5">prediction time</td>
                    {models.map(([k, v]) => <td key={k} className="font-mono">{v.prediction_time_ms_per_sample.toFixed(4)} ms/sample</td>)}
                  </tr>
                </tbody>
              </table>
              <p className="text-xs text-slate-500 mt-2">Test rows: {models[0][1].test_rows.toLocaleString()}. Measured, not estimated.</p>
            </Card>

            <div className="grid md:grid-cols-2 gap-4">
              {models.map(([k, v]) => (
                <Card key={k} title={`Confusion matrix — ${NAMES[k]}`}><Matrix cm={v.confusion_matrix} /></Card>
              ))}
            </div>

            <Card title="Random Forest feature importance (top 12)">
              <div style={{ height: 340 }}>
                <ResponsiveContainer>
                  <BarChart data={data.feature_importance.slice(0, 12)} layout="vertical" margin={{ left: 120 }}>
                    <CartesianGrid stroke="#1e293b" />
                    <XAxis type="number" stroke="#94a3b8" />
                    <YAxis type="category" dataKey="feature" stroke="#94a3b8" width={150} />
                    <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #334155" }} />
                    <Bar dataKey="importance" fill="#6366f1" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </>
        )}
      </Status>
    </div>
  );
}
