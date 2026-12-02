import { useCallback, useEffect, useState } from "react";
import { NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { BookOpen, History as HistoryIcon, Search, Shield } from "lucide-react";
import { checkHealth } from "./services/api";
import Home from "./pages/Home";
import ScanResult from "./pages/ScanResult";
import History from "./pages/History";
import HowItWorks from "./pages/HowItWorks";

const LINKS = [
  { to: "/", label: "Check a link", icon: Search },
  { to: "/history", label: "History", icon: HistoryIcon },
  { to: "/how-it-works", label: "How it works", icon: BookOpen },
];

function computeHealthState(data, failed) {
  if (failed || !data) {
    return {
      level: "red",
      dot: "bg-red-500",
      label: "Backend unreachable",
      tooltip: "Can't reach PhishGuard. Is the backend running?",
      aiStatus: "unavailable",
    };
  }
  if (data.status !== "ok" || !data.ml_models_loaded) {
    return {
      level: "red",
      dot: "bg-red-500",
      label: "Models not loaded",
      tooltip: "The detector isn't ready yet (ML models are missing).",
      aiStatus: data.ai_status || "unavailable",
    };
  }
  const warnings = [];
  if (!data.database_connected) warnings.push("database disconnected");
  if (data.ai_status !== "configured") warnings.push("Gemini AI not configured (using built-in template)");
  if (warnings.length > 0) {
    return {
      level: "amber",
      dot: "bg-amber-400",
      label: "Ready (partial)",
      tooltip: warnings.join("; "),
      aiStatus: data.ai_status || "unavailable",
    };
  }
  return {
    level: "green",
    dot: "bg-emerald-400",
    label: "System ready",
    tooltip: "API, ML models, database, and Gemini AI are ready.",
    aiStatus: data.ai_status,
  };
}

export default function App() {
  const location = useLocation();
  const [healthState, setHealthState] = useState({
    level: "amber",
    dot: "bg-slate-400",
    label: "Checking system…",
    tooltip: "Checking backend status",
    aiStatus: "unavailable",
  });

  const loadHealth = useCallback(async () => {
    try {
      const data = await checkHealth();
      setHealthState(computeHealthState(data, false));
    } catch {
      setHealthState(computeHealthState(null, true));
    }
  }, []);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  const isNarrow = location.pathname === "/" || location.pathname.startsWith("/scan/");
  const containerWidth = isNarrow ? "max-w-3xl" : "max-w-5xl";

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-800/80 bg-slate-950/80">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <NavLink to="/" className="flex items-center gap-2 font-bold text-lg text-white min-h-[44px]">
            <Shield className="text-indigo-400" size={22} aria-hidden="true" />
            <span>PhishGuard</span>
          </NavLink>
          <nav aria-label="Primary" className="flex flex-wrap gap-1.5">
            {LINKS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3.5 min-h-[44px] rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-indigo-600/25 text-indigo-200 border border-indigo-500/40"
                      : "text-slate-300 hover:text-white hover:bg-slate-900"
                  }`
                }
              >
                <Icon size={16} aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className={`${containerWidth} w-full mx-auto px-4 sm:px-6 py-6 flex-1`}>
        <Routes>
          <Route path="/" element={<Home healthState={healthState} onRetryHealth={loadHealth} />} />
          <Route path="/scan/:id" element={<ScanResult aiStatus={healthState.aiStatus} />} />
          <Route path="/history" element={<History />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/scanner" element={<Navigate to="/" replace />} />
          <Route path="/dataset" element={<Navigate to="/how-it-works#data" replace />} />
          <Route path="/evaluation" element={<Navigate to="/how-it-works#performance" replace />} />
        </Routes>
      </main>

      <footer className="border-t border-slate-800/80 bg-slate-950/60">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-400">
          <span>PhishGuard — URLs are analyzed as text only.</span>
          <button
            type="button"
            onClick={loadHealth}
            title={healthState.tooltip}
            className="inline-flex items-center gap-2 px-3 min-h-[44px] rounded-xl hover:bg-slate-900 text-slate-300 cursor-pointer"
          >
            <span className={`w-2.5 h-2.5 rounded-full ${healthState.dot}`} aria-hidden="true" />
            <span>{healthState.label}</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
