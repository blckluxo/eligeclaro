import React from "react";
import { formatCLPCompact } from "@/lib/format";

export const COMPARE_SERIES_COLORS = [
  "#1B4FD8",
  "#0E7C5B",
  "#B45309",
  "#7C3AED",
] as const;

export interface IncomeSeriesItem {
  id: string;
  label: string;
  sublabel?: string;
  color: string;
  ingresos: {
    ano_1: number | null;
    ano_2: number | null;
    ano_3: number | null;
    ano_4: number | null;
    ano_5: number | null;
  } | null;
}

const YEAR_KEYS = [
  { key: "ano_1", label: "1er año" },
  { key: "ano_2", label: "2° año" },
  { key: "ano_3", label: "3er año" },
  { key: "ano_4", label: "4° año" },
  { key: "ano_5", label: "5° año" },
] as const;

export function CompareIncomeChart({ series }: { series: IncomeSeriesItem[] }) {
  const validSeries = series.filter((s) => {
    if (!s.ingresos) return false;
    return YEAR_KEYS.some((yk) => s.ingresos?.[yk.key] !== null);
  });

  if (validSeries.length === 0) {
    return (
      <div className="bg-white border border-[#E6E3DC] rounded-2xl p-5 flex flex-col justify-center">
        <h3 className="text-sm font-bold text-[#141413]">
          Trayectoria salarial años 1 a 5
        </h3>
        <p className="text-xs text-[#57554F] mt-1">
          Las opciones seleccionadas no cuentan con serie histórica nacional publicada por el SIES.
        </p>
      </div>
    );
  }

  const allVals: number[] = [];
  for (const s of validSeries) {
    for (const yk of YEAR_KEYS) {
      const val = s.ingresos?.[yk.key];
      if (val !== null && val !== undefined) allVals.push(val);
    }
  }

  const rawMax = Math.max(...allVals, 1);
  const yMax = Math.ceil((rawMax * 1.1) / 500_000) * 500_000;

  const W = 520;
  const H = 220;
  const padL = 62;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const xAt = (idx: number) => padL + (idx / 4) * innerW;
  const yAt = (val: number) => padT + innerH - (val / (yMax || 1)) * innerH;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(yMax * t));

  return (
    <div className="bg-white border border-[#E6E3DC] rounded-2xl p-5 space-y-4">
      <div>
        <h3 className="text-base font-bold text-[#141413]">
          Ingresos brutos mensuales (Años 1 a 5)
        </h3>
        <p className="text-xs text-[#57554F] mt-0.5">
          Curvas nacionales SIES por carrera genérica (promedio bruto mensual).
        </p>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto min-w-[380px]"
          role="img"
          aria-label="Comparación de trayectoria salarial del primer al quinto año"
        >
          {ticks.map((tick) => {
            const y = yAt(tick);
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke="#E6E3DC"
                  strokeDasharray={tick === 0 ? undefined : "3 3"}
                  strokeWidth="1"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[#7C7970] text-[10px] font-mono"
                >
                  {tick === 0 ? "$0" : formatCLPCompact(tick)}
                </text>
              </g>
            );
          })}

          {YEAR_KEYS.map((yk, idx) => (
            <text
              key={yk.key}
              x={xAt(idx)}
              y={H - 10}
              textAnchor="middle"
              className="fill-[#57554F] text-[11px] font-medium"
            >
              {yk.label}
            </text>
          ))}

          {validSeries.map((s) => {
            const coords = YEAR_KEYS.map((yk, idx) => {
              const val = s.ingresos?.[yk.key];
              return val !== null && val !== undefined
                ? { x: xAt(idx), y: yAt(val), val }
                : null;
            }).filter((c): c is { x: number; y: number; val: number } => c !== null);

            const pts = coords
              .map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`)
              .join(" ");

            return (
              <g key={s.id}>
                {coords.length >= 2 ? (
                  <polyline
                    fill="none"
                    stroke={s.color}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={pts}
                  />
                ) : null}
                {coords.map((c, cIdx) => (
                  <circle
                    key={cIdx}
                    cx={c.x}
                    cy={c.y}
                    r="4"
                    fill="#FFFFFF"
                    stroke={s.color}
                    strokeWidth="2.2"
                  />
                ))}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Compact legend with exact 1° and 5° year values */}
      <div className="space-y-1.5 pt-2 border-t border-[#F3F1EC]">
        {series.map((s) => (
          <div
            key={s.id}
            className="flex items-center justify-between gap-3 text-xs"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: s.color }}
              />
              <span className="font-medium text-[#141413] truncate">
                {s.label}
              </span>
              {s.sublabel ? (
                <span className="text-[#7C7970] truncate hidden sm:inline">
                  · {s.sublabel}
                </span>
              ) : null}
            </div>
            <div className="font-mono text-[11px] text-[#57554F] tabular-nums shrink-0">
              {s.ingresos
                ? `1°: ${formatCLPCompact(s.ingresos.ano_1)} → 5°: ${formatCLPCompact(s.ingresos.ano_5)}`
                : "Sin serie"}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
