import { useState } from "react";
import { deleteHistoryItem, errorMessage, getHistory, getHistoryItem } from "../services/api";
import useAsync from "../hooks/useAsync";
import AnalysisResult from "../components/AnalysisResult";
import { Badge, Card, Status } from "../components/ui";

export default function History() {
  const [tick, setTick] = useState(0);
  const { data, error, loading } = useAsync(getHistory, [tick]);
  const [selected, setSelected] = useState(null);
  const [err, setErr] = useState("");

  const open = async (id) => {
    try { setErr(""); setSelected(await getHistoryItem(id)); } catch (e) { setErr(errorMessage(e)); }
  };
  const remove = async (id) => {
    try {
      await deleteHistoryItem(id);
      if (selected?.analysis_id === id) setSelected(null);
      setTick((t) => t + 1);
    } catch (e) { setErr(errorMessage(e)); }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Analysis History</h1>
      {err && <p className="text-red-400">{err}</p>}
      <Card>
        <Status loading={loading} error={error}>
          {data?.items.length === 0 && <p className="text-slate-400">No analyses saved yet.</p>}
          <ul className="divide-y divide-slate-800">
            {data?.items.map((i) => (
              <li key={i.analysis_id} className="py-2 flex items-center gap-3">
                <Badge value={i.risk_level} />
                <button onClick={() => open(i.analysis_id)} className="truncate font-mono text-sm text-left flex-1 hover:text-blue-400">
                  {i.url}
                </button>
                <span className="text-xs text-slate-500 hidden sm:block">{new Date(i.created_at).toLocaleString()}</span>
                <button onClick={() => remove(i.analysis_id)} className="text-red-400 hover:text-red-300 text-sm">Delete</button>
              </li>
            ))}
          </ul>
        </Status>
      </Card>
      {selected && <AnalysisResult result={selected} />}
    </div>
  );
}
