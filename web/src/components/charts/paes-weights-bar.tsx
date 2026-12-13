import React from "react";

interface Ponderaciones {
  nem: number | null;
  ranking: number | null;
  lenguaje: number | null;
  matematicas_1: number | null;
  matematicas_2: number | null;
  historia: number | null;
  ciencias: number | null;
  otros: number | null;
}

const SEGMENTS: Array<{ key: keyof Ponderaciones; label: string; color: string }> = [
  { key: "nem", label: "NEM", color: "#1B4FD8" },
  { key: "ranking", label: "Ranking", color: "#0F766E" },
  { key: "lenguaje", label: "Comp. Lectora", color: "#0E7C5B" },
  { key: "matematicas_1", label: "M1", color: "#B45309" },
  { key: "matematicas_2", label: "M2", color: "#D97706" },
  { key: "historia", label: "Historia", color: "#6D28D9" },
  { key: "ciencias", label: "Ciencias", color: "#0284C7" },
  { key: "otros", label: "Otros", color: "#7C7970" },
];

export function PaesWeightsBar({ ponderaciones }: { ponderaciones: Ponderaciones }) {
  const active = SEGMENTS.map((seg) => ({
    ...seg,
    val: ponderaciones[seg.key] ?? 0,
  })).filter((s) => s.val > 0);

  if (active.length === 0) {
    return (
      <div className="text-xs text-[#7C7970] bg-[#FAF9F6] border border-[#E6E3DC] rounded-lg px-3 py-2.5">
        Sin ponderaciones PAES publicadas (admisión directa, vespertina o sin sistema centralizado).
      </div>
    );
  }

  const total = active.reduce((acc, s) => acc + s.val, 0);

  return (
    <div className="space-y-2.5">
      <div
        className="w-full h-3.5 rounded-full overflow-hidden flex bg-[#F3F1EC]"
        role="img"
        aria-label="Distribución de ponderaciones de admisión PAES y NEM"
      >
        {active.map((seg) => (
          <div
            key={seg.key}
            style={{
              width: `${(seg.val / (total || 100)) * 100}%`,
              backgroundColor: seg.color,
            }}
            title={`${seg.label}: ${seg.val}%`}
          />
        ))}
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1.5">
        {active.map((seg) => (
          <div key={seg.key} className="inline-flex items-center gap-1.5 text-xs">
            <span
              className="w-2.5 h-2.5 rounded-sm shrink-0"
              style={{ backgroundColor: seg.color }}
            />
            <span className="text-[#57554F]">{seg.label}</span>
            <span className="font-mono font-semibold text-[#141413] tabular-nums">
              {seg.val}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
