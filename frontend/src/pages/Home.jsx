import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, Search } from "lucide-react";
import { analyzeURL, errorMessage, isCanceled } from "../services/api";
import { ErrorState } from "../components/ui";

const EXAMPLES = [
  {
    label: "Fake bank login",
    url: "http://secure-login-verify.examplebank-account.tk/update",
  },
  {
    label: "Normal site",
    url: "https://github.com/login",
  },
  {
    label: "Known weak spot",
    url: "https://accounts.google.com/signin",
  },
];

function classifyError(err) {
  const status = err?.response?.status;
  const detail = errorMessage(err);
  if (status === 422) {
    return { message: "That doesn't look like a link", detail, retryable: false };
  }
  if (status === 503) {
    return {
      message: "The detector isn't ready yet (models not loaded)",
      detail,
      retryable: true,
    };
  }
  return {
    message: "Can't reach PhishGuard. Is the backend running?",
    detail,
    retryable: true,
  };
}

export default function Home({ healthState, onRetryHealth }) {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => () => abortRef.current?.abort(), []);

  const isRed = healthState.level === "red";

  const submitUrl = async (targetUrl) => {
    const trimmed = targetUrl.trim();
    if (!trimmed || isRed) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    try {
      const res = await analyzeURL(trimmed, controller.signal);
      navigate(`/scan/${res.analysis_id}`, { state: { result: res } });
    } catch (err) {
      if (isCanceled(err)) return;
      setError(classifyError(err));
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
      }
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitUrl(url);
  };

  const handleChip = (exampleUrl) => {
    setUrl(exampleUrl);
    submitUrl(exampleUrl);
  };

  return (
    <div className="space-y-6 py-4 sm:py-8">
      <div className="space-y-2">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
          Check a link for warning signs
        </h1>
        <p className="text-base text-slate-300">
          Paste a link. We only read its text. We never open it.
        </p>
      </div>

      {isRed && (
        <ErrorState
          message={healthState.tooltip}
          onRetry={onRetryHealth}
        />
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <label htmlFor="url-input" className="sr-only">
            Link to check
          </label>
          <input
            id="url-input"
            type="text"
            autoFocus
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com/login"
            className="flex-1 min-h-[48px] px-4 py-3 rounded-2xl bg-slate-900/90 border border-slate-700 text-base text-slate-100 placeholder:text-slate-500 font-mono"
          />
          <button
            type="submit"
            disabled={isRed || !url.trim()}
            className="inline-flex items-center justify-center gap-2 px-6 min-h-[48px] rounded-2xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-base cursor-pointer shrink-0"
          >
            {loading ? (
              <Loader2 size={18} className="animate-spin" aria-hidden="true" />
            ) : (
              <Search size={18} aria-hidden="true" />
            )}
            <span>Check</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-slate-400 mr-1">Try an example:</span>
          {EXAMPLES.map((ex) => (
            <button
              key={ex.label}
              type="button"
              disabled={isRed}
              onClick={() => handleChip(ex.url)}
              className="px-3.5 min-h-[44px] rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700/80 text-sm text-slate-200 disabled:opacity-50 cursor-pointer"
            >
              {ex.label}
            </button>
          ))}
        </div>
      </form>

      {error && (
        <ErrorState
          message={error.message}
          detail={error.detail}
          onRetry={error.retryable ? () => submitUrl(url) : undefined}
        />
      )}
    </div>
  );
}
