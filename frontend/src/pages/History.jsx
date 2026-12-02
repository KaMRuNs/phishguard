import { useState } from "react";
import { Link } from "react-router-dom";
import { Trash2 } from "lucide-react";
import { deleteHistoryItem, errorMessage, getHistory } from "../services/api";
import useAsync from "../hooks/useAsync";
import { Badge, Card, ErrorState, Stat, Status } from "../components/ui";

export default function History() {
  const [tick, setTick] = useState(0);
  const { data, error, loading } = useAsync(getHistory, [tick]);
  const [err, setErr] = useState("");

  const items = data?.items || [];
  const count = (lvl) => items.filter((i) => i.risk_level === lvl).length;

  const remove = async (id) => {
    try {
      setErr("");
      await deleteHistoryItem(id);
      setTick((t) => t + 1);
    } catch (e) {
      setErr(errorMessage(e));
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold text-white">History</h1>
        <p className="text-base text-slate-300">Past link checks saved on this device.</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat label="Total checks" value={items.length} />
        <Stat label="High risk" value={count("high")} />
        <Stat label="Medium risk" value={count("medium")} />
        <Stat label="Low risk" value={count("low")} />
      </div>

      {err && <ErrorState message={err} />}

      <Card>
        <Status loading={loading} error={error}>
          {items.length === 0 ? (
            <p className="text-slate-300 text-base">
              No links checked yet.{" "}
              <Link to="/" className="text-indigo-300 hover:text-indigo-200 underline">
                Check a link
              </Link>
            </p>
          ) : (
            <ul className="divide-y divide-slate-800">
              {items.map((i) => (
                <li key={i.analysis_id} className="py-3 flex flex-wrap sm:flex-nowrap items-center gap-3">
                  <Badge value={i.risk_level} />
                  <Link
                    to={`/scan/${i.analysis_id}`}
                    className="truncate font-mono text-sm text-slate-200 hover:text-indigo-300 flex-1 min-w-0 py-2"
                  >
                    {i.url}
                  </Link>
                  <span className="text-sm text-slate-400 hidden sm:block shrink-0">
                    {new Date(i.created_at).toLocaleString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => remove(i.analysis_id)}
                    aria-label={`Delete ${i.url}`}
                    className="inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-xl text-red-300 hover:text-red-200 hover:bg-red-500/10 text-sm cursor-pointer shrink-0"
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Status>
      </Card>
    </div>
  );
}
