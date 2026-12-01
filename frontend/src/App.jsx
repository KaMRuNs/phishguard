import { NavLink, Route, Routes } from "react-router-dom";
import { Database, History as HistoryIcon, LayoutDashboard, LineChart, ScanSearch, ShieldCheck } from "lucide-react";
import Dashboard from "./pages/Dashboard";
import Scanner from "./pages/Scanner";
import Dataset from "./pages/Dataset";
import Evaluation from "./pages/Evaluation";
import History from "./pages/History";

const links = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/scanner", label: "Scanner", icon: ScanSearch },
  { to: "/dataset", label: "Dataset", icon: Database },
  { to: "/evaluation", label: "Evaluation", icon: LineChart },
  { to: "/history", label: "History", icon: HistoryIcon },
];

export default function App() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-800 bg-slate-900">
        <div className="max-w-5xl mx-auto px-6 py-3 flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-2 font-bold text-lg">
            <ShieldCheck className="text-blue-400" /> PhishGuard
          </div>
          <nav className="flex flex-wrap gap-1">
            {links.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} end={to === "/"}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm ${isActive ? "bg-slate-700" : "text-slate-400 hover:text-white"}`}>
                <Icon size={16} /> {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="max-w-5xl mx-auto p-6">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/scanner" element={<Scanner />} />
          <Route path="/dataset" element={<Dataset />} />
          <Route path="/evaluation" element={<Evaluation />} />
          <Route path="/history" element={<History />} />
        </Routes>
      </main>
    </div>
  );
}
