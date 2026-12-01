import { useState } from "react";
import { generateAISummary, errorMessage } from "../services/api";
import { Badge, Card } from "./ui";

const MODEL_NAMES = { logistic_regression: "Logistic Regression", random_forest: "Random Forest" };

function AISummary({ analysisId, initial }) {
  const [summary, setSummary] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const run = async () => {
    setLoading(true);
    setError("");
    try {
      setSummary(await generateAISummary(analysisId));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card title="AI Explanation">
      {!summary && (
        <button onClick={run} disabled={loading}
          className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 px-4 py-2 rounded-lg">
          {loading ? "Generating…" : "Generate AI summary"}
        </button>
      )}
      {error && <p className="text-red-400 mt-2">{error}</p>}
      {summary && (
        <div className="space-y-3">
          <p>{summary.summary}</p>
          <ul className="list-disc ml-5 text-slate-300">
            {summary.risk_explanation.map((r, i) => <li key={i}>{r}</li>)}
          </ul>
          <p><span className="text-slate-400">Potential impact: </span>{summary.potential_impact}</p>
          <div>
            <div className="text-slate-400">Recommendations</div>
            <ul className="list-disc ml-5">{summary.recommendations.map((r, i) => <li key={i}>{r}</li>)}</ul>
          </div>
          <p className="text-xs text-slate-500">
            Source: {summary.provider === "gemini" ? "Gemini AI" : "built-in template (Gemini unavailable or not configured)"}.
            The AI only explains the detector's findings; it does not change the classification.
          </p>
        </div>
      )}
    </Card>
  );
}

export default function AnalysisResult({ result }) {
  return (
    <div className="space-y-4">
      <Card>
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-slate-400 text-sm">Analysed URL (text only, never opened)</div>
            <div className="break-all font-mono text-sm">{result.url}</div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-slate-400 text-sm mb-1">Risk level</div>
            <Badge value={result.risk_level} />
          </div>
        </div>
      </Card>

      <div className="grid md:grid-cols-2 gap-4">
        {Object.entries(result.prediction).map(([k, v]) => (
          <Card key={k} title={MODEL_NAMES[k] || k}>
            <Badge value={v.label} />
            <div className="mt-3 text-slate-300">Phishing probability: {(v.probability * 100).toFixed(1)}%</div>
            <div className="h-2 bg-slate-800 rounded mt-2">
              <div className="h-2 rounded bg-red-500" style={{ width: `${v.probability * 100}%` }} />
            </div>
          </Card>
        ))}
      </div>

      <Card title="Warnings & rule findings">
        <ul className="list-disc ml-5 space-y-1">
          {result.safety_assessment.warnings.map((w, i) => <li key={i}>{w}</li>)}
        </ul>
        <p className="text-sm text-slate-400 mt-3">
          Rule status: {result.rule_based.status} ({result.rule_based.triggered_rules.length} rules triggered)
        </p>
      </Card>

      <AISummary key={result.analysis_id} analysisId={result.analysis_id} initial={result.ai_summary} />

      <Card title="Extracted features">
        <div className="grid sm:grid-cols-2 gap-x-8">
          {Object.entries(result.features).map(([k, v]) => (
            <div key={k} className="flex justify-between border-b border-slate-800 py-1.5 text-sm">
              <span className="text-slate-400">{k}</span>
              <span className="font-mono">{v}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
