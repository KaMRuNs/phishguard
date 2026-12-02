import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Check, CheckCircle2, Loader2, X } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  analyzeURL,
  errorMessage,
  getDatasetPreview,
  getDatasetStats,
  getEvaluation,
  getUnseenEvaluation,
} from "../services/api";
import useAsync from "../hooks/useAsync";
import { Badge, Card, Collapsible, Stat, Status, pct } from "../components/ui";

const MODEL_NAMES = {
  logistic_regression: "Logistic Regression",
  random_forest: "Random Forest",
};

const SAFETY_CHECKLIST = [
  "Links are never opened, fetched or resolved.",
  "The dataset's 50+ page-content columns (built by visiting the pages) are ignored. Only the URL and label columns are used.",
  "The test phishing links use made-up domains.",
  "Links are shown as plain text, never clickable.",
  "Gemini is optional and off unless the user clicks.",
];

const METRIC_DEFINITIONS = [
  ["Accuracy", "how often it is right overall."],
  ["Precision", "when it says phishing, how often that's true."],
  ["Recall", "how much phishing it catches."],
  ["False positive rate", "how often real sites get flagged."],
];

const LIMITATIONS = [
  "The AI models look only at the website name (host), not the rest of the link, so /login or ?id= doesn't change their score. Only the warning rules see the full link.",
  "Real sites with extra name parts (like accounts.google.com) are often wrongly flagged.",
  'It catches only about half of phishing sites (recall about 56%), so a "no obvious signs" result is not a guarantee.',
  "It can't see the page itself, the domain's age or its reputation.",
  "The unseen test is small (40 links) and written by the developer.",
  "Full details are documented in docs/methodology.md.",
];

function EmptyResultsNote({ command }) {
  return (
    <div className="space-y-3">
      <p className="text-slate-300 text-base">These results haven't been generated yet.</p>
      <Collapsible title="Developer note: how to generate these results">
        <pre className="text-sm font-mono text-slate-300 bg-slate-950/70 border border-slate-800 rounded-xl p-3 mt-2 overflow-x-auto">
          {command}
        </pre>
      </Collapsible>
    </div>
  );
}

