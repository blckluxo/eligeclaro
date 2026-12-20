"use client";

import React, { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calculator,
  Check,
  Copy,
  Download,
  GraduationCap,
  MapPin,
  Plus,
  Printer,
  Search,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import type {
  CompareCarreraGenericaItem,
  CompareItem,
  SearchResponse,
  SuggestedCompareSet,
} from "@/types/view-models";
import type { SearchIndexItem } from "@/types/sies";
import {
  formatCLP,
  formatCLPCompact,
  formatNumber,
  formatPercent,
  formatSemesters,
  iesTypeLabel,
} from "@/lib/format";
import {
  computeFinancingSummary,
  computeWeightedPaes,
  EMPTY_PAES_SCORES,
  hasAnyPaesInput,
  PAES_PRESETS,
  type FinancingMode,
  type PaesScores,
} from "@/lib/paes";
import {
  AccreditationBadge,
  GratuidadBadge,
  IesTypeBadge,
} from "@/components/ui/badges";
import { useCompare } from "@/components/compare-context";
import { MallaLink } from "@/components/malla-link";
import {
  COMPARE_SERIES_COLORS,
  CompareIncomeChart,
} from "@/components/charts/compare-income-chart";
import { CompareMetricsBars } from "@/components/charts/compare-metrics-bars";

const PAES_STORAGE_KEY = "eligeclaro_paes_v1";
const EMPTY_PAES_JSON = JSON.stringify(EMPTY_PAES_SCORES);

let paesMemoryRaw: string | null = null;
const paesListeners = new Set<() => void>();

function subscribePaesStore(listener: () => void): () => void {
  paesListeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === PAES_STORAGE_KEY || e.key === null) {
      paesMemoryRaw = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    paesListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getPaesSnapshot(): string {
  try {
    const raw = window.localStorage.getItem(PAES_STORAGE_KEY);
    return raw ?? paesMemoryRaw ?? EMPTY_PAES_JSON;
  } catch {
    return paesMemoryRaw ?? EMPTY_PAES_JSON;
  }
}

function getPaesServerSnapshot(): string {
  return EMPTY_PAES_JSON;
}

function parsePaesScores(raw: string): PaesScores {
  try {
    const parsed = JSON.parse(raw) as Partial<PaesScores>;
    if (parsed && typeof parsed === "object") {
      return { ...EMPTY_PAES_SCORES, ...parsed };
    }
  } catch {
    // ignore parse errors
  }
  return EMPTY_PAES_SCORES;
}

function writePaesScores(next: PaesScores): void {
  const serialized = JSON.stringify(next);
  paesMemoryRaw = serialized;
  try {
    window.localStorage.setItem(PAES_STORAGE_KEY, serialized);
  } catch {
    // ignore storage errors
  }
  for (const listener of paesListeners) {
    listener();
  }
}

interface ComparadorClientProps {
  initialMode: "programas" | "carreras";
  programItems: CompareItem[];
  urlCodes: string[];
  genericItems: CompareCarreraGenericaItem[];
  urlCareerIds: string[];
  suggestedProgramSets: SuggestedCompareSet[];
  suggestedGenericSets: SuggestedCompareSet[];
}

function escapeCsvCell(val: string | number | null | undefined): string {
  if (val === null || val === undefined) return "";
  const s = String(val).replace(/"/g, '""');
  return `"${s}"`;
}

export function ComparadorClient({
  initialMode,
  programItems,
  urlCodes,
  genericItems,
  urlCareerIds,
  suggestedProgramSets,
  suggestedGenericSets,
}: ComparadorClientProps) {
  const router = useRouter();
  const { items: ctxItems, remove: ctxRemove, clear: ctxClear } = useCompare();

  const [mode, setMode] = useState<"programas" | "carreras">(initialMode);
  const [copied, setCopied] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchIndexItem[]>([]);

  // Simulador Financiamiento + PAES
  const [financingMode, setFinancingMode] = useState<FinancingMode>("completo");
  const paesRaw = useSyncExternalStore(
    subscribePaesStore,
    getPaesSnapshot,
    getPaesServerSnapshot
  );
  const paesScores = useMemo(() => parsePaesScores(paesRaw), [paesRaw]);
  const setPaesScores = useCallback(
    (updater: PaesScores | ((prev: PaesScores) => PaesScores)) => {
      const current = parsePaesScores(getPaesSnapshot());
      const next = typeof updater === "function" ? updater(current) : updater;
      writePaesScores(next);
    },
    []
  );
  const [simulatorOpen, setSimulatorOpen] = useState(true);

  const [prevInitialMode, setPrevInitialMode] = useState(initialMode);
  if (prevInitialMode !== initialMode) {
    setPrevInitialMode(initialMode);
    setMode(initialMode);
  }

  // Hidratar URL desde CompareContext en modo programas si URL no tiene ?p=
  useEffect(() => {
    if (
      mode === "programas" &&
      urlCodes.length === 0 &&
      urlCareerIds.length === 0 &&
      ctxItems.length > 0
    ) {
      const codes = ctxItems.map((c) => encodeURIComponent(c.codigo_unico)).join(",");
      router.replace(`/comparar?p=${codes}`);
    }
  }, [mode, urlCodes.length, urlCareerIds.length, ctxItems, router]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}&limit=6`,
          { signal: ctrl.signal }
        );
        if (res.ok) {
          const json = (await res.json()) as SearchResponse;
          setSearchResults(
            mode === "programas" ? json.programas : json.carreras_genericas
          );
        }
      } catch {
        // ignore abort
      }
    }, 150);

    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [searchQuery, mode]);

  const visibleSearchResults = searchQuery.trim().length < 2 ? [] : searchResults;
  const activeIds = mode === "programas" ? urlCodes : urlCareerIds;
  const activeCount = mode === "programas" ? programItems.length : genericItems.length;

  const pushComparisonUrl = (
    nextMode: "programas" | "carreras",
    pCodes: string[],
    cIds: string[]
  ) => {
    const params = new URLSearchParams();
    if (nextMode === "carreras") params.set("mode", "carreras");
    if (pCodes.length > 0) params.set("p", pCodes.join(","));
    if (cIds.length > 0) params.set("c", cIds.join(","));
    const qs = params.toString();
    router.push(qs ? `/comparar?${qs}` : "/comparar");
  };

  const switchMode = (nextMode: "programas" | "carreras") => {
    setSearchQuery("");
    setSearchResults([]);
    setMode(nextMode);
    pushComparisonUrl(nextMode, urlCodes, urlCareerIds);
  };

  const handleAddId = (id: string) => {
    if (activeIds.includes(id) || activeIds.length >= 4) return;
    setSearchQuery("");
    setSearchResults([]);
    if (mode === "programas") {
      pushComparisonUrl("programas", [...urlCodes, id], urlCareerIds);
    } else {
      pushComparisonUrl("carreras", urlCodes, [...urlCareerIds, id]);
    }
  };

  const handleRemoveId = (id: string) => {
    if (mode === "programas") {
      ctxRemove(id);
      pushComparisonUrl(
        "programas",
        urlCodes.filter((c) => c !== id),
        urlCareerIds
      );
    } else {
      pushComparisonUrl(
        "carreras",
        urlCodes,
        urlCareerIds.filter((c) => c !== id)
      );
    }
  };

  const handleClearCurrent = () => {
    if (mode === "programas") {
      ctxClear();
      pushComparisonUrl("programas", [], urlCareerIds);
    } else {
      pushComparisonUrl("carreras", urlCodes, []);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleExportCsv = () => {
    const rows: string[][] = [];
    if (mode === "programas" && programItems.length > 0) {
      rows.push([
        "Código SIES",
        "Carrera",
        "Institución",
        "Tipo",
        "Acreditación (años)",
        "Región",
        "Sede",
        "Jornada",
        "Arancel Anual 2026 (CLP)",
        "Costo Simulado Total (CLP)",
        "Duración Formal (sem)",
        "Duración Real (sem)",
        "Empleabilidad 1er Año",
        "Ingreso 4to Año (CLP)",
        "Retención 1er Año",
        "Corte DEMRE 2026",
        "Promedio PAES 2025",
        "Tu Ponderado PAES",
        "URL Malla Oficial",
      ]);
      for (const item of programItems) {
        const fin = computeFinancingSummary(item, financingMode);
        const paes = computeWeightedPaes(
          paesScores,
          item.programa.admision.ponderaciones,
          {
            corte_2026: item.programa.admision.corte_2026,
            corte_2025: item.programa.admision.corte_2025,
            corte_2024: item.programa.admision.corte_2024,
            promedio_paes: item.programa.admision.promedio_paes,
          }
        );
        rows.push([
          item.programa.codigo_unico,
          item.programa.nombre_carrera,
          item.institucion?.nombre ?? item.programa.nombre_institucion ?? "",
          item.programa.tipo_ies,
          String(item.institucion?.acreditacion.anos ?? 0),
          item.programa.region ?? "",
          item.programa.sede ?? "",
          item.programa.jornada ?? "",
          String(item.programa.arancel_anual_clp ?? ""),
          String(fin.costoEstimadoClp ?? ""),
          String(item.programa.duracion_formal_sem ?? ""),
          String(item.duracion_real_sem ?? ""),
          item.empleabilidad_1er_ano !== null
            ? `${(item.empleabilidad_1er_ano * 100).toFixed(1)}%`
            : "",
          String(item.ingreso_4to_ano_clp ?? ""),
          item.retencion_1er_ano !== null
            ? `${(item.retencion_1er_ano * 100).toFixed(1)}%`
            : "",
          String(item.programa.admision.corte_2026 ?? ""),
          String(item.programa.admision.promedio_paes ?? ""),
          String(paes.ponderado ?? ""),
          item.programa.url_malla_pdf ?? item.programa.url_malla ?? "",
        ]);
      }
    } else if (mode === "carreras" && genericItems.length > 0) {
      rows.push([
        "ID",
        "Carrera Genérica",
        "Tipo IES",
        "Área",
        "Programas 2026",
        "Arancel Mediano 2026 (CLP)",
        "Ingreso 1er Año (CLP)",
        "Ingreso 5to Año (CLP)",
        "Mediana P50 5to Año (CLP)",
        "Empleabilidad 1er Año",
        "Empleabilidad 2do Año",
        "Duración Formal (sem)",
        "Duración Real (sem)",
        "Retención 1er Año",
      ]);
      for (const g of genericItems) {
        const c = g.carrera;
        rows.push([
          c.id,
          c.nombre,
          c.tipo_ies,
          c.area ?? "",
          String(g.programas_count),
          String(g.arancel_mediana_clp ?? ""),
          String(c.ingresos_promedio.ano_1 ?? ""),
          String(c.ingresos_promedio.ano_5 ?? ""),
          String(c.percentiles_ano_5.p50 ?? ""),
          c.empleabilidad.ano_1 !== null
            ? `${(c.empleabilidad.ano_1 * 100).toFixed(1)}%`
            : "",
          c.empleabilidad.ano_2 !== null
            ? `${(c.empleabilidad.ano_2 * 100).toFixed(1)}%`
            : "",
          String(c.duracion_formal ?? ""),
          String(c.duracion_real ?? ""),
          c.retencion_1er_ano !== null
            ? `${(c.retencion_1er_ano * 100).toFixed(1)}%`
            : "",
        ]);
      }
    }

    if (rows.length === 0) return;
    const csvContent =
      "\uFEFF" + rows.map((r) => r.map(escapeCsvCell).join(";")).join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `eligeclaro-comparacion-${mode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Datos para gráficos comparativos
  const chartIncomeSeries = useMemo(() => {
    if (mode === "programas") {
      return programItems.map((item, idx) => ({
        id: item.programa.codigo_unico,
        label: item.programa.nombre_carrera,
        sublabel: item.institucion?.nombre ?? item.programa.nombre_institucion ?? "",
        color: COMPARE_SERIES_COLORS[idx % COMPARE_SERIES_COLORS.length],
        ingresos: item.carrera_generica?.ingresos_promedio ?? null,
      }));
    }
    return genericItems.map((g, idx) => ({
      id: g.carrera.id,
      label: g.carrera.nombre,
      sublabel: iesTypeLabel(g.carrera.tipo_ies),
      color: COMPARE_SERIES_COLORS[idx % COMPARE_SERIES_COLORS.length],
      ingresos: g.carrera.ingresos_promedio,
    }));
  }, [mode, programItems, genericItems]);

  const chartMetricBars = useMemo(() => {
    if (mode === "programas") {
      return programItems.map((item, idx) => ({
        id: item.programa.codigo_unico,
        label: `${item.programa.nombre_carrera} (${item.institucion?.nombre ?? item.programa.nombre_institucion ?? ""})`,
        color: COMPARE_SERIES_COLORS[idx % COMPARE_SERIES_COLORS.length],
        duracionFormal: item.programa.duracion_formal_sem,
        duracionReal: item.duracion_real_sem,
        empleabilidad1: item.empleabilidad_1er_ano,
        empleabilidad2: item.empleabilidad_2do_ano,
      }));
    }
    return genericItems.map((g, idx) => ({
      id: g.carrera.id,
      label: `${g.carrera.nombre} (${g.carrera.tipo_ies})`,
      color: COMPARE_SERIES_COLORS[idx % COMPARE_SERIES_COLORS.length],
      duracionFormal: g.carrera.duracion_formal,
      duracionReal: g.carrera.duracion_real,
      empleabilidad1: g.carrera.empleabilidad.ano_1,
      empleabilidad2: g.carrera.empleabilidad.ano_2,
    }));
  }, [mode, programItems, genericItems]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header + Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#141413]">
              Comparador 2.0
            </h1>
            <p className="text-sm text-[#57554F] mt-1">
              Simula tu puntaje PAES, calcula el costo real con o sin Gratuidad y compara trayectorias de ingresos lado a lado.
            </p>
          </div>

          {/* Mode Switcher */}
          <div className="no-print print:hidden inline-flex p-1 rounded-xl bg-[#F3F1EC] border border-[#E6E3DC]">
            <button
              type="button"
              onClick={() => switchMode("programas")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                mode === "programas"
                  ? "bg-white text-[#141413] shadow-xs"
                  : "text-[#57554F] hover:text-[#141413]"
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Programas por sede ({programItems.length})</span>
            </button>
            <button
              type="button"
              onClick={() => switchMode("carreras")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                mode === "carreras"
                  ? "bg-white text-[#141413] shadow-xs"
                  : "text-[#57554F] hover:text-[#141413]"
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Carreras genéricas ({genericItems.length})</span>
            </button>
          </div>
        </div>

        {activeCount > 0 ? (
          <div className="no-print print:hidden flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#E6E3DC] hover:border-[#1B4FD8] text-xs font-semibold text-[#141413]"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#0E7C5B]" />
                  <span>Enlace copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar enlace</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#E6E3DC] hover:border-[#1B4FD8] text-xs font-semibold text-[#141413]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar CSV</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#E6E3DC] hover:border-[#1B4FD8] text-xs font-semibold text-[#141413]"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir / PDF</span>
            </button>
            <button
              type="button"
              onClick={handleClearCurrent}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E6E3DC] hover:bg-[#FEF2F2] hover:text-[#B91C1C] text-xs font-medium text-[#57554F]"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Limpiar</span>
            </button>
          </div>
        ) : null}
      </div>

      {/* Inline Adder */}
      {activeCount < 4 ? (
        <div className="no-print print:hidden relative max-w-2xl">
          <div className="flex items-center gap-2.5 bg-white border border-[#E6E3DC] focus-within:border-[#1B4FD8] rounded-xl px-3.5 h-11">
            <Search className="w-4 h-4 text-[#7C7970]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                const val = e.target.value;
                setSearchQuery(val);
                if (val.trim().length < 2) setSearchResults([]);
              }}
              placeholder={
                mode === "programas"
                  ? `Agregar programa específico (${activeCount}/4)... Ej: Enfermería U de Chile`
                  : `Agregar carrera genérica (${activeCount}/4)... Ej: Medicina, Derecho`
              }
              className="flex-1 text-sm bg-transparent outline-none text-[#141413] placeholder:text-[#7C7970]"
            />
          </div>

          {visibleSearchResults.length > 0 ? (
            <div className="absolute left-0 right-0 top-full mt-1.5 z-20 bg-white border border-[#E6E3DC] rounded-xl shadow-xl p-2 space-y-1 max-h-72 overflow-y-auto">
              {visibleSearchResults.map((res) => {
                const already = activeIds.includes(res.id);
                return (
                  <button
                    key={res.id}
                    type="button"
                    disabled={already}
                    onClick={() => handleAddId(res.id)}
                    className="w-full text-left flex items-center justify-between gap-3 px-3 py-2 rounded-lg hover:bg-[#F3F1EC] disabled:opacity-45"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#141413] truncate">
                        {res.title}
                      </div>
                      <div className="text-xs text-[#57554F] truncate">
                        {res.subtitle}
                        {res.region ? ` · ${res.region}` : ""}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B4FD8] shrink-0">
                      <Plus className="w-3.5 h-3.5" />
                      <span>{already ? "Agregado" : "Agregar"}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Simulator Panel (solo modo programas con items) */}
      {mode === "programas" && programItems.length > 0 ? (
        <section className="bg-white border border-[#E6E3DC] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-[#1B4FD8]" />
              <h2 className="text-sm font-bold text-[#141413]">
                Simulador personalizado: Tu PAES y Financiamiento
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setSimulatorOpen((p) => !p)}
              className="no-print print:hidden text-xs font-medium text-[#1B4FD8] hover:underline"
            >
              {simulatorOpen ? "Ocultar panel" : "Mostrar simulador"}
            </button>
          </div>

          {simulatorOpen ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2 border-t border-[#F3F1EC]">
              {/* Financing Mode */}
              <div className="lg:col-span-5 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#141413]">
                  <Wallet className="w-3.5 h-3.5 text-[#0E7C5B]" />
                  <span>Escenario de financiamiento</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: "completo", label: "Pago completo" },
                      { id: "gratuidad", label: "Con Gratuidad" },
                      { id: "beca_50", label: "Beca 50%" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFinancingMode(opt.id)}
                      className={`py-2 px-2.5 rounded-lg text-xs font-semibold border transition-colors ${
                        financingMode === opt.id
                          ? "bg-[#1B4FD8] text-white border-[#1B4FD8]"
                          : "bg-[#FAF9F6] text-[#57554F] border-[#E6E3DC] hover:border-[#C9C4B8]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-[#57554F] leading-relaxed">
                  {financingMode === "gratuidad"
                    ? "La Gratuidad cubre solo los años formales en instituciones adscritas (4+ años de acreditación) y el 60% más vulnerable. Si te atrasas, los semestres extra se pagan."
                    : financingMode === "beca_50"
                      ? "Simula cobertura del 50% sobre el arancel formal; los semestres de sobreduración y titulación se pagan completos."
                      : "Calcula el costo total real sumando años formales, promedio de semestres extra (sobreduración) y costo de titulación."}
                </p>
              </div>

              {/* PAES Inputs */}
              <div className="lg:col-span-7 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#141413]">
                    Tus puntajes PAES (100–1000)
                  </span>
                  <div className="no-print print:hidden flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-[#7C7970]">Probar con:</span>
                    {PAES_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setPaesScores(preset.scores)}
                        className="px-2 py-0.5 rounded bg-[#F3F1EC] hover:bg-[#E6E3DC] text-[11px] font-mono font-medium text-[#141413]"
                      >
                        {preset.label}
                      </button>
                    ))}
                    {hasAnyPaesInput(paesScores) ? (
                      <button
                        type="button"
                        onClick={() => setPaesScores(EMPTY_PAES_SCORES)}
                        className="px-2 py-0.5 text-[11px] text-[#B91C1C] hover:underline"
                      >
                        Borrar
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                  {(
                    [
                      { key: "nem", label: "NEM" },
                      { key: "ranking", label: "Ranking" },
                      { key: "lenguaje", label: "Lectora" },
                      { key: "m1", label: "M1" },
                      { key: "m2", label: "M2" },
                      { key: "historia", label: "Historia" },
                      { key: "ciencias", label: "Ciencias" },
                    ] as const
                  ).map((field) => (
                    <label key={field.key} className="block space-y-1">
                      <span className="block text-[11px] font-medium text-[#57554F]">
                        {field.label}
                      </span>
                      <input
                        type="number"
                        min={100}
                        max={1000}
                        value={paesScores[field.key] ?? ""}
                        onChange={(e) => {
                          const raw = e.target.value;
                          const num = raw === "" ? null : Number(raw);
                          setPaesScores((prev) => ({
                            ...prev,
                            [field.key]:
                              num !== null && Number.isFinite(num)
                                ? Math.min(1000, Math.max(0, num))
                                : null,
                          }));
                        }}
                        placeholder="—"
                        className="w-full h-9 px-2.5 rounded-lg border border-[#E6E3DC] bg-[#FAF9F6] focus:bg-white text-xs font-mono tabular-nums text-[#141413]"
                      />
                    </label>
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Visual Charts Row */}
      {activeCount >= 2 ? (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <CompareIncomeChart series={chartIncomeSeries} />
          <CompareMetricsBars items={chartMetricBars} />
        </section>
      ) : null}

      {/* Content by Mode */}
      {mode === "programas" ? (
        programItems.length === 0 ? (
          <EmptyState
            title="Compara programas específicos por sede y universidad"
            subtitle="Elige un ejemplo real o presiona + Comparar en cualquier resultado del explorador."
            presets={suggestedProgramSets}
            buildHref={(codes) => `/comparar?p=${codes.join(",")}`}
          />
        ) : (
          <ProgramasMatrix
            items={programItems}
            financingMode={financingMode}
            paesScores={paesScores}
            onRemove={handleRemoveId}
          />
        )
      ) : genericItems.length === 0 ? (
        <EmptyState
          title="Compara carreras genéricas a nivel nacional"
          subtitle="Contrasta sueldos del 1° al 5° año, percentiles P25–P75, empleabilidad y duración real entre distintas carreras."
          presets={suggestedGenericSets}
          buildHref={(codes) => `/comparar?mode=carreras&c=${codes.join(",")}`}
        />
      ) : (
        <CarrerasGenericasMatrix
          items={genericItems}
          onRemove={handleRemoveId}
        />
      )}
    </div>
  );
}

function EmptyState({
  title,
  subtitle,
  presets,
  buildHref,
}: {
  title: string;
  subtitle: string;
  presets: SuggestedCompareSet[];
  buildHref: (codes: string[]) => string;
}) {
  return (
    <div className="bg-white border border-[#E6E3DC] rounded-2xl p-6 sm:p-8 space-y-6">
      <div className="space-y-1">
        <h2 className="text-lg font-bold text-[#141413]">{title}</h2>
        <p className="text-sm text-[#57554F]">{subtitle}</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {presets.map((set) => (
          <Link
            key={set.title}
            href={buildHref(set.codes)}
            className="border border-[#E6E3DC] hover:border-[#1B4FD8] bg-[#FAF9F6] rounded-xl p-4 transition-colors space-y-1.5"
          >
            <div className="text-sm font-bold text-[#141413]">{set.title}</div>
            <p className="text-xs text-[#57554F]">{set.subtitle}</p>
            <div className="pt-2 text-xs font-semibold text-[#1B4FD8]">
              Cargar comparación ({set.codes.length}) →
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

function ProgramasMatrix({
  items,
  financingMode,
  paesScores,
  onRemove,
}: {
  items: CompareItem[];
  financingMode: FinancingMode;
  paesScores: PaesScores;
  onRemove: (code: string) => void;
}) {
  const showPaesRow = hasAnyPaesInput(paesScores);

  const validArancel = items
    .map((i) => i.programa.arancel_anual_clp)
    .filter((v): v is number => v !== null);
  const minArancel = validArancel.length > 1 ? Math.min(...validArancel) : null;

  const financingResults = items.map((i) =>
    computeFinancingSummary(i, financingMode)
  );
  const validCostosSim = financingResults
    .map((f) => f.costoEstimadoClp)
    .filter((v): v is number => v !== null);
  const minCostoSim = validCostosSim.length > 1 ? Math.min(...validCostosSim) : null;

  const validEmp = items
    .map((i) => i.empleabilidad_1er_ano)
    .filter((v): v is number => v !== null);
  const maxEmp = validEmp.length > 1 ? Math.max(...validEmp) : null;

  const validIng = items
    .map((i) => i.ingreso_4to_ano_clp)
    .filter((v): v is number => v !== null);
  const maxIng = validIng.length > 1 ? Math.max(...validIng) : null;

  const validRet = items
    .map((i) => i.retencion_1er_ano)
    .filter((v): v is number => v !== null);
  const maxRet = validRet.length > 1 ? Math.max(...validRet) : null;

  return (
    <div className="bg-white border border-[#E6E3DC] rounded-2xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[680px]">
          <thead>
            <tr className="border-b border-[#E6E3DC] bg-[#FAF9F6]">
              <th className="p-4 w-52 text-xs font-mono uppercase tracking-wider text-[#7C7970] align-top">
                Criterio
              </th>
              {items.map((item, idx) => (
                <th
                  key={item.programa.codigo_unico}
                  className="p-4 align-top min-w-[210px]"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{
                            backgroundColor:
                              COMPARE_SERIES_COLORS[idx % COMPARE_SERIES_COLORS.length],
                          }}
                        />
                        <IesTypeBadge tipo={item.programa.tipo_ies} />
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemove(item.programa.codigo_unico)}
                        className="no-print print:hidden p-1 rounded hover:bg-[#E6E3DC] text-[#7C7970] hover:text-[#141413]"
                        aria-label={`Quitar ${item.programa.nombre_carrera}`}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <Link
                      href={`/programa/${item.programa.codigo_unico}`}
                      className="block text-sm font-bold text-[#141413] hover:text-[#1B4FD8] leading-snug"
                    >
                      {item.programa.nombre_carrera}
                    </Link>
                    <Link
                      href={`/institucion/${item.institucion?.slug ?? item.programa.cod_institucion}`}
                      className="block text-xs font-medium text-[#57554F] hover:underline"
                    >
                      {item.institucion?.nombre ?? item.programa.nombre_institucion}
                    </Link>
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-[#F3F1EC] text-xs sm:text-sm">
            {showPaesRow ? (
              <tr className="bg-[#EEF3FF]/45">
                <td className="p-4 font-semibold text-[#1B4FD8]">
                  Tu Ponderado PAES vs. Corte / Promedio
                </td>
                {items.map((item) => {
                  const res = computeWeightedPaes(
                    paesScores,
                    item.programa.admision.ponderaciones,
                    {
                      corte_2026: item.programa.admision.corte_2026,
                      corte_2025: item.programa.admision.corte_2025,
                      corte_2024: item.programa.admision.corte_2024,
                      promedio_paes: item.programa.admision.promedio_paes,
                    }
                  );
                  return (
                    <td key={item.programa.codigo_unico} className="p-4">
                      {!res.applicable ? (
                        <span className="text-xs text-[#7C7970]">
                          Sin ponderaciones PAES
                        </span>
                      ) : res.status === "incomplete" ? (
                        <span className="text-xs text-[#B45309]">
                          Falta: {res.missingFields.join(", ")}
                        </span>
                      ) : (
                        <div className="space-y-1">
                          <div className="font-mono tabular-nums font-bold text-[#141413] text-base">
                            {formatNumber(res.ponderado, 1)} pts
                          </div>
                          {res.delta !== null ? (
                            <span
                              className={`inline-block text-[11px] font-mono px-2 py-0.5 rounded font-semibold ${
                                res.status === "above"
                                  ? "bg-[#EAF7F2] text-[#0E7C5B]"
                                  : res.status === "near"
                                    ? "bg-[#FEF5E7] text-[#B45309]"
                                    : "bg-[#FEF2F2] text-[#B91C1C]"
                              }`}
                            >
                              {res.delta >= 0 ? `+${res.delta}` : res.delta} pts{" "}
                              {res.referenciaTipo === "corte"
                                ? `vs. corte ${res.referenciaAno}`
                                : "vs. prom. 2025"}
                            </span>
                          ) : (
                            <span className="block text-[11px] text-[#7C7970]">
                              Sin corte ni promedio de referencia
                            </span>
                          )}
                          {res.electivaUsada ? (
                            <span className="block text-[10px] text-[#57554F]">
                              Electiva: {res.electivaUsada}
                              {res.hasOtros ? ` · +${res.otrosWeight}% prueba esp.` : ""}
                            </span>
                          ) : null}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ) : null}

            <tr>
              <td className="p-4 font-semibold text-[#57554F]">
                Puntaje de corte oficial (DEMRE)
              </td>
              {items.map((item) => {
                const { corte_2026, corte_2025, corte_2024, situacion_m2 } =
                  item.programa.admision;
                const latest = corte_2026 ?? corte_2025 ?? corte_2024;
                const latestYear =
                  corte_2026 !== null
                    ? 2026
                    : corte_2025 !== null
                      ? 2025
                      : corte_2024 !== null
                        ? 2024
                        : null;
                return (
                  <td
                    key={item.programa.codigo_unico}
                    className="p-4 font-mono tabular-nums text-xs text-[#141413]"
                  >
                    {latest !== null ? (
                      <div className="space-y-1">
                        <div className="font-bold text-sm">
                          {formatNumber(latest, 1)}{" "}
                          <span className="text-[11px] font-normal text-[#7C7970]">
                            ({latestYear})
                          </span>
                        </div>
                        {corte_2025 !== null || corte_2024 !== null ? (
                          <div className="text-[11px] text-[#57554F]">
                            {corte_2025 !== null && latestYear !== 2025
                              ? `2025: ${formatNumber(corte_2025, 1)}`
                              : ""}
                            {corte_2025 !== null &&
                            latestYear !== 2025 &&
                            corte_2024 !== null
                              ? " · "
                              : ""}
                            {corte_2024 !== null && latestYear !== 2024
                              ? `2024: ${formatNumber(corte_2024, 1)}`
                              : ""}
                          </div>
                        ) : null}
                        {situacion_m2 && situacion_m2 !== "NO_SOLICITA" ? (
                          <span className="inline-block text-[10px] font-sans font-medium px-1.5 py-0.5 rounded bg-[#FEF5E7] text-[#B45309] border border-[#F6DFB8]">
                            M2: {situacion_m2.toLowerCase()}
                          </span>
                        ) : null}
                      </div>
                    ) : (
                      <span className="font-sans text-[#7C7970]">
                        {item.programa.codigo_demre === null &&
                        item.programa.admision.promedio_paes === null &&
                        Object.values(item.programa.admision.ponderaciones).every(
                          (w) => (w ?? 0) <= 0
                        )
                          ? "Sin corte · Otra vía de acceso"
                          : "Sin corte centralizado"}
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="p-4 font-semibold text-[#57554F]">
                Acreditación y Gratuidad
              </td>
              {items.map((item) => (
                <td key={item.programa.codigo_unico} className="p-4">
                  <div className="flex flex-wrap gap-1.5">
                    <AccreditationBadge
                      acreditada={item.institucion?.acreditacion.acreditada ?? false}
                      anos={item.institucion?.acreditacion.anos}
                    />
                    <GratuidadBadge
                      adscrita={item.institucion?.adscrita_gratuidad}
                    />
                  </div>
                </td>
              ))}
            </tr>

            <tr>
              <td className="p-4 font-semibold text-[#57554F]">
                Sede · Región · Jornada
              </td>
              {items.map((item) => (
                <td key={item.programa.codigo_unico} className="p-4 text-xs text-[#141413]">
                  <div>{item.programa.sede}</div>
                  <div className="text-[#57554F]">
                    {item.programa.region} · {item.programa.jornada}
                  </div>
                </td>
              ))}
            </tr>

            <tr>
              <td className="p-4 font-semibold text-[#57554F]">Arancel anual 2026</td>
              {items.map((item) => {
                const isBest =
                  minArancel !== null && item.programa.arancel_anual_clp === minArancel;
                return (
                  <td
                    key={item.programa.codigo_unico}
                    className={`p-4 font-mono tabular-nums font-bold ${
                      isBest ? "bg-[#EAF7F2]/60 text-[#0E7C5B]" : "text-[#141413]"
                    }`}
                  >
                    {formatCLP(item.programa.arancel_anual_clp)}
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="p-4 font-semibold text-[#57554F]">
                Costo total simulado{" "}
                <span className="block text-[11px] font-normal text-[#7C7970]">
                  {financingMode === "gratuidad"
                    ? "Escenario: Con Gratuidad"
                    : financingMode === "beca_50"
                      ? "Escenario: Beca 50%"
                      : "Escenario: Pago completo"}
                </span>
              </td>
              {items.map((item, idx) => {
                const fin = financingResults[idx];
                const isBest =
                  minCostoSim !== null && fin.costoEstimadoClp === minCostoSim;
                return (
                  <td
                    key={item.programa.codigo_unico}
                    className={`p-4 font-mono tabular-nums ${
                      isBest ? "bg-[#EAF7F2]/60 text-[#0E7C5B] font-bold" : "text-[#141413]"
                    }`}
                  >
                    <div className="font-bold">
                      {formatCLPCompact(fin.costoEstimadoClp)}
                    </div>
                    {financingMode === "gratuidad" ? (
                      <span className="block text-[10px] font-sans font-normal text-[#57554F]">
                        {fin.cubreGratuidad
                          ? fin.sobreduracionSem > 0
                            ? `Adscrita · solo pagas ${fin.sobreduracionSem} sem extra`
                            : "Adscrita · años formales cubiertos"
                          : fin.gratuidadOficial
                            ? "Institución no adscrita a Gratuidad"
                            : "IES <4 años acred. (no aplica Gratuidad)"}
                      </span>
                    ) : fin.ahorroClp && fin.ahorroClp > 0 ? (
                      <span className="block text-[10px] font-sans font-normal text-[#0E7C5B]">
                        Ahorro estimado: {formatCLPCompact(fin.ahorroClp)}
                      </span>
                    ) : (
                      <span className="block text-[10px] font-sans font-normal text-[#7C7970]">
                        {fin.sobreduracionSem > 0
                          ? `Incluye +${fin.sobreduracionSem} sem extra y titulación`
                          : "Según duración formal y titulación"}
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="p-4 font-semibold text-[#57554F]">
                Esfuerzo financiero
                <span className="block text-[11px] font-normal text-[#7C7970]">
                  Meses de sueldo 4° año equivalentes al costo simulado
                </span>
              </td>
              {items.map((item, idx) => {
                const fin = financingResults[idx];
                return (
                  <td
                    key={item.programa.codigo_unico}
                    className="p-4 font-mono tabular-nums text-xs text-[#141413]"
                  >
                    {fin.mesesSueldo4to !== null
                      ? `${formatNumber(fin.mesesSueldo4to, 1)} meses de sueldo`
                      : "Sin dato suficiente"}
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="p-4 font-semibold text-[#57554F]">
                Duración formal vs. real
              </td>
              {items.map((item) => (
                <td
                  key={item.programa.codigo_unico}
                  className="p-4 font-mono tabular-nums text-xs text-[#141413]"
                >
                  <div>Formal: {formatSemesters(item.programa.duracion_formal_sem)}</div>
                  <div className="text-[#57554F]">
                    Real: {formatSemesters(item.duracion_real_sem)}
                  </div>
                </td>
              ))}
            </tr>

            <tr>
              <td className="p-4 font-semibold text-[#57554F]">
                Empleabilidad 1er año
              </td>
              {items.map((item) => {
                const isBest =
                  maxEmp !== null && item.empleabilidad_1er_ano === maxEmp;
                return (
                  <td
                    key={item.programa.codigo_unico}
                    className={`p-4 font-mono tabular-nums font-bold ${
                      isBest ? "bg-[#EAF7F2]/60 text-[#0E7C5B]" : "text-[#141413]"
                    }`}
                  >
                    {formatPercent(item.empleabilidad_1er_ano)}
                    <span className="block text-[10px] font-sans font-normal text-[#7C7970]">
                      {item.empleabilidad_fuente === "institucion"
                        ? "Dato institución"
                        : item.empleabilidad_fuente === "nacional"
                          ? "Promedio nacional"
                          : ""}
                    </span>
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="p-4 font-semibold text-[#57554F]">
                Empleabilidad 2° año
              </td>
              {items.map((item) => (
                <td
                  key={item.programa.codigo_unico}
                  className="p-4 font-mono tabular-nums text-[#141413]"
                >
                  {formatPercent(item.empleabilidad_2do_ano)}
                </td>
              ))}
            </tr>

            <tr>
              <td className="p-4 font-semibold text-[#57554F]">
                Ingreso bruto al 4° año
              </td>
              {items.map((item) => {
                const isBest =
                  maxIng !== null && item.ingreso_4to_ano_clp === maxIng;
                return (
                  <td
                    key={item.programa.codigo_unico}
                    className={`p-4 font-mono tabular-nums font-bold ${
                      isBest ? "bg-[#EAF7F2]/60 text-[#0E7C5B]" : "text-[#141413]"
                    }`}
                  >
                    {formatCLPCompact(item.ingreso_4to_ano_clp)}
                    <span className="block text-[10px] font-sans font-normal text-[#7C7970]">
                      {item.ingreso_4to_ano_label ?? "Promedio nacional"}
                    </span>
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="p-4 font-semibold text-[#57554F]">
                Retención 1er año
              </td>
              {items.map((item) => {
                const isBest =
                  maxRet !== null && item.retencion_1er_ano === maxRet;
                return (
                  <td
                    key={item.programa.codigo_unico}
                    className={`p-4 font-mono tabular-nums font-semibold ${
                      isBest ? "bg-[#EAF7F2]/60 text-[#0E7C5B]" : "text-[#141413]"
                    }`}
                  >
                    {formatPercent(item.retencion_1er_ano)}
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="p-4 font-semibold text-[#57554F]">
                Admisión 2025 (PAES / NEM / Vacantes)
              </td>
              {items.map((item) => (
                <td
                  key={item.programa.codigo_unico}
                  className="p-4 font-mono tabular-nums text-xs text-[#141413]"
                >
                  <div>
                    PAES:{" "}
                    {item.programa.admision.promedio_paes
                      ? `${formatNumber(item.programa.admision.promedio_paes, 1)} pts`
                      : item.programa.codigo_demre === null &&
                          Object.values(item.programa.admision.ponderaciones).every(
                            (w) => (w ?? 0) <= 0
                          )
                        ? "No exige PAES (otra vía)"
                        : "Sin dato"}
                  </div>
                  <div className="text-[#57554F]">
                    NEM:{" "}
                    {item.programa.admision.promedio_nem
                      ? formatNumber(item.programa.admision.promedio_nem, 2)
                      : "Sin dato"}{" "}
                    · Vacantes: {item.programa.admision.vacantes_1er_sem ?? "s/i"}
                  </div>
                  {item.programa.costo_matricula_anual_clp ? (
                    <div className="text-[#7C7970]">
                      Matrícula anual: {formatCLP(item.programa.costo_matricula_anual_clp)}
                    </div>
                  ) : null}
                </td>
              ))}
            </tr>

            <tr>
              <td className="p-4 font-semibold text-[#57554F]">
                Malla curricular oficial
              </td>
              {items.map((item) => (
                <td key={item.programa.codigo_unico} className="p-4 text-xs">
                  <MallaLink
                    variant="inline"
                    urlMalla={item.programa.url_malla}
                    urlMallaPdf={item.programa.url_malla_pdf}
                    urlMallaStatus={item.programa.url_malla_status}
                    nombreCarrera={item.programa.nombre_carrera}
                    institucionWeb={item.institucion?.web}
                  />
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CarrerasGenericasMatrix({
  items,
  onRemove,
}: {
  items: CompareCarreraGenericaItem[];
  onRemove: (id: string) => void;
}) {
  const validIng5 = items
    .map((i) => i.carrera.ingresos_promedio.ano_5)
    .filter((v): v is number => v !== null);
  const maxIng5 = validIng5.length > 1 ? Math.max(...validIng5) : null;

  const validEmp1 = items
    .map((i) => i.carrera.empleabilidad.ano_1)
    .filter((v): v is number => v !== null);
  const maxEmp1 = validEmp1.length > 1 ? Math.max(...validEmp1) : null;

  const validRet = items
    .map((i) => i.carrera.retencion_1er_ano)
    .filter((v): v is number => v !== null);
  const maxRet = validRet.length > 1 ? Math.max(...validRet) : null;

  const validArancel = items
    .map((i) => i.arancel_mediana_clp)
    .filter((v): v is number => v !== null);
  const minArancel = validArancel.length > 1 ? Math.min(...validArancel) : null;

  return (
    <div className="bg-white border border-[#E6E3DC] rounded-2xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[640px]">
          <thead>
            <tr className="border-b border-[#E6E3DC] bg-[#FAF9F6]">
              <th className="p-4 w-52 text-xs font-mono uppercase tracking-wider text-[#7C7970] align-top">
                Criterio nacional
              </th>
              {items.map((item, idx) => (
                <th key={item.carrera.id} className="p-4 align-top min-w-[210px]">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{
                            backgroundColor:
                              COMPARE_SERIES_COLORS[idx % COMPARE_SERIES_COLORS.length],
                          }}
                        />
                        <IesTypeBadge tipo={item.carrera.tipo_ies} />
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemove(item.carrera.id)}
                        className="no-print print:hidden p-1 rounded hover:bg-[#E6E3DC] text-[#7C7970] hover:text-[#141413]"
                        aria-label={`Quitar ${item.carrera.nombre}`}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <Link
                      href={`/carrera/${item.carrera.id}`}
                      className="block text-sm font-bold text-[#141413] hover:text-[#1B4FD8] leading-snug"
                    >
                      {item.carrera.nombre}
                    </Link>
                    <div className="text-xs text-[#57554F]">{item.carrera.area}</div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-[#F3F1EC] text-xs sm:text-sm">
            <tr>
              <td className="p-4 font-semibold text-[#57554F]">
                Oferta vigente 2026
              </td>
              {items.map((item) => (
                <td
                  key={item.carrera.id}
                  className="p-4 font-mono tabular-nums text-xs text-[#141413]"
                >
                  <div>{formatNumber(item.programas_count)} programas</div>
                  <div className="text-[#57554F]">
                    en {formatNumber(item.instituciones_count)} instituciones
                  </div>
                </td>
              ))}
            </tr>

            <tr>
              <td className="p-4 font-semibold text-[#57554F]">
                Arancel anual mediano 2026
              </td>
              {items.map((item) => {
                const isBest =
                  minArancel !== null && item.arancel_mediana_clp === minArancel;
                return (
                  <td
                    key={item.carrera.id}
                    className={`p-4 font-mono tabular-nums font-bold ${
                      isBest ? "bg-[#EAF7F2]/60 text-[#0E7C5B]" : "text-[#141413]"
                    }`}
                  >
                    {formatCLP(item.arancel_mediana_clp)}
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="p-4 font-semibold text-[#57554F]">
                Ingreso promedio 1er año
              </td>
              {items.map((item) => (
                <td
                  key={item.carrera.id}
                  className="p-4 font-mono tabular-nums text-[#141413]"
                >
                  {formatCLPCompact(item.carrera.ingresos_promedio.ano_1)}
                </td>
              ))}
            </tr>

            <tr>
              <td className="p-4 font-semibold text-[#57554F]">
                Ingreso promedio 5° año
              </td>
              {items.map((item) => {
                const isBest =
                  maxIng5 !== null && item.carrera.ingresos_promedio.ano_5 === maxIng5;
                return (
                  <td
                    key={item.carrera.id}
                    className={`p-4 font-mono tabular-nums font-bold ${
                      isBest ? "bg-[#EAF7F2]/60 text-[#0E7C5B]" : "text-[#141413]"
                    }`}
                  >
                    {formatCLPCompact(item.carrera.ingresos_promedio.ano_5)}
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="p-4 font-semibold text-[#57554F]">
                Mediana (P50) y Rango P25–P75 al 5° año
              </td>
              {items.map((item) => {
                const p5 = item.carrera.percentiles_ano_5;
                return (
                  <td
                    key={item.carrera.id}
                    className="p-4 font-mono tabular-nums text-xs text-[#141413]"
                  >
                    <div className="font-bold">{formatCLPCompact(p5.p50)}</div>
                    <div className="text-[#57554F]">
                      P25–P75: {formatCLPCompact(p5.p25)} – {formatCLPCompact(p5.p75)}
                    </div>
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="p-4 font-semibold text-[#57554F]">
                Empleabilidad 1er año
              </td>
              {items.map((item) => {
                const isBest =
                  maxEmp1 !== null && item.carrera.empleabilidad.ano_1 === maxEmp1;
                return (
                  <td
                    key={item.carrera.id}
                    className={`p-4 font-mono tabular-nums font-bold ${
                      isBest ? "bg-[#EAF7F2]/60 text-[#0E7C5B]" : "text-[#141413]"
                    }`}
                  >
                    {formatPercent(item.carrera.empleabilidad.ano_1)}
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="p-4 font-semibold text-[#57554F]">
                Empleabilidad 2° año
              </td>
              {items.map((item) => (
                <td
                  key={item.carrera.id}
                  className="p-4 font-mono tabular-nums text-[#141413]"
                >
                  {formatPercent(item.carrera.empleabilidad.ano_2)}
                </td>
              ))}
            </tr>

            <tr>
              <td className="p-4 font-semibold text-[#57554F]">
                Duración formal vs. real
              </td>
              {items.map((item) => (
                <td
                  key={item.carrera.id}
                  className="p-4 font-mono tabular-nums text-xs text-[#141413]"
                >
                  <div>Formal: {formatSemesters(item.carrera.duracion_formal)}</div>
                  <div className="text-[#57554F]">
                    Real: {formatSemesters(item.carrera.duracion_real)}
                    {item.carrera.sobreduracion_sem &&
                    item.carrera.sobreduracion_sem > 0
                      ? ` (+${item.carrera.sobreduracion_sem.toFixed(1)})`
                      : ""}
                  </div>
                </td>
              ))}
            </tr>

            <tr>
              <td className="p-4 font-semibold text-[#57554F]">
                Retención 1er año
              </td>
              {items.map((item) => {
                const isBest =
                  maxRet !== null && item.carrera.retencion_1er_ano === maxRet;
                return (
                  <td
                    key={item.carrera.id}
                    className={`p-4 font-mono tabular-nums font-semibold ${
                      isBest ? "bg-[#EAF7F2]/60 text-[#0E7C5B]" : "text-[#141413]"
                    }`}
                  >
                    {formatPercent(item.carrera.retencion_1er_ano)}
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="p-4 font-semibold text-[#57554F]">
                Matrícula y titulados nacionales
              </td>
              {items.map((item) => (
                <td
                  key={item.carrera.id}
                  className="p-4 font-mono tabular-nums text-xs text-[#141413]"
                >
                  <div>
                    Matrícula: {formatNumber(item.carrera.matricula_total.total)}
                  </div>
                  <div className="text-[#57554F]">
                    Titulados: {formatNumber(item.carrera.titulados.total)}
                  </div>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
