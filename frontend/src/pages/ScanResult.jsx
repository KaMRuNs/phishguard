import { Link, useLocation, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { getHistoryItem } from "../services/api";
import useAsync from "../hooks/useAsync";
import AnalysisResult from "../components/AnalysisResult";
import { Status } from "../components/ui";

export default function ScanResult({ aiStatus }) {
  const { id } = useParams();
  const location = useLocation();
  const passedResult = location.state?.result;
  const shouldFetch = !passedResult || String(passedResult.analysis_id) !== String(id);

  const { data, loading, error } = useAsync(
    () => (shouldFetch ? getHistoryItem(id) : Promise.resolve(passedResult)),
    [id]
  );

  const result = shouldFetch ? data : passedResult;

  return (
    <div className="space-y-4">
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-indigo-300 hover:text-indigo-200 min-h-[44px]"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Check another link
        </Link>
      </div>

      <Status loading={shouldFetch && loading} error={shouldFetch ? error : null}>
        {result && <AnalysisResult result={result} aiStatus={aiStatus} />}
      </Status>
    </div>
  );
}
