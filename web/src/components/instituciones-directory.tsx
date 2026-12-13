"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Building2, ExternalLink, Search } from "lucide-react";
import type { Institucion, TipoIES } from "@/types/sies";
import { formatNumber, formatPercent, normalizeSearch } from "@/lib/format";
import {
  AccreditationBadge,
  GratuidadBadge,
  IesTypeBadge,
} from "@/components/ui/badges";

export type InstitucionListItem = Institucion & { programas_count: number };

export function InstitucionesDirectory({
  instituciones,
  initialSoloAcreditadas = false,
  initialTipo = "",
}: {
  instituciones: InstitucionListItem[];
  initialSoloAcreditadas?: boolean;
  initialTipo?: string;
}) {
  const [query, setQuery] = useState("");
  const [tipo, setTipo] = useState<string>(initialTipo);
  const [soloAcred, setSoloAcred] = useState<boolean>(initialSoloAcreditadas);
  const [sortBy, setSortBy] = useState<string>("matricula_desc");

  const filtered = useMemo(() => {
    const qNorm = normalizeSearch(query);
    const list = instituciones.filter((ies) => {
      if (tipo && ies.tipo_ies !== (tipo as TipoIES)) return false;
      if (soloAcred && !ies.acreditacion.acreditada) return false;
      if (qNorm && !normalizeSearch(ies.nombre).includes(qNorm)) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case "acreditacion_desc":
          return (
            (b.acreditacion.anos ?? 0) - (a.acreditacion.anos ?? 0) ||
            (b.matricula_pregrado["2026"] ?? 0) - (a.matricula_pregrado["2026"] ?? 0)
          );
        case "retencion_desc":
          return (
            (b.indicadores.retencion_1er_ano ?? -1) -
            (a.indicadores.retencion_1er_ano ?? -1)
          );
        case "nombre_asc":
          return a.nombre.localeCompare(b.nombre, "es");
        default:
          return (
            (b.matricula_pregrado["2026"] ?? 0) - (a.matricula_pregrado["2026"] ?? 0)
          );
      }
    });
  }, [instituciones, query, tipo, soloAcred, sortBy]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#141413]">
          Instituciones de Educación Superior
        </h1>
        <p className="text-sm text-[#57554F] mt-1">
          Revisa acreditación, autonomía, matrícula, retención, cuerpo docente e infraestructura de las {instituciones.length} instituciones vigentes.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-[#E6E3DC] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="flex-1 flex items-center gap-2 border border-[#E6E3DC] rounded-lg px-3 h-10 bg-[#FAF9F6] focus-within:border-[#1B4FD8] focus-within:bg-white">
          <Search className="w-4 h-4 text-[#7C7970]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrar por nombre de universidad, IP o CFT..."
            className="flex-1 text-sm bg-transparent outline-none text-[#141413]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { label: "Todas", val: "" },
            { label: "Universidades", val: "U" },
            { label: "IP", val: "IP" },
            { label: "CFT", val: "CFT" },
          ].map((t) => (
            <button
              key={t.label}
              type="button"
              onClick={() => setTipo(t.val)}
              className={`h-9 px-3 rounded-lg text-xs font-medium border transition-colors inline-flex items-center ${
                tipo === t.val
                  ? "bg-[#1B4FD8] text-white border-[#1B4FD8]"
                  : "bg-white text-[#57554F] border-[#E6E3DC] hover:border-[#C9C4B8]"
              }`}
            >
              {t.label}
            </button>
          ))}

          <label className="inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-[#E6E3DC] bg-white text-xs font-medium text-[#141413] cursor-pointer">
            <input
              type="checkbox"
              checked={soloAcred}
              onChange={(e) => setSoloAcred(e.target.checked)}
              className="accent-[#1B4FD8]"
            />
            <span>Solo acreditadas</span>
          </label>

          <select
            aria-label="Ordenar instituciones"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="h-9 px-2.5 rounded-lg border border-[#E6E3DC] bg-white text-xs text-[#141413]"
          >
            <option value="matricula_desc">Mayor matrícula 2026</option>
            <option value="acreditacion_desc">Más años de acreditación</option>
            <option value="retencion_desc">Mayor retención 1er año</option>
            <option value="nombre_asc">Orden alfabético</option>
          </select>
        </div>
      </div>

      <div className="text-xs font-mono text-[#57554F] tabular-nums">
        Mostrando {filtered.length} de {instituciones.length} instituciones
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((ies) => (
          <article
            key={ies.cod_institucion}
            className="bg-white border border-[#E6E3DC] hover:border-[#1B4FD8] rounded-xl p-5 transition-colors flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <IesTypeBadge tipo={ies.tipo_ies} />
                <div className="flex flex-wrap items-center gap-1.5">
                  <AccreditationBadge
                    acreditada={ies.acreditacion.acreditada}
                    anos={ies.acreditacion.anos}
                  />
                  <GratuidadBadge adscrita={ies.adscrita_gratuidad} />
                </div>
              </div>

              <h2 className="text-base font-bold text-[#141413] leading-snug">
                <Link
                  href={`/institucion/${ies.slug}`}
                  className="hover:text-[#1B4FD8]"
                >
                  {ies.nombre}
                </Link>
              </h2>

              <div className="text-xs text-[#57554F]">
                {ies.autonomia ?? "Sin info autonomía"}
                {ies.direccion ? ` · ${ies.direccion}` : ""}
              </div>
              {ies.tipo_ies === "U" && ies.indicadores.paes_promedio === null ? (
                <div className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#FAF9F6] text-[#57554F] border border-[#E6E3DC]">
                  Sin PAES · Otra vía de acceso
                </div>
              ) : null}
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#F3F1EC] text-xs">
                <div>
                  <div className="text-[10px] text-[#7C7970]">Matrícula 2026</div>
                  <div className="font-mono font-semibold text-[#141413] tabular-nums">
                    {formatNumber(ies.matricula_pregrado["2026"])}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#7C7970]">Retención 1°</div>
                  <div className="font-mono font-semibold text-[#141413] tabular-nums">
                    {formatPercent(ies.indicadores.retencion_1er_ano)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#7C7970]">Programas</div>
                  <div className="font-mono font-semibold text-[#141413] tabular-nums">
                    {formatNumber(ies.programas_count)}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <Link
                  href={`/institucion/${ies.slug}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4FD8] hover:underline"
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Ver ficha completa</span>
                </Link>
                {ies.web ? (
                  <a
                    href={ies.web.startsWith("http") ? ies.web : `https://${ies.web}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-[#7C7970] hover:text-[#141413]"
                  >
                    <span>Sitio web</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ) : null}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
