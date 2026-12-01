import { useState } from "react";
import { analyzeURL, errorMessage } from "../services/api";
import AnalysisResult from "../components/AnalysisResult";
import { Card } from "../components/ui";

export default function Scanner() {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);
    try {
      setResult(await analyzeURL(url.trim()));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">URL Scanner</h1>
      <Card>
        <form onSubmit={submit}>
          <label className="block mb-2">Enter a URL to analyse</label>
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com/login"
            className="w-full p-3 rounded-lg bg-slate-800 border border-slate-700 mb-3 font-mono" />
          <button disabled={loading || !url.trim()}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-6 py-2.5 rounded-lg">
            {loading ? "Analysing…" : "Analyse URL"}
          </button>
          <p className="text-xs text-slate-500 mt-3">
            The URL is analysed purely as text. PhishGuard never visits or requests it.
          </p>
        </form>
      </Card>
      {error && <p className="text-red-400">{error}</p>}
      {result && <AnalysisResult result={result} />}
    </div>
  );
}
