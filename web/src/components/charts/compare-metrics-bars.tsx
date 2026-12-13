import React from "react";
import { formatPercent } from "@/lib/format";

export interface CompareMetricBarItem {
  id: string;
  label: string;
  sublabel?: string;
  color: string;
  duracionFormal: number | null;
  duracionReal: number | null;
  empleabilidad1: number | null;
  empleabilidad2: number | null;
}

export function CompareMetricsBars({
  items,
}: {
  items: CompareMetricBarItem[];
}) {
  const maxSem = Math.max(
    ...items.map((i) => Math.max(i.duracionReal ?? 0, i.duracionFormal ?? 0)),
    10
  );

  return (
    <div className="bg-white border border-[#E6E3DC] rounded-2xl p-5 space-y-6">
      {/* Duración formal vs real */}
      <div className="space-y-3">
        <div>
          <h3 className="text-base font-bold text-[#141413]">
            Duración formal vs. duración real
          </h3>
          <p className="text-xs text-[#57554F] mt-0.5">
            La barra ámbar muestra semestres extra promedio sobre la malla formal.
          </p>
        </div>

        <div className="space-y-3">
          {items.map((item) => {
            const formal = item.duracionFormal ?? 0;
            const real = item.duracionReal ?? formal;
            const extra = Math.max(0, Math.round((real - formal) * 10) / 10);
            const formalPct = Math.min(100, (formal / maxSem) * 100);
            const extraPct = Math.min(
              100 - formalPct,
              (extra / maxSem) * 100
            );

            return (
              <div key={item.id} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#141413] truncate">
                    {item.label}
                  </span>
                  <span className="font-mono tabular-nums text-[#57554F] shrink-0">
                    {formal > 0 ? `${formal} sem` : "s/i"}
                    {item.duracionReal ? (
                      <>
                        {" → "}
                        <strong className="text-[#141413]">
                          {item.duracionReal.toFixed(1)} real
                        </strong>
                        {extra > 0.5 ? (
                          <span className="text-[#B45309]"> (+{extra})</span>
                        ) : null}
                      </>
                    ) : null}
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[#F3F1EC] overflow-hidden flex">
                  {formal > 0 ? (
                    <div
                      style={{
                        width: `${formalPct}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  ) : null}
                  {extra > 0 ? (
                    <div
                      style={{ width: `${extraPct}%` }}
                      className="bg-[#D97706]"
                      title={`Sobreduración: +${extra} semestres`}
                    />
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Empleabilidad 1er vs 2do año */}
      <div className="space-y-3 pt-4 border-t border-[#F3F1EC]">
        <div>
          <h3 className="text-base font-bold text-[#141413]">
            Empleabilidad al 1er y 2° año
          </h3>
          <p className="text-xs text-[#57554F] mt-0.5">
            Porcentaje de titulados con empleo formal al primer y segundo año.
          </p>
        </div>

        <div className="space-y-3">
          {items.map((item) => {
            const e1 = item.empleabilidad1;
            const e2 = item.empleabilidad2;
            return (
              <div key={item.id} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#141413] truncate">
                    {item.label}
                  </span>
                  <span className="font-mono tabular-nums text-[#57554F] shrink-0">
                    1°:{" "}
                    <strong className="text-[#0E7C5B]">
                      {formatPercent(e1)}
                    </strong>
                    {e2 !== null ? ` · 2°: ${formatPercent(e2)}` : ""}
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="w-full h-2 rounded-full bg-[#F3F1EC] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${e1 !== null ? Math.round(e1 * 100) : 0}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                  {e2 !== null ? (
                    <div className="w-full h-1.5 rounded-full bg-[#F3F1EC] overflow-hidden">
                      <div
                        className="h-full rounded-full opacity-55"
                        style={{
                          width: `${Math.round(e2 * 100)}%`,
                          backgroundColor: item.color,
                        }}
                      />
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
