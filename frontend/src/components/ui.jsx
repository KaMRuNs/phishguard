import { AlertTriangle, ChevronDown, Info, RotateCw, ShieldAlert } from "lucide-react";

export const Card = ({ title, children, className = "" }) => (
  <section className={`bg-slate-900/70 border border-slate-800 rounded-2xl p-5 sm:p-6 ${className}`}>
    {title && <h2 className="text-xl font-semibold text-slate-100 mb-3">{title}</h2>}
    {children}
  </section>
);

const LEVEL_STYLES = {
  high: {
    badge: "bg-red-500/20 text-red-200 border-red-500/50",
    banner: "bg-red-950/50 border-red-500/50 text-red-100",
    segment: "bg-red-500",
    icon: ShieldAlert,
    headline: "This link looks dangerous",
    caveat: "Don't open it or enter any details.",
    shortLabel: "High risk",
  },
  medium: {
    badge: "bg-amber-500/20 text-amber-200 border-amber-500/50",
    banner: "bg-amber-950/45 border-amber-500/50 text-amber-100",
    segment: "bg-amber-400",
    icon: AlertTriangle,
    headline: "Be careful with this link",
    caveat: "Some warning signs were found.",
    shortLabel: "Medium risk",
  },
  low: {
    badge: "bg-sky-500/15 text-sky-200 border-sky-500/45",
    banner: "bg-sky-950/40 border-sky-500/45 text-slate-100",
    segment: "bg-sky-400",
    icon: Info,
    headline: "No obvious warning signs",
    caveat: "That doesn't mean it's safe. We catch only about half of phishing links.",
    shortLabel: "Low risk",
  },
};

const EXTRA_BADGE_STYLES = {
  phishing: "bg-red-500/20 text-red-200 border-red-500/50",
  legitimate: "bg-sky-500/15 text-sky-200 border-sky-500/45",
};

export const Badge = ({ value, label }) => {
  const cfg = LEVEL_STYLES[value];
  const Icon = cfg?.icon;
  const cls = cfg?.badge || EXTRA_BADGE_STYLES[value] || "bg-slate-800 text-slate-200 border-slate-600";
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-sm font-medium ${cls}`}>
      {Icon && <Icon size={14} aria-hidden="true" />}
      <span>{label || cfg?.shortLabel || value}</span>
    </span>
  );
};

function renderUrlWithBoldHost(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname;
    if (!host) return rawUrl;
    const idx = rawUrl.indexOf(host);
    if (idx === -1) return rawUrl;
    return (
      <>
        <span className="text-slate-300">{rawUrl.slice(0, idx)}</span>
        <strong className="font-bold text-white underline decoration-slate-500/60 underline-offset-2">{host}</strong>
        <span className="text-slate-300">{rawUrl.slice(idx + host.length)}</span>
      </>
    );
  } catch {
    return rawUrl;
  }
}

export const VerdictBanner = ({ riskLevel, url }) => {
  const cfg = LEVEL_STYLES[riskLevel] || LEVEL_STYLES.low;
  const Icon = cfg.icon;
  const filled = riskLevel === "high" ? 3 : riskLevel === "medium" ? 2 : 1;

  return (
    <section
      role="status"
      aria-live="polite"
      className={`rounded-2xl border p-5 sm:p-6 ${cfg.banner}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="mt-0.5 shrink-0">
            <Icon size={28} aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold leading-snug">{cfg.headline}</h1>
            <p className="text-base mt-1 text-slate-200">{cfg.caveat}</p>
          </div>
        </div>

        <div className="shrink-0 flex flex-col sm:items-end gap-1.5" aria-label={`Risk level: ${cfg.shortLabel}`}>
          <span className="text-sm font-semibold">{cfg.shortLabel}</span>
          <div className="flex gap-1.5" aria-hidden="true">
            {[1, 2, 3].map((step) => (
              <span
                key={step}
                className={`h-2 w-8 rounded-full ${step <= filled ? cfg.segment : "bg-slate-800"}`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-white/10">
        <div className="text-sm text-slate-300 mb-1">Link checked (text only, never opened):</div>
        <div className="font-mono text-sm break-all bg-slate-950/60 border border-slate-800 rounded-xl px-3.5 py-2.5">
          {renderUrlWithBoldHost(url)}
        </div>
      </div>
    </section>
  );
};

export const ReasonChip = ({ text, tone = "warning" }) => {
  const styles =
    tone === "supporting"
      ? "bg-slate-800/80 border-slate-700 text-slate-200"
      : tone === "neutral"
        ? "bg-sky-950/40 border-sky-500/35 text-sky-200"
        : "bg-amber-950/40 border-amber-500/40 text-amber-100";

  return (
    <span className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-sm leading-snug ${styles}`}>
      {tone === "supporting" ? (
        <Info size={15} className="shrink-0 text-indigo-300" aria-hidden="true" />
      ) : tone === "neutral" ? (
        <Info size={15} className="shrink-0 text-sky-300" aria-hidden="true" />
      ) : (
        <AlertTriangle size={15} className="shrink-0 text-amber-300" aria-hidden="true" />
      )}
      <span>{text}</span>
    </span>
  );
};

export const Collapsible = ({ title, children, defaultOpen = false, className = "" }) => (
  <details
    open={defaultOpen}
    className={`group bg-slate-900/70 border border-slate-800 rounded-2xl ${className}`}
  >
    <summary className="flex items-center justify-between gap-3 px-5 sm:px-6 py-4 min-h-[44px] cursor-pointer list-none font-semibold text-base text-slate-100 rounded-2xl hover:bg-slate-800/40 focus-visible:outline-2 focus-visible:outline-indigo-400">
      <span>{title}</span>
      <ChevronDown
        size={18}
        aria-hidden="true"
        className="shrink-0 text-slate-400 transition-transform duration-150 group-open:rotate-180"
      />
    </summary>
    <div className="px-5 sm:px-6 pb-5 pt-1 border-t border-slate-800/80">{children}</div>
  </details>
);

export const InfoTip = ({ text }) => (
  <span className="inline-flex items-center gap-1.5 text-sm text-slate-400">
    <Info size={14} className="shrink-0 text-slate-400" aria-hidden="true" />
    <span>{text}</span>
  </span>
);

export const ErrorState = ({ message, detail, onRetry }) => (
  <div
    role="alert"
    className="bg-red-950/45 border border-red-500/45 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
  >
    <div>
      <p className="text-base font-medium text-red-100">{message}</p>
      {detail && <p className="text-sm text-red-200/80 mt-1">{detail}</p>}
    </div>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-400/40 text-red-100 text-sm font-medium shrink-0 cursor-pointer"
      >
        <RotateCw size={15} aria-hidden="true" />
        Retry
      </button>
    )}
  </div>
);

export const Status = ({ loading, error, children }) => {
  if (loading) return <p className="text-slate-400 text-base">Loading…</p>;
  if (error) return <ErrorState message={error} />;
  return children;
};

export const Stat = ({ label, value }) => (
  <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5">
    <div className="text-slate-400 text-sm">{label}</div>
    <div className="text-2xl font-semibold text-slate-100 mt-1">{value}</div>
  </div>
);

export const pct = (x) => `${(x * 100).toFixed(2)}%`;
