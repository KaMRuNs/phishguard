export const Card = ({ title, children, className = "" }) => (
  <section className={`bg-slate-900 border border-slate-800 rounded-xl p-5 ${className}`}>
    {title && <h2 className="text-lg font-semibold mb-3">{title}</h2>}
    {children}
  </section>
);

const RISK = {
  high: "bg-red-500/20 text-red-300 border-red-500/40",
  medium: "bg-amber-500/20 text-amber-300 border-amber-500/40",
  low: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
  phishing: "bg-red-500/20 text-red-300 border-red-500/40",
  legitimate: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
};

export const Badge = ({ value, label }) => (
  <span className={`inline-block px-2.5 py-0.5 rounded-full border text-xs font-medium uppercase ${RISK[value] || "bg-slate-700 border-slate-600"}`}>
    {label || value}
  </span>
);

export const Status = ({ loading, error, children }) => {
  if (loading) return <p className="text-slate-400">Loading…</p>;
  if (error) return <p className="text-red-400">{error}</p>;
  return children;
};

export const Stat = ({ label, value }) => (
  <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
    <div className="text-slate-400 text-sm">{label}</div>
    <div className="text-2xl font-semibold mt-1">{value}</div>
  </div>
);

export const pct = (x) => `${(x * 100).toFixed(2)}%`;
