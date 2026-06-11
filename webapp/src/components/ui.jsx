import React from "react";

export function Rag({ rag, size = "h-3 w-3" }) {
  const colours = { green: "bg-green-500", amber: "bg-amber-400", red: "bg-red-500", grey: "bg-slate-300" };
  return <span className={`inline-block rounded-full ${size} ${colours[rag] || colours.grey}`} title={rag} />;
}

export function Badge({ children, tone = "slate" }) {
  const tones = {
    slate: "bg-slate-100 text-slate-700",
    green: "bg-green-100 text-green-800",
    amber: "bg-amber-100 text-amber-800",
    red: "bg-red-100 text-red-800",
    blue: "bg-blue-100 text-blue-800",
  };
  return <span className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

export function Clause({ children }) {
  return <span className="clause">cl. {children}</span>;
}

export function Field({ label, children, hint, className = "" }) {
  return (
    <div className={className}>
      <label className="label">{label}</label>
      {children}
      {hint && <p className="mt-0.5 text-[11px] text-slate-400">{hint}</p>}
    </div>
  );
}

export function Section({ title, clause, right, children, intro }) {
  return (
    <div className="card mb-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="h2">
          {title} {clause && <Clause>{clause}</Clause>}
        </h2>
        {right}
      </div>
      {intro && <p className="mb-3 text-sm text-slate-500">{intro}</p>}
      {children}
    </div>
  );
}

export function ProgressBar({ value, total, tone = "bg-green-500" }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 flex-1 rounded bg-slate-200">
        <div className={`h-2 rounded ${tone}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-slate-500 whitespace-nowrap">{value}/{total}</span>
    </div>
  );
}

export function Alert({ tone = "red", children }) {
  const tones = {
    red: "border-red-300 bg-red-50 text-red-800",
    amber: "border-amber-300 bg-amber-50 text-amber-800",
    green: "border-green-300 bg-green-50 text-green-800",
    blue: "border-blue-300 bg-blue-50 text-blue-800",
  };
  return <div className={`mb-2 rounded border px-3 py-2 text-sm ${tones[tone]}`}>{children}</div>;
}

export function StagePipeline({ stages, index }) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      {stages.map((s, i) => (
        <React.Fragment key={s.key}>
          {i > 0 && <span className="text-slate-300">→</span>}
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
              i < index ? "bg-green-100 text-green-800"
              : i === index ? "bg-red-700 text-white"
              : "bg-slate-100 text-slate-400"
            }`}
          >
            {s.label}
          </span>
        </React.Fragment>
      ))}
    </div>
  );
}