function ConfusionTable({ cm }) {
  const [[tn, fp], [fn, tp]] = cm;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border border-slate-800 rounded-xl overflow-hidden">
        <thead className="bg-slate-950/60 text-slate-400">
          <tr>
            <th className="p-3 text-left font-medium">Actual \ Predicted</th>
            <th className="p-3 text-left font-medium">Predicted real</th>
            <th className="p-3 text-left font-medium">Predicted phishing</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          <tr>
            <th className="p-3 text-left text-slate-300 font-medium">Actual real</th>
            <td className="p-3 bg-sky-500/10">
              <div className="font-mono font-semibold text-slate-100">{tn.toLocaleString()}</div>
              <div className="text-xs text-slate-400">Real sites correctly passed</div>
            </td>
            <td className="p-3 bg-red-500/15">
              <div className="font-mono font-semibold text-red-200">{fp.toLocaleString()}</div>
              <div className="text-xs text-red-200/80">Real sites wrongly flagged</div>
            </td>
          </tr>
          <tr>
            <th className="p-3 text-left text-slate-300 font-medium">Actual phishing</th>
            <td className="p-3 bg-amber-500/15">
              <div className="font-mono font-semibold text-amber-200">{fn.toLocaleString()}</div>
              <div className="text-xs text-amber-200/80">Phishing missed</div>
            </td>
            <td className="p-3 bg-sky-500/10">
              <div className="font-mono font-semibold text-slate-100">{tp.toLocaleString()}</div>
              <div className="text-xs text-slate-400">Phishing caught</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export default function HowItWorks() {
  const location = useLocation();
  const navigate = useNavigate();

  const stats = useAsync(getDatasetStats);
  const preview = useAsync(() => getDatasetPreview(10));
  const evaluation = useAsync(getEvaluation);
  const unseen = useAsync(getUnseenEvaluation);

  const [explainingUrl, setExplainingUrl] = useState("");
  const [explainError, setExplainError] = useState("");

  useEffect(() => {
    if (location.hash) {
      const el = document.getElementById(location.hash.slice(1));
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }
  }, [location.hash]);

  const handleExplain = async (url) => {
    setExplainingUrl(url);
    setExplainError("");
    try {
      const res = await analyzeURL(url);
      navigate(`/scan/${res.analysis_id}`, { state: { result: res } });
    } catch (e) {
      setExplainError(errorMessage(e));
    } finally {
      setExplainingUrl("");
    }
  };

  const s = stats.data;
  const chart = s && [
    { name: "Phishing", value: s.phishing_samples, color: "#ef4444" },
    { name: "Legitimate", value: s.legitimate_samples, color: "#38bdf8" },
  ];

  const evalData = evaluation.data;
  const models = evalData ? Object.entries(evalData.models) : [];
  const headlineModel = evalData?.models?.random_forest || models[0]?.[1];
  const metricKeys = ["accuracy", "precision", "recall", "f1_score", "false_positive_rate"];

  const unseenRows = unseen.data?.rows || [];
  const unseenCounts = unseenRows.reduce(
    (acc, r) => {
      const flagged = r.risk_level === "medium" || r.risk_level === "high";
      if (r.actual === "legitimate" && !flagged) acc.tn += 1;
      else if (r.actual === "legitimate" && flagged) acc.fp += 1;
      else if (r.actual === "phishing" && !flagged) acc.fn += 1;
      else acc.tp += 1;
      return acc;
    },
    { tn: 0, fp: 0, fn: 0, tp: 0 }
  );

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl sm:text-4xl font-bold text-white">How PhishGuard works</h1>
        <p className="text-base text-slate-300">
          What data the detector learned from, how it keeps you safe, how well it performs, and where it falls short.
        </p>
      </div>

      {/* #data */}
      <section id="data" className="space-y-4 scroll-mt-6">
        <h2 className="text-2xl font-bold text-white">Training data</h2>
        <p className="text-base text-slate-300">
          We learned from about 432,000 websites: phishing sites from the PhiUSIIL research dataset and real sites from the Tranco top-sites list.
        </p>

        {stats.error ? (
          <Card>
            <EmptyResultsNote command="cd backend && python -m ml.preprocessing" />
          </Card>
        ) : (
          <Status loading={stats.loading} error={null}>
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
                        <Bar dataKey="value">
                          {chart.map((c) => (
                            <Cell key={c.name} fill={c.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <p className="text-sm text-slate-400 mt-3">
                    The dataset contains {s.phishing_samples.toLocaleString()} phishing hosts and {s.legitimate_samples.toLocaleString()} legitimate hosts, split {Object.entries(s.split_sizes).map(([k, v]) => `${k} (${v.toLocaleString()})`).join(", ")}.
                  </p>
                </Card>
              </>
            )}
          </Status>
        )}

        <Card title="Sample rows (random sample, changes on reload)">
          {preview.error ? (
            <EmptyResultsNote command="cd backend && python -m ml.preprocessing" />
          ) : (
            <Status loading={preview.loading} error={null}>
              {preview.data && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="py-2 pr-3 font-medium">Host (normalised)</th>
                        <th className="py-2 pr-3 font-medium">Label</th>
                        <th className="py-2 pr-3 font-medium">Source</th>
                        <th className="py-2 font-medium">Subdomains</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {preview.data.rows.map((r, i) => (
                        <tr key={i}>
                          <td className="py-2 pr-3 font-mono break-all max-w-md text-slate-200">{r.URL}</td>
                          <td className="py-2 pr-3"><Badge value={r.label} /></td>
                          <td className="py-2 pr-3 text-slate-300">{r.source}</td>
                          <td className="py-2 text-slate-300">{r.subdomain_count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Status>
          )}
        </Card>
      </section>

      {/* #safety */}
      <section id="safety" className="space-y-4 scroll-mt-6">
        <h2 className="text-2xl font-bold text-white">Safe handling</h2>
        <Card>
          <ul className="space-y-3">
            {SAFETY_CHECKLIST.map((item, i) => (
              <li key={i} className="flex items-start gap-3 text-base text-slate-200">
                <CheckCircle2 size={20} className="shrink-0 text-sky-400 mt-0.5" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      {/* #unseen */}
      <section id="unseen" className="space-y-4 scroll-mt-6">
        <h2 className="text-2xl font-bold text-white">Unseen-URL test</h2>
        <p className="text-base text-slate-300">
          40 hand-written links tested after training. Medium or high risk counts as flagged. Click Explain on any row to inspect the full decision.
        </p>

        {unseen.error ? (
          <Card>
            <EmptyResultsNote command="cd backend && python -m ml.evaluate" />
          </Card>
        ) : (
          <Status loading={unseen.loading} error={null}>
            {unseenRows.length > 0 && (
              <>
                <Card title="Unseen-test confusion matrix (40 links)">
                  <ConfusionTable cm={[[unseenCounts.tn, unseenCounts.fp], [unseenCounts.fn, unseenCounts.tp]]} />
                </Card>

                {explainError && (
                  <p className="text-sm text-red-300" role="alert">
                    {explainError}
                  </p>
                )}

                <Card title="All 40 unseen links">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-slate-400 border-b border-slate-800">
                        <tr>
                          <th className="py-2 pr-3 font-medium">URL (text only)</th>
                          <th className="py-2 pr-3 font-medium">Expected</th>
                          <th className="py-2 pr-3 font-medium">Verdict</th>
                          <th className="py-2 pr-3 font-medium">Match</th>
                          <th className="py-2 font-medium text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/80">
                        {unseenRows.map((r, i) => {
                          const flagged = r.risk_level === "medium" || r.risk_level === "high";
                          const correct = (r.actual === "phishing") === flagged;
                          const isBusy = explainingUrl === r.url;
                          return (
                            <tr key={i}>
                              <td className="py-2.5 pr-3 font-mono break-all max-w-sm text-slate-200">{r.url}</td>
                              <td className="py-2.5 pr-3 text-slate-300 capitalize">{r.actual}</td>
                              <td className="py-2.5 pr-3"><Badge value={r.risk_level} /></td>
                              <td className="py-2.5 pr-3">
                                {correct ? (
                                  <span className="inline-flex items-center gap-1 text-sky-300" aria-label="Correct">
                                    <Check size={16} aria-hidden="true" />
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-red-300" aria-label="Incorrect">
                                    <X size={16} aria-hidden="true" />
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 text-right">
                                <button
                                  type="button"
                                  disabled={Boolean(explainingUrl)}
                                  onClick={() => handleExplain(r.url)}
                                  className="inline-flex items-center justify-center gap-1.5 px-3 min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-sm font-medium disabled:opacity-50 cursor-pointer"
                                >
                                  {isBusy && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
                                  Explain
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </>
            )}
          </Status>
        )}
      </section>

      {/* #performance */}
      <section id="performance" className="space-y-4 scroll-mt-6">
        <h2 className="text-2xl font-bold text-white">Model performance</h2>

        {evaluation.error ? (
          <Card>
            <EmptyResultsNote command="cd backend && python -m ml.evaluate" />
          </Card>
        ) : (
          <Status loading={evaluation.loading} error={null}>
            {evalData && headlineModel && (
              <>
                <p className="text-base text-slate-200">
                  Correct on {Math.round(headlineModel.accuracy * 100)}% of {headlineModel.test_rows.toLocaleString()} test websites it had never seen.
                </p>

                <div className="grid md:grid-cols-2 gap-4">
                  {models.map(([k, v]) => (
                    <Card key={k} title={MODEL_NAMES[k] || k}>
                      <ConfusionTable cm={v.confusion_matrix} />
                    </Card>
                  ))}
                </div>

                <Card title="What the numbers mean">
                  <dl className="grid sm:grid-cols-2 gap-3 text-sm">
                    {METRIC_DEFINITIONS.map(([term, def]) => (
                      <div key={term} className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5">
                        <dt className="font-semibold text-slate-100">{term}</dt>
                        <dd className="text-slate-300 mt-0.5">{def}</dd>
                      </div>
                    ))}
                  </dl>
                </Card>

                <Collapsible title="All numbers">
                  <div className="overflow-x-auto pt-3">
                    <table className="w-full text-sm text-left">
                      <thead className="text-slate-400 border-b border-slate-800">
                        <tr>
                          <th className="py-2 pr-3 font-medium">Metric</th>
                          {models.map(([k]) => (
                            <th key={k} className="py-2 pr-3 font-medium">{MODEL_NAMES[k] || k}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/80">
                        {metricKeys.map((m) => (
                          <tr key={m}>
                            <td className="py-2 pr-3 text-slate-200 capitalize">{m.replaceAll("_", " ")}</td>
                            {models.map(([k, v]) => (
                              <td key={k} className="py-2 pr-3 font-mono text-slate-100">{pct(v[m])}</td>
                            ))}
                          </tr>
                        ))}
                        <tr>
                          <td className="py-2 pr-3 text-slate-200">Prediction time</td>
                          {models.map(([k, v]) => (
                            <td key={k} className="py-2 pr-3 font-mono text-slate-100">
                              {v.prediction_time_ms_per_sample.toFixed(4)} ms/sample
                            </td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </Collapsible>

                {evalData.feature_importance?.length > 0 && (
                  <Collapsible title="What the model pays most attention to">
                    <div className="pt-3">
                      <div style={{ height: 340 }}>
                        <ResponsiveContainer>
                          <BarChart data={evalData.feature_importance.slice(0, 12)} layout="vertical" margin={{ left: 120 }}>
                            <CartesianGrid stroke="#1e293b" />
                            <XAxis type="number" stroke="#94a3b8" />
                            <YAxis type="category" dataKey="feature" stroke="#94a3b8" width={150} />
                            <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #334155" }} />
                            <Bar dataKey="importance" fill="#6366f1" />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                      <p className="text-sm text-slate-400 mt-3">
                        Top signal: <span className="font-mono text-slate-200">{evalData.feature_importance[0].feature}</span>, followed by other host-level length, character, and subdomain counts.
                      </p>
                    </div>
                  </Collapsible>
                )}
              </>
            )}
          </Status>
        )}
      </section>

      {/* #limits */}
      <section id="limits" className="space-y-4 scroll-mt-6">
        <h2 className="text-2xl font-bold text-white">Limitations</h2>
        <Card>
          <ol className="list-decimal ml-5 space-y-2.5 text-base text-slate-200">
            {LIMITATIONS.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ol>
        </Card>
      </section>
    </div>
  );
}
