import React from "react";
import { formatNumber } from "@/lib/format";

export function EnrollmentBars({
  series,
  label = "Matrícula Pregrado 2021–2026",
}: {
  series: Record<string, number | null>;
  label?: string;
}) {
  const years = Object.keys(series).sort();
  const entries = years.map((y) => ({ year: y, val: series[y] ?? 0 }));
  const maxVal = Math.max(...entries.map((e) => e.val), 1);

  if (entries.every((e) => e.val === 0)) {
    return (
      <div className="text-xs text-[#7C7970] py-4">
        {label}: Sin registros de matrícula en este período.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="text-xs font-mono uppercase tracking-wider text-[#7C7970]">
        {label}
      </div>
      <div className="grid grid-cols-6 gap-2 items-end h-32 pt-4">
        {entries.map((e) => {
          const hPct = Math.max(4, Math.round((e.val / maxVal) * 100));
          return (
            <div key={e.year} className="flex flex-col items-center gap-1.5 h-full justify-end">
              <span className="text-[11px] font-mono text-[#141413] tabular-nums">
                {e.val > 0 ? formatNumber(e.val) : "—"}
              </span>
              <div className="w-full flex-1 flex items-end">
                <div
                  className="w-full rounded-t-md bg-[#1B4FD8]/85 hover:bg-[#1B4FD8] transition-colors"
                  style={{ height: `${hPct}%` }}
                  title={`${e.year}: ${formatNumber(e.val)}`}
                />
              </div>
              <span className="text-[11px] font-mono text-[#57554F]">{e.year}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function GenderSplitBar({
  mujeres,
  hombres,
  label = "Distribución por género",
}: {
  mujeres: number | null;
  hombres: number | null;
  label?: string;
}) {
  const m = mujeres ?? 0;
  const h = hombres ?? 0;
  const total = m + h;

  if (total === 0) {
    return (
      <div className="text-xs text-[#7C7970]">{label}: Sin dato</div>
    );
  }

  const mPct = Math.round((m / total) * 100);
  const hPct = 100 - mPct;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-[#57554F] font-medium">{label}</span>
        <span className="font-mono text-[#7C7970] tabular-nums">
          Total: {formatNumber(total)}
        </span>
      </div>
      <div className="w-full h-2.5 rounded-full overflow-hidden flex bg-[#F3F1EC]">
        <div
          className="bg-[#0F766E]"
          style={{ width: `${mPct}%` }}
          title={`Mujeres: ${mPct}%`}
        />
        <div
          className="bg-[#1B4FD8]"
          style={{ width: `${hPct}%` }}
          title={`Hombres: ${hPct}%`}
        />
      </div>
      <div className="flex items-center justify-between text-xs font-mono tabular-nums">
        <span className="text-[#0F766E]">
          Mujeres {mPct}% ({formatNumber(m)})
        </span>
        <span className="text-[#1B4FD8]">
          Hombres {hPct}% ({formatNumber(h)})
        </span>
      </div>
    </div>
  );
}
