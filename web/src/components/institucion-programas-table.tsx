"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import type { EnrichedPrograma } from "@/types/view-models";
import { formatCLP, formatNumber, formatPercent, normalizeSearch } from "@/lib/format";
import { CompareButton } from "@/components/compare-button";

export function InstitucionProgramasTable({
  programas,
}: {
  programas: EnrichedPrograma[];
}) {
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState("");

  const regiones = useMemo(
    () =>
      Array.from(
        new Set(programas.map((p) => p.region).filter((r): r is string => Boolean(r)))
      ).sort((a, b) => a.localeCompare(b, "es")),
    [programas]
  );

  const filtered = useMemo(() => {
    const qNorm = normalizeSearch(query);
    return programas.filter((p) => {
      if (region && p.region !== region) return false;
      if (
        qNorm &&
        !normalizeSearch(`${p.nombre_carrera} ${p.sede ?? ""} ${p.jornada ?? ""}`).includes(
          qNorm
        )
      ) {
        return false;
      }
      return true;
    });
  }, [programas, query, region]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="flex-1 flex items-center gap-2 border border-[#E6E3DC] rounded-lg px-3 h-9 bg-[#FAF9F6]">
          <Search className="w-4 h-4 text-[#7C7970]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrar carreras de esta institución..."
            className="flex-1 text-sm bg-transparent outline-none"
          />
        </div>
        {regiones.length > 1 ? (
          <select
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            className="h-9 px-2.5 rounded-lg border border-[#E6E3DC] bg-white text-sm"
          >
            <option value="">Todas las regiones ({regiones.length})</option>
            {regiones.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        ) : null}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-[#E6E3DC] text-[11px] font-mono uppercase tracking-wider text-[#7C7970]">
              <th className="py-2.5 pr-3">Carrera</th>
              <th className="py-2.5 px-3">Sede · Región</th>
              <th className="py-2.5 px-3 text-right">Arancel 2026</th>
              <th className="py-2.5 px-3 text-right">PAES Prom.</th>
              <th className="py-2.5 px-3 text-right">Empleab. 1°</th>
              <th className="py-2.5 pl-3 text-right">Comparar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3F1EC]">
            {filtered.slice(0, 80).map((p) => (
              <tr key={p.codigo_unico} className="hover:bg-[#FAF9F6]">
                <td className="py-3 pr-3">
                  <Link
                    href={`/programa/${p.codigo_unico}`}
                    className="font-semibold text-[#141413] hover:text-[#1B4FD8]"
                  >
                    {p.nombre_carrera}
                  </Link>
                  <div className="text-xs text-[#57554F]">
                    {p.jornada} · {p.nivel}
                  </div>
                </td>
                <td className="py-3 px-3 text-xs text-[#57554F]">
                  {p.sede} · {p.region}
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums font-medium">
                  {formatCLP(p.arancel_anual_clp)}
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums">
                  {p.promedio_paes ? (
                    formatNumber(p.promedio_paes, 1)
                  ) : !p.pide_paes ? (
                    <span
                      className="font-sans text-[11px] text-[#7C7970]"
                      title="Sin puntaje de corte PAES · Otra vía de acceso"
                    >
                      Otra vía
                    </span>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-[#0E7C5B]">
                  {formatPercent(p.empleabilidad_1er_ano)}
                </td>
                <td className="py-3 pl-3 text-right">
                  <CompareButton
                    compact
                    codigo_unico={p.codigo_unico}
                    nombre_carrera={p.nombre_carrera}
                    nombre_institucion={p.nombre_institucion}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filtered.length > 80 ? (
        <p className="text-xs text-[#7C7970]">
          Mostrando 80 de {filtered.length} programas. Usa el filtro arriba para acotar por carrera o región.
        </p>
      ) : null}
    </div>
  );
}
