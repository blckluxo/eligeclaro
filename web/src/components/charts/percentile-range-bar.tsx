import React from "react";
import type { PercentilesIngreso } from "@/types/sies";
import { formatCLPCompact } from "@/lib/format";

export function PercentileRangeBar({
  title,
  percentiles,
  maxScale,
}: {
  title: string;
  percentiles: PercentilesIngreso;
  maxScale?: number;
}) {
  const { p10, p25, p50, p75, p90 } = percentiles;
  if (p10 === null && p50 === null && p90 === null) {
    return (
      <div className="rounded-lg border border-[#E6E3DC] bg-[#FAF9F6] p-4 text-xs text-[#7C7970]">
        {title}: Sin datos de percentiles publicados.
      </div>
    );
  }

  const ceiling = maxScale ?? Math.max(p90 ?? 0, p75 ?? 0, p50 ?? 0, 1);
  const pct = (val: number | null) =>
    val === null ? 0 : Math.min(100, Math.max(0, (val / ceiling) * 100));

  const leftWhisker = pct(p10);
  const boxLeft = pct(p25 ?? p10);
  const boxRight = pct(p75 ?? p90);
  const rightWhisker = pct(p90);
  const medianPos = pct(p50);

  return (
    <div className="rounded-xl border border-[#E6E3DC] bg-white p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-xs font-semibold text-[#141413] uppercase tracking-wider font-mono">
          {title}
        </h4>
        {p50 !== null ? (
          <span className="text-xs font-medium text-[#57554F]">
            Mediana (P50):{" "}
            <strong className="font-mono text-[#141413] tabular-nums">
              {formatCLPCompact(p50)}
            </strong>
          </span>
        ) : null}
      </div>

      <div className="relative h-7 flex items-center" aria-label={title}>
        {/* Track */}
        <div className="w-full h-1.5 rounded-full bg-[#F3F1EC]" />

        {/* P10-P90 whisker */}
        {p10 !== null && p90 !== null ? (
          <div
            className="absolute h-0.5 bg-[#9E9B93]"
            style={{
              left: `${leftWhisker}%`,
              width: `${Math.max(0, rightWhisker - leftWhisker)}%`,
            }}
          />
        ) : null}

        {/* P25-P75 interquartile box */}
        {p25 !== null && p75 !== null ? (
          <div
            className="absolute h-4 rounded bg-[#EEF3FF] border border-[#1B4FD8]/40"
            style={{
              left: `${boxLeft}%`,
              width: `${Math.max(1, boxRight - boxLeft)}%`,
            }}
          />
        ) : null}

        {/* Median marker */}
        {p50 !== null ? (
          <div
            className="absolute w-1 h-6 rounded-full bg-[#1B4FD8] -translate-x-1/2"
            style={{ left: `${medianPos}%` }}
            title={`Mediana: ${formatCLPCompact(p50)}`}
          />
        ) : null}
      </div>

      <div className="grid grid-cols-5 gap-2 text-center pt-1 border-t border-[#F3F1EC]">
        {[
          { label: "10% inf", val: p10 },
          { label: "25% inf", val: p25 },
          { label: "Mediana", val: p50, highlight: true },
          { label: "25% sup", val: p75 },
          { label: "10% sup", val: p90 },
        ].map((item) => (
          <div key={item.label}>
            <div className="text-[10px] text-[#7C7970]">{item.label}</div>
            <div
              className={`text-xs font-mono tabular-nums ${
                item.highlight ? "font-bold text-[#1B4FD8]" : "font-medium text-[#141413]"
              }`}
            >
              {formatCLPCompact(item.val)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
