import { useState } from "react";
import { Sparkles } from "lucide-react";
import { generateAISummary } from "../services/api";
import { Badge, Card, Collapsible, ReasonChip, VerdictBanner } from "./ui";
import {
  ADVICE_BY_LEVEL,
  FEATURE_META,
  ML_FEATURE_NAMES,
  RULE_STATUS_LABELS,
  buildLocalSummary,
  buildReasonChips,
} from "./explain";

const MODEL_NAMES = {
  logistic_regression: "Logistic Regression",
  random_forest: "Random Forest",
};

function ExplanationCard({ result, aiStatus }) {
  const [summary, setSummary] = useState(result.ai_summary || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const localSummary = buildLocalSummary(result);
  const isGeminiConfigured = aiStatus === "configured";

  const requestDetailed = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await generateAISummary(result.analysis_id);
      setSummary(data);
    } catch {
      setError("Detailed explanation unavailable.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card title="Summary">
      <p className="text-base text-slate-200 leading-relaxed">{localSummary}</p>

      {!summary && (
        <div className="mt-4 pt-4 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center gap-3">
          <button
            type="button"
            onClick={requestDetailed}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-medium cursor-pointer shrink-0"
          >
            <Sparkles size={16} aria-hidden="true" />
            {loading ? "Generating…" : "Get a detailed AI explanation"}
          </button>
          <span className="text-sm text-slate-400">
            {isGeminiConfigured
              ? "Sends the detector's findings (not the link) to Google Gemini."
              : "Uses the built-in template."}
          </span>
        </div>
      )}

      {error && (
        <p className="text-sm text-amber-300 mt-3" role="alert">
          {error}
        </p>
      )}

      {summary && (
        <div className="mt-4 pt-4 border-t border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-indigo-300">
              {summary.provider === "gemini" ? "AI-written (Gemini)" : "Built-in explanation"}
            </span>
          </div>
          <p className="text-base text-slate-200">{summary.summary}</p>
          {summary.risk_explanation?.length > 0 && (
            <ul className="list-disc ml-5 space-y-1 text-sm text-slate-300">
              {summary.risk_explanation.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          )}
          {summary.potential_impact && (
            <p className="text-sm text-slate-300">
              <span className="font-medium text-slate-200">Potential impact: </span>
              {summary.potential_impact}
            </p>
          )}
          {summary.recommendations?.length > 0 && (
            <div>
              <div className="text-sm font-medium text-slate-200 mb-1">Recommendations</div>
              <ul className="list-disc ml-5 space-y-1 text-sm text-slate-300">
                {summary.recommendations.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

export default function AnalysisResult({ result, aiStatus }) {
  const chips = buildReasonChips(result);
  const advice = ADVICE_BY_LEVEL[result.risk_level] || ADVICE_BY_LEVEL.low;
  const ruleStatus = RULE_STATUS_LABELS[result.rule_based?.status] || result.rule_based?.status;

  return (
    <div className="space-y-4 animate-fade-in">
      <VerdictBanner riskLevel={result.risk_level} url={result.url} />

      <Card title="Why we think this">
        <div className="flex flex-wrap gap-2.5">
          {chips.map((c, idx) => (
            <div key={idx} className="inline-flex items-center gap-2">
              <ReasonChip text={c.text} tone={c.tone} />
              {c.supporting && (
                <span className="text-xs uppercase tracking-wide text-slate-400 font-medium">
                  supporting
                </span>
              )}
            </div>
          ))}
        </div>
      </Card>

      <Card title="What should I do?">
        <ol className="list-decimal ml-5 space-y-2 text-base text-slate-200">
          {advice.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
      </Card>

      <ExplanationCard key={result.analysis_id} result={result} aiStatus={aiStatus} />

      <Collapsible title="Technical details">
        <div className="space-y-6 pt-3">
          <div className="grid sm:grid-cols-2 gap-4">
            {Object.entries(result.prediction || {}).map(([k, v]) => (
              <div key={k} className="bg-slate-950/60 border border-slate-800 rounded-xl p-4">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-semibold text-base text-slate-100">
                    {MODEL_NAMES[k] || k}
                  </span>
                  <Badge value={v.label} />
                </div>
                <div className="text-sm text-slate-300">
                  Phishing probability: {(v.probability * 100).toFixed(1)}%
                </div>
                <div className="h-2 bg-slate-800 rounded-full mt-2 overflow-hidden">
                  <div
                    className={`h-2 rounded-full ${v.label === "phishing" ? "bg-red-500" : "bg-sky-400"}`}
                    style={{ width: `${Math.round(v.probability * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="text-sm text-slate-300">
            <span className="font-medium text-slate-200">Rule status: </span>
            {ruleStatus} ({result.rule_based?.triggered_rules?.length || 0} rules triggered)
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2 pr-3 font-medium">Feature</th>
                  <th className="py-2 pr-3 font-medium">Value</th>
                  <th className="py-2 pr-3 font-medium">Used by</th>
                  <th className="py-2 font-medium">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {Object.entries(result.features || {}).map(([key, val]) => {
                  const meta = FEATURE_META[key] || { label: key, hint: "" };
                  const isMl = ML_FEATURE_NAMES.has(key);
                  return (
                    <tr key={key}>
                      <td className="py-2 pr-3 text-slate-200">{meta.label}</td>
                      <td className="py-2 pr-3 font-mono text-slate-100">{String(val)}</td>
                      <td className="py-2 pr-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md text-xs font-medium ${
                            isMl
                              ? "bg-indigo-500/20 text-indigo-200 border border-indigo-500/30"
                              : "bg-slate-800 text-slate-300 border border-slate-700"
                          }`}
                        >
                          {isMl ? "used by AI models" : "rules only"}
                        </span>
                      </td>
                      <td className="py-2 text-slate-400">{meta.hint}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </Collapsible>
    </div>
  );
}
