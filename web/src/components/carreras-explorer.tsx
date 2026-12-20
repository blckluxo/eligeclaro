"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Filter,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import type { EnrichedPrograma, ProgramasQueryResult } from "@/types/view-models";
import {
  formatCLP,
  formatCLPCompact,
  formatNumber,
  formatPercent,
  formatSemesters,
} from "@/lib/format";
import {
  AccreditationBadge,
  GratuidadBadge,
  IesTypeBadge,
} from "@/components/ui/badges";
import { CompareButton } from "@/components/compare-button";

interface FiltersState {
  q: string;
  tipo_ies: string;
  region: string;
  area: string;
  jornada: string;
  max_arancel: string;
  solo_acreditadas: boolean;
  solo_gratuidad: boolean;
  sort: string;
  page: number;
}

const ARANCEL_PRESETS = [
  { label: "Cualquier arancel", value: "" },
  { label: "Hasta $2,5M / año", value: "2500000" },
  { label: "Hasta $4,0M / año", value: "4000000" },
  { label: "Hasta $6,0M / año", value: "6000000" },
  { label: "Hasta $8,0M / año", value: "8000000" },
];

export function CarrerasExplorer({
  initialData,
  initialFilters,
}: {
  initialData: ProgramasQueryResult;
  initialFilters: FiltersState;
}) {
  const router = useRouter();
  const [data, setData] = useState<ProgramasQueryResult>(initialData);
  const [filters, setFilters] = useState<FiltersState>(initialFilters);
  const [searchInput, setSearchInput] = useState(initialFilters.q);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [, startTransition] = useTransition();

  const [prevInitialData, setPrevInitialData] = useState(initialData);
  if (prevInitialData !== initialData) {
    setPrevInitialData(initialData);
    setData(initialData);
    setFilters(initialFilters);
    setSearchInput(initialFilters.q);
  }

  const applyFilters = async (next: FiltersState) => {
    setFilters(next);
    setLoading(true);

    const params = new URLSearchParams();
    if (next.q.trim()) params.set("q", next.q.trim());
    if (next.tipo_ies) params.set("tipo_ies", next.tipo_ies);
    if (next.region) params.set("region", next.region);
    if (next.area) params.set("area", next.area);
    if (next.jornada) params.set("jornada", next.jornada);
    if (next.max_arancel) params.set("max_arancel", next.max_arancel);
    if (next.solo_acreditadas) params.set("solo_acreditadas", "1");
    if (next.solo_gratuidad) params.set("solo_gratuidad", "1");
    if (next.sort && next.sort !== "relevancia") params.set("sort", next.sort);
    if (next.page > 1) params.set("page", String(next.page));

    const qs = params.toString();
    startTransition(() => {
      router.replace(qs ? `/carreras?${qs}` : "/carreras", { scroll: false });
    });

    try {
      const res = await fetch(`/api/programas?${qs}`);
      if (res.ok) {
        const json = (await res.json()) as ProgramasQueryResult;
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    applyFilters({ ...filters, q: searchInput, page: 1 });
  };

  const resetAll = () => {
    setSearchInput("");
    applyFilters({
      q: "",
      tipo_ies: "",
      region: "",
      area: "",
      jornada: "",
      max_arancel: "",
      solo_acreditadas: false,
      solo_gratuidad: false,
      sort: "relevancia",
      page: 1,
    });
  };

  const activeFilterCount = [
    filters.q,
    filters.tipo_ies,
    filters.region,
    filters.area,
    filters.jornada,
    filters.max_arancel,
    filters.solo_acreditadas ? "1" : "",
    filters.solo_gratuidad ? "1" : "",
  ].filter(Boolean).length;

  const filterPanel = (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-mono uppercase tracking-wider text-[#57554F] flex items-center gap-1.5">
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Filtros</span>
        </h2>
        {activeFilterCount > 0 ? (
          <button
            type="button"
            onClick={resetAll}
            className="text-xs font-medium text-[#1B4FD8] hover:underline inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Limpiar ({activeFilterCount})</span>
          </button>
        ) : null}
      </div>

      {/* Tipo IES */}
      <div className="space-y-2">
        <label className="block text-xs font-semibold text-[#141413]">
          Tipo de institución
        </label>
        <div className="grid grid-cols-4 gap-1.5">
          {[
            { label: "Todas", value: "" },
            { label: "U", value: "U" },
            { label: "IP", value: "IP" },
            { label: "CFT", value: "CFT" },
          ].map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() =>
                applyFilters({ ...filters, tipo_ies: opt.value, page: 1 })
              }
              className={`py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                filters.tipo_ies === opt.value
                  ? "bg-[#1B4FD8] text-white border-[#1B4FD8]"
                  : "bg-white text-[#57554F] border-[#E6E3DC] hover:border-[#C9C4B8]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Region */}
      <div className="space-y-1.5">
        <label htmlFor="f-region" className="block text-xs font-semibold text-[#141413]">
          Región
        </label>
        <select
          id="f-region"
          value={filters.region}
          onChange={(e) =>
            applyFilters({ ...filters, region: e.target.value, page: 1 })
          }
          className="w-full h-9 px-2.5 rounded-lg bg-white border border-[#E6E3DC] text-sm text-[#141413]"
        >
          <option value="">Todo Chile</option>
          {data.facets.regiones.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      {/* Area */}
      <div className="space-y-1.5">
        <label htmlFor="f-area" className="block text-xs font-semibold text-[#141413]">
          Área del conocimiento
        </label>
        <select
          id="f-area"
          value={filters.area}
          onChange={(e) =>
            applyFilters({ ...filters, area: e.target.value, page: 1 })
          }
          className="w-full h-9 px-2.5 rounded-lg bg-white border border-[#E6E3DC] text-sm text-[#141413]"
        >
          <option value="">Todas las áreas</option>
          {data.facets.areas.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>

      {/* Jornada */}
      <div className="space-y-1.5">
        <label htmlFor="f-jornada" className="block text-xs font-semibold text-[#141413]">
          Jornada / Modalidad
        </label>
        <select
          id="f-jornada"
          value={filters.jornada}
          onChange={(e) =>
            applyFilters({ ...filters, jornada: e.target.value, page: 1 })
          }
          className="w-full h-9 px-2.5 rounded-lg bg-white border border-[#E6E3DC] text-sm text-[#141413]"
        >
          <option value="">Cualquier jornada</option>
          {data.facets.jornadas.map((j) => (
            <option key={j} value={j}>
              {j}
            </option>
          ))}
        </select>
      </div>

      {/* Arancel Max */}
      <div className="space-y-1.5">
        <label htmlFor="f-arancel" className="block text-xs font-semibold text-[#141413]">
          Arancel anual máximo
        </label>
        <select
          id="f-arancel"
          value={filters.max_arancel}
          onChange={(e) =>
            applyFilters({ ...filters, max_arancel: e.target.value, page: 1 })
          }
          className="w-full h-9 px-2.5 rounded-lg bg-white border border-[#E6E3DC] text-sm text-[#141413]"
        >
          {ARANCEL_PRESETS.map((p) => (
            <option key={p.label} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </div>

      {/* Solo acreditadas */}
      <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={filters.solo_acreditadas}
          onChange={(e) =>
            applyFilters({
              ...filters,
              solo_acreditadas: e.target.checked,
              page: 1,
            })
          }
          className="mt-0.5 h-4 w-4 rounded border-[#E6E3DC] accent-[#1B4FD8]"
        />
        <span className="text-xs text-[#141413] leading-snug">
          Solo instituciones acreditadas{" "}
          <span className="block text-[#7C7970] font-normal">
            Requisito mínimo para becas estatales
          </span>
        </span>
      </label>

      {/* Solo Gratuidad */}
      <label className="flex items-start gap-2.5 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={filters.solo_gratuidad}
          onChange={(e) =>
            applyFilters({
              ...filters,
              solo_gratuidad: e.target.checked,
              page: 1,
            })
          }
          className="mt-0.5 h-4 w-4 rounded border-[#E6E3DC] accent-[#1B4FD8]"
        />
        <span className="text-xs text-[#141413] leading-snug">
          Solo adscritas a Gratuidad{" "}
          <span className="block text-[#7C7970] font-normal">
            Adscripción oficial verificada en Acceso MINEDUC
          </span>
        </span>
      </label>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header + Search */}
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#141413]">
            Explorador de Carreras 2026
          </h1>
          <p className="text-sm text-[#57554F] mt-1">
            Cruza aranceles, acreditación, vacantes PAES, empleabilidad e ingresos en una sola vista.
          </p>
        </div>

        <div className="flex flex-col md:flex-row gap-3">
          <form
            onSubmit={handleSearchSubmit}
            className="flex-1 flex items-center gap-2 bg-white border border-[#E6E3DC] focus-within:border-[#1B4FD8] rounded-xl px-3 h-11"
          >
            <Search className="w-4 h-4 text-[#7C7970] shrink-0" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Buscar por carrera, universidad, sede o ciudad..."
              className="flex-1 text-sm bg-transparent outline-none text-[#141413] placeholder:text-[#7C7970]"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  applyFilters({ ...filters, q: "", page: 1 });
                }}
                className="text-[#7C7970] hover:text-[#141413]"
                aria-label="Limpiar texto"
              >
                <X className="w-4 h-4" />
              </button>
            ) : null}
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-[#1B4FD8] hover:bg-[#153EB0] text-white text-xs font-semibold transition-colors"
            >
              Buscar
            </button>
          </form>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              className="lg:hidden inline-flex items-center gap-1.5 h-11 px-3.5 rounded-xl bg-white border border-[#E6E3DC] text-sm font-medium text-[#141413]"
            >
              <Filter className="w-4 h-4" />
              <span>Filtros{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}</span>
            </button>

            <select
              aria-label="Ordenar resultados"
              value={filters.sort}
              onChange={(e) =>
                applyFilters({ ...filters, sort: e.target.value, page: 1 })
              }
              className="h-11 px-3 rounded-xl bg-white border border-[#E6E3DC] text-sm text-[#141413]"
            >
              <option value="relevancia">Orden: Relevancia</option>
              <option value="arancel_asc">Menor arancel anual</option>
              <option value="arancel_desc">Mayor arancel anual</option>
              <option value="empleabilidad_desc">Mayor empleabilidad</option>
              <option value="ingreso_desc">Mayor ingreso 4° año</option>
              <option value="vacantes_desc">Más vacantes</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar Desktop */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-20 bg-white border border-[#E6E3DC] rounded-xl p-5">
          {filterPanel}
        </aside>

        {/* Mobile drawer */}
        {mobileFiltersOpen ? (
          <div className="lg:hidden bg-white border border-[#E6E3DC] rounded-xl p-5">
            {filterPanel}
          </div>
        ) : null}

        {/* Results */}
        <div className="lg:col-span-9 space-y-4">
          <div className="flex items-center justify-between text-xs text-[#57554F]">
            <span className="font-mono tabular-nums">
              {formatNumber(data.total)} programas encontrados
              {loading ? " · Actualizando..." : ""}
            </span>
            <span className="font-mono tabular-nums">
              Página {data.page} de {data.totalPages}
            </span>
          </div>

          {data.items.length === 0 ? (
            <div className="bg-white border border-[#E6E3DC] rounded-xl p-10 text-center space-y-3">
              <p className="text-base font-semibold text-[#141413]">
                No hay programas que coincidan con tus filtros.
              </p>
              <p className="text-sm text-[#57554F]">
                Prueba quitando el tope de arancel, cambiando la región o limpiando los filtros.
              </p>
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B4FD8] text-white text-xs font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restablecer filtros</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {data.items.map((prog) => (
                <ProgramaCard key={prog.codigo_unico} prog={prog} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {data.totalPages > 1 ? (
            <div className="flex items-center justify-between pt-4 border-t border-[#E6E3DC]">
              <button
                type="button"
                disabled={data.page <= 1 || loading}
                onClick={() =>
                  applyFilters({ ...filters, page: Math.max(1, data.page - 1) })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#E6E3DC] text-xs font-medium text-[#141413] disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Anterior</span>
              </button>

              <span className="text-xs font-mono text-[#57554F] tabular-nums">
                {data.page} / {data.totalPages}
              </span>

              <button
                type="button"
                disabled={data.page >= data.totalPages || loading}
                onClick={() =>
                  applyFilters({
                    ...filters,
                    page: Math.min(data.totalPages, data.page + 1),
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#E6E3DC] text-xs font-medium text-[#141413] disabled:opacity-40"
              >
                <span>Siguiente</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ProgramaCard({ prog }: { prog: EnrichedPrograma }) {
  return (
    <article className="bg-white border border-[#E6E3DC] hover:border-[#C9C4B8] rounded-xl p-4 sm:p-5 transition-colors space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <IesTypeBadge tipo={prog.tipo_ies} />
            <AccreditationBadge
              acreditada={prog.acreditada}
              anos={prog.acreditacion_anos}
            />
            <GratuidadBadge adscrita={prog.adscrita_gratuidad} />
            {prog.jornada ? (
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#F3F1EC] text-[#57554F]">
                {prog.jornada}
              </span>
            ) : null}
          </div>

          <h2 className="text-base sm:text-lg font-bold text-[#141413] leading-snug">
            <Link
              href={`/programa/${prog.codigo_unico}`}
              className="hover:text-[#1B4FD8] transition-colors"
            >
              {prog.nombre_carrera}
            </Link>
          </h2>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#57554F]">
            <Link
              href={`/institucion/${prog.institucion_slug}`}
              className="font-semibold text-[#141413] hover:text-[#1B4FD8] hover:underline"
            >
              {prog.nombre_institucion}
            </Link>
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3 h-3 text-[#7C7970]" />
              <span>
                {prog.sede ?? "Sede"} · {prog.region ?? "Chile"}
              </span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <CompareButton
            compact
            codigo_unico={prog.codigo_unico}
            nombre_carrera={prog.nombre_carrera}
            nombre_institucion={prog.nombre_institucion}
          />
          <Link
            href={`/programa/${prog.codigo_unico}`}
            className="px-3 py-1.5 rounded-lg bg-[#F3F1EC] hover:bg-[#E6E3DC] text-xs font-semibold text-[#141413] transition-colors"
          >
            Ver detalle
          </Link>
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[#F3F1EC]">
        <div>
          <div className="text-[11px] text-[#7C7970]">Arancel anual 2026</div>
          <div className="text-sm font-mono font-bold text-[#141413] tabular-nums">
            {formatCLP(prog.arancel_anual_clp)}
          </div>
          <div className="text-[11px] text-[#7C7970] font-mono tabular-nums">
            Formal: {formatSemesters(prog.duracion_formal_sem)}
          </div>
        </div>

        <div>
          <div className="text-[11px] text-[#7C7970]">
            Empleabilidad 1er año
          </div>
          <div
            className={`text-sm font-mono font-bold tabular-nums ${
              prog.empleabilidad_1er_ano != null && prog.empleabilidad_1er_ano >= 0.75
                ? "text-[#0E7C5B]"
                : "text-[#141413]"
            }`}
          >
            {formatPercent(prog.empleabilidad_1er_ano)}
          </div>
          <div className="text-[11px] text-[#7C7970]">
            {prog.empleabilidad_fuente === "institucion"
              ? "Dato de la institución"
              : prog.empleabilidad_fuente === "nacional"
                ? "Promedio nacional"
                : "Sin dato"}
          </div>
        </div>

        <div>
          <div className="text-[11px] text-[#7C7970]">Ingreso 4° año</div>
          <div className="text-sm font-mono font-bold text-[#141413] tabular-nums">
            {formatCLPCompact(prog.ingreso_4to_ano_clp)}
          </div>
          <div className="text-[11px] text-[#7C7970] truncate">
            {prog.ingreso_4to_ano_label ?? "Bruto mensual"}
          </div>
        </div>

        <div>
          <div className="text-[11px] text-[#7C7970]">
            {prog.corte_ultimo !== null
              ? `Corte DEMRE ${prog.corte_ano}`
              : prog.promedio_paes
                ? "Admisión y PAES"
                : !prog.pide_paes
                  ? "Sin PAES"
                  : "Admisión PAES"}
          </div>
          <div className="text-sm font-mono font-bold text-[#141413] tabular-nums">
            {prog.corte_ultimo !== null
              ? `${formatNumber(prog.corte_ultimo, 1)} pts`
              : prog.promedio_paes
                ? `${formatNumber(prog.promedio_paes, 1)} prom`
                : !prog.pide_paes
                  ? "Otra vía de acceso"
                  : "Sin corte"}
          </div>
          <div className="text-[11px] text-[#7C7970] font-mono tabular-nums">
            {!prog.pide_paes
              ? prog.vacantes_1er_sem !== null
                ? `Sin corte · Vacantes: ${prog.vacantes_1er_sem}`
                : "Sin puntaje de corte"
              : `Vacantes: ${prog.vacantes_1er_sem ?? "s/i"}`}
          </div>
        </div>
      </div>

      {prog.carrera_generica_id ? (
        <div className="text-[11px] text-[#57554F] flex items-center justify-between pt-1">
          <span>
            Carrera genérica:{" "}
            <Link
              href={`/carrera/${prog.carrera_generica_id}`}
              className="text-[#1B4FD8] hover:underline font-medium"
            >
              {prog.carrera_generica} (ver sueldos P10–P90)
            </Link>
          </span>
          <span className="font-mono text-[#7C7970] hidden sm:inline">
            {prog.codigo_unico}
          </span>
        </div>
      ) : null}
    </article>
  );
}
