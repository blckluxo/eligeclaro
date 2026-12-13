import React from "react";
import type { PercentilesIngreso } from "@/types/sies";
import { formatCLPCompact } from "@/lib/format";

interface IncomeTrajectoryChartProps {
  ingresos: {
    ano_1: number | null;
    ano_2: number | null;
    ano_3: number | null;
    ano_4: number | null;
    ano_5: number | null;
  };
  percentiles1?: PercentilesIngreso;
  percentiles5?: PercentilesIngreso;
}

export function IncomeTrajectoryChart({
  ingresos,
  percentiles1,
  percentiles5,
}: IncomeTrajectoryChartProps) {
  const points = [
    { label: "1er año", val: ingresos.ano_1 },
    { label: "2° año", val: ingresos.ano_2 },
    { label: "3er año", val: ingresos.ano_3 },
    { label: "4° año", val: ingresos.ano_4 },
    { label: "5° año", val: ingresos.ano_5 },
  ];

  const validVals = points
    .map((p) => p.val)
    .filter((v): v is number => v !== null);

  if (validVals.length === 0) {
    return (
      <div className="rounded-lg border border-[#E6E3DC] bg-[#FAF9F6] p-6 text-sm text-[#57554F]">
        Sin serie suficiente de ingresos promedio para graficar esta carrera.
      </div>
    );
  }

  const allNums = [...validVals];
  if (percentiles1?.p10) allNums.push(percentiles1.p10);
  if (percentiles1?.p90) allNums.push(percentiles1.p90);
  if (percentiles5?.p10) allNums.push(percentiles5.p10);
  if (percentiles5?.p90) allNums.push(percentiles5.p90);

  const rawMax = Math.max(...allNums);
  const yMax = Math.ceil((rawMax * 1.12) / 500_000) * 500_000;
  const yMin = 0;

  const W = 560;
  const H = 220;
  const padL = 62;
  const padR = 24;
  const padT = 18;
  const padB = 34;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const xAt = (idx: number) => padL + (idx / 4) * innerW;
  const yAt = (val: number) =>
    padT + innerH - ((val - yMin) / (yMax - yMin || 1)) * innerH;

  const lineCoords = points
    .map((p, idx) => (p.val !== null ? { x: xAt(idx), y: yAt(p.val), val: p.val } : null))
    .filter((c): c is { x: number; y: number; val: number } => c !== null);

  const polyline = lineCoords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(yMax * t));

  const hasBand =
    percentiles1?.p25 != null &&
    percentiles1?.p75 != null &&
    percentiles5?.p25 != null &&
    percentiles5?.p75 != null;

  const bandPolygon = hasBand
    ? [
        `${xAt(0).toFixed(1)},${yAt(percentiles1!.p75!).toFixed(1)}`,
        `${xAt(4).toFixed(1)},${yAt(percentiles5!.p75!).toFixed(1)}`,
        `${xAt(4).toFixed(1)},${yAt(percentiles5!.p25!).toFixed(1)}`,
        `${xAt(0).toFixed(1)},${yAt(percentiles1!.p25!).toFixed(1)}`,
      ].join(" ")
    : null;

  return (
    <div className="space-y-3">
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto min-w-[420px]"
          role="img"
          aria-label="Trayectoria de ingreso bruto mensual promedio del primer al quinto año"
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

          {bandPolygon ? (
            <polygon points={bandPolygon} fill="#1B4FD8" fillOpacity="0.09" />
          ) : null}

          {lineCoords.length >= 2 ? (
            <polyline
              fill="none"
              stroke="#1B4FD8"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={polyline}
            />
          ) : null}

          {points.map((p, idx) => {
            const x = xAt(idx);
            return (
              <g key={p.label}>
                <text
                  x={x}
                  y={H - 10}
                  textAnchor="middle"
                  className="fill-[#57554F] text-[11px] font-medium"
                >
                  {p.label}
                </text>
                {p.val !== null ? (
                  <>
                    <circle
                      cx={x}
                      cy={yAt(p.val)}
                      r="4.5"
                      fill="#FFFFFF"
                      stroke="#1B4FD8"
                      strokeWidth="2.5"
                    />
                    <text
                      x={x}
                      y={yAt(p.val) - 10}
                      textAnchor="middle"
                      className="fill-[#141413] text-[10.5px] font-mono font-semibold"
                    >
                      {formatCLPCompact(p.val)}
                    </text>
                  </>
                ) : null}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57554F]">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#1B4FD8] inline-block" />
            <span>Ingreso promedio bruto mensual</span>
          </span>
          {hasBand ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-[#1B4FD8]/15 border border-[#1B4FD8]/30 inline-block" />
              <span>Rango intercuartil (P25–P75)</span>
            </span>
          ) : null}
        </div>
        <span className="font-mono text-[11px] text-[#7C7970]">
          Cifras SIES en pesos brutos mensuales
        </span>
      </div>
    </div>
  );
}
