import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  ChevronRight,
  Clock,
  MapPin,
} from "lucide-react";
import { getProgramaDetail } from "@/lib/sies-store";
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
  MetricPill,
} from "@/components/ui/badges";
import { CompareButton } from "@/components/compare-button";
import { MallaLink } from "@/components/malla-link";
import { IncomeTrajectoryChart } from "@/components/charts/income-trajectory-chart";
import { PercentileRangeBar } from "@/components/charts/percentile-range-bar";
import { PaesWeightsBar } from "@/components/charts/paes-weights-bar";
import { GenderSplitBar } from "@/components/charts/enrollment-bars";
import { ReportDataIssueBanner } from "@/components/report-data-issue";

interface PageProps {
  params: Promise<{ codigo: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { codigo } = await params;
  const detail = getProgramaDetail(decodeURIComponent(codigo));
  if (!detail) return { title: "Programa no encontrado" };
  return {
    title: `${detail.programa.nombre_carrera} — ${detail.enriched.nombre_institucion}`,
    description: `Arancel 2026, acreditación, empleabilidad, ingresos y ponderaciones PAES de ${detail.programa.nombre_carrera} en ${detail.enriched.nombre_institucion}.`,
  };
}

export default async function ProgramaDetailPage({ params }: PageProps) {
  const { codigo } = await params;
  const detail = getProgramaDetail(decodeURIComponent(codigo));
  if (!detail) notFound();

  const {
    programa,
    enriched,
    institucion,
    carrera_generica,
    empleabilidad_especifica,
    similares,
  } = detail;

  const durFormal = programa.duracion_formal_sem;
  const durReal =
    empleabilidad_especifica?.duracion_real ?? carrera_generica?.duracion_real ?? null;
  const sobreduracion =
    durFormal != null && durReal != null ? Math.round((durReal - durFormal) * 10) / 10 : null;

  const costoRealEstimado =
    programa.arancel_anual_clp != null && durReal != null
      ? Math.round(programa.arancel_anual_clp * (durReal / 2)) +
        (programa.costo_titulacion_clp ?? 0)
      : null;

  const maxPercentileScale = Math.max(
    carrera_generica?.percentiles_ano_5.p90 ?? 0,
    carrera_generica?.percentiles_ano_1.p90 ?? 0,
    1
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Breadcrumb */}
      <nav aria-label="Ruta de navegación" className="flex flex-wrap items-center gap-1.5 text-xs text-[#57554F]">
        <Link href="/" className="hover:text-[#141413]">Inicio</Link>
        <ChevronRight className="w-3.5 h-3.5 text-[#7C7970]" />
        <Link href="/carreras" className="hover:text-[#141413]">Carreras</Link>
        {programa.area ? (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-[#7C7970]" />
            <Link
              href={`/carreras?area=${encodeURIComponent(programa.area)}`}
              className="hover:text-[#141413]"
            >
              {programa.area}
            </Link>
          </>
        ) : null}
        <ChevronRight className="w-3.5 h-3.5 text-[#7C7970]" />
        <span className="text-[#141413] font-medium truncate max-w-xs">
          {programa.nombre_carrera}
        </span>
      </nav>

      {/* Header */}
      <header className="bg-white border border-[#E6E3DC] rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <IesTypeBadge tipo={programa.tipo_ies} />
              <AccreditationBadge
                acreditada={enriched.acreditada}
                anos={enriched.acreditacion_anos}
              />
              <GratuidadBadge adscrita={enriched.adscrita_gratuidad} />
              {programa.nivel ? (
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F3F1EC] text-[#57554F]">
                  {programa.nivel}
                </span>
              ) : null}
              <span className="text-xs font-mono text-[#7C7970]">
                Código SIES: {programa.codigo_unico}
              </span>
              {programa.codigo_demre ? (
                <span className="text-xs font-mono text-[#7C7970]">
                  · DEMRE: {programa.codigo_demre}
                </span>
              ) : null}
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#141413]">
              {programa.nombre_carrera}
            </h1>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#57554F]">
              <Link
                href={`/institucion/${enriched.institucion_slug}`}
                className="inline-flex items-center gap-1.5 font-semibold text-[#1B4FD8] hover:underline"
              >
                <Building2 className="w-4 h-4" />
                <span>{enriched.nombre_institucion}</span>
              </Link>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#7C7970]" />
                <span>
                  {programa.sede ?? "Sede"} · {programa.region ?? "Chile"}
                </span>
              </span>
              {programa.jornada ? (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#7C7970]" />
                  <span>Jornada {programa.jornada}</span>
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <CompareButton
              codigo_unico={programa.codigo_unico}
              nombre_carrera={programa.nombre_carrera}
              nombre_institucion={enriched.nombre_institucion}
            />
            <MallaLink
              variant="button"
              urlMalla={programa.url_malla}
              urlMallaPdf={programa.url_malla_pdf}
              urlMallaStatus={programa.url_malla_status}
              nombreCarrera={programa.nombre_carrera}
              institucionWeb={institucion?.web}
            />
            {carrera_generica ? (
              <Link
                href={`/carrera/${carrera_generica.id}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F3F1EC] hover:bg-[#E6E3DC] text-xs sm:text-sm font-medium text-[#141413] transition-colors"
              >
                <span>Panorama nacional</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : null}
          </div>
        </div>

        {/* 4 Core KPI Tiles */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          <div className="bg-[#FAF9F6] border border-[#E6E3DC] rounded-xl p-4">
            <div className="text-xs text-[#7C7970]">Arancel anual 2026</div>
            <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-[#141413] mt-1">
              {formatCLP(programa.arancel_anual_clp)}
            </div>
            <div className="text-xs text-[#57554F] mt-1 font-mono tabular-nums">
              Titulación: {formatCLP(programa.costo_titulacion_clp)}
              {programa.costo_matricula_anual_clp
                ? ` · Matrícula: ${formatCLP(programa.costo_matricula_anual_clp)}`
                : ""}
            </div>
          </div>

          <div className="bg-[#FAF9F6] border border-[#E6E3DC] rounded-xl p-4">
            <div className="text-xs text-[#7C7970]">Costo total estimado</div>
            <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-[#141413] mt-1">
              {formatCLPCompact(costoRealEstimado ?? programa.costo_total_formal_clp)}
            </div>
            <div className="text-xs text-[#57554F] mt-1">
              {costoRealEstimado
                ? `Con duración real (${formatSemesters(durReal)})`
                : `Con duración formal (${formatSemesters(durFormal)})`}
            </div>
          </div>

          <div className="bg-[#FAF9F6] border border-[#E6E3DC] rounded-xl p-4">
            <div className="text-xs text-[#7C7970]">Empleabilidad 1er año</div>
            <div
              className={`text-xl sm:text-2xl font-bold font-mono tabular-nums mt-1 ${
                enriched.empleabilidad_1er_ano != null &&
                enriched.empleabilidad_1er_ano >= 0.75
                  ? "text-[#0E7C5B]"
                  : "text-[#141413]"
              }`}
            >
              {formatPercent(enriched.empleabilidad_1er_ano)}
            </div>
            <div className="text-xs text-[#57554F] mt-1">
              {enriched.empleabilidad_fuente === "institucion"
                ? "Específico de esta institución"
                : enriched.empleabilidad_fuente === "nacional"
                  ? "Promedio nacional carrera genérica"
                  : "Sin información publicada"}
            </div>
          </div>

          <div className="bg-[#FAF9F6] border border-[#E6E3DC] rounded-xl p-4">
            <div className="text-xs text-[#7C7970]">Ingreso al 4° año</div>
            <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-[#141413] mt-1">
              {formatCLPCompact(enriched.ingreso_4to_ano_clp)}
            </div>
            <div className="text-xs text-[#57554F] mt-1 truncate">
              {enriched.ingreso_4to_ano_label ?? "Bruto mensual promedio"}
            </div>
          </div>
        </div>

        {/* Sobreduración alert */}
        {sobreduracion !== null && sobreduracion > 1 ? (
          <div className="flex items-start gap-3 bg-[#FEF5E7] border border-[#F6DFB8] rounded-xl p-4 text-xs sm:text-sm text-[#78350F]">
            <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
            <div>
              <strong>Ojo con la duración real:</strong> aunque la malla formal es de{" "}
              <span className="font-mono font-semibold">{formatSemesters(durFormal)}</span>, en promedio los titulados tardan{" "}
              <span className="font-mono font-semibold">{formatSemesters(durReal)}</span>{" "}
              (+{sobreduracion.toFixed(1).replace(".", ",")} semestres). Tenlo en cuenta para tu presupuesto.
            </div>
          </div>
        ) : null}
      </header>

      {/* Main 2-col layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Ingresos y Proyección */}
        <section className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#E6E3DC] rounded-2xl p-6 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-[#141413]">
                Proyección laboral e ingresos
              </h2>
              <p className="text-xs text-[#57554F] mt-0.5">
                {empleabilidad_especifica
                  ? `Datos de la institución (${empleabilidad_especifica.nombre_titulo ?? programa.nombre_carrera}) combinados con la curva nacional de ${carrera_generica?.nombre ?? "la carrera"}.`
                  : `Referencia nacional para ${carrera_generica?.nombre ?? programa.nombre_carrera} en ${programa.tipo_ies}.`}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <MetricPill
                label="Retención 1er año"
                value={formatPercent(enriched.retencion_1er_ano)}
              />
              <MetricPill
                label="Empleabilidad 2° año"
                value={formatPercent(
                  empleabilidad_especifica?.empleabilidad_2do_ano ??
                    carrera_generica?.empleabilidad.ano_2
                )}
              />
              <MetricPill
                label="Duración formal"
                value={formatSemesters(durFormal)}
              />
              <MetricPill
                label="Duración real"
                value={formatSemesters(durReal)}
                tone={sobreduracion && sobreduracion > 1.5 ? "warn" : "neutral"}
              />
            </div>

            {carrera_generica ? (
              <>
                <IncomeTrajectoryChart
                  ingresos={carrera_generica.ingresos_promedio}
                  percentiles1={carrera_generica.percentiles_ano_1}
                  percentiles5={carrera_generica.percentiles_ano_5}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <PercentileRangeBar
                    title="Sueldos 1er año"
                    percentiles={carrera_generica.percentiles_ano_1}
                    maxScale={maxPercentileScale}
                  />
                  <PercentileRangeBar
                    title="Sueldos 5° año"
                    percentiles={carrera_generica.percentiles_ano_5}
                    maxScale={maxPercentileScale}
                  />
                </div>
              </>
            ) : (
              <div className="rounded-lg border border-[#E6E3DC] bg-[#FAF9F6] p-4 text-xs text-[#57554F]">
                Esta carrera no tiene serie nacional de percentiles publicada por el SIES (habitualmente por tamaño muestral acotado de titulados).
              </div>
            )}
          </div>
        </section>

        {/* Right: Admisión, Matrícula e Institución */}
        <aside className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#E6E3DC] rounded-2xl p-6 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-[#141413]">
                Admisión, vacantes y PAES
              </h2>
              <p className="text-xs text-[#57554F] mt-0.5">
                Requisitos de ingreso y perfil de quienes entraron en 2025.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <MetricPill
                label="Vacantes 1er sem."
                value={formatNumber(programa.admision.vacantes_1er_sem)}
              />
              <MetricPill
                label="Promedio PAES 2025"
                value={
                  programa.admision.promedio_paes
                    ? `${formatNumber(programa.admision.promedio_paes, 1)} pts`
                    : enriched.pide_paes
                      ? "Sin dato"
                      : "No exige PAES"
                }
              />
              <MetricPill
                label="Promedio NEM"
                value={
                  programa.admision.promedio_nem
                    ? formatNumber(programa.admision.promedio_nem, 2)
                    : "Sin dato"
                }
              />
              <MetricPill
                label="Matrícula total 2025"
                value={formatNumber(programa.matricula_total.total)}
              />
            </div>

            {(programa.admision.corte_2026 !== null ||
              programa.admision.corte_2025 !== null ||
              programa.admision.corte_2024 !== null) ? (
              <div className="rounded-xl border border-[#D5E1FC] bg-[#EEF3FF]/60 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#1B4FD8]">
                    Puntajes de corte oficiales (DEMRE)
                  </span>
                  {programa.admision.situacion_m2 &&
                  programa.admision.situacion_m2 !== "NO_SOLICITA" ? (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white text-[#B45309] border border-[#F6DFB8]">
                      M2: {programa.admision.situacion_m2}
                    </span>
                  ) : null}
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[
                    { yr: "2026", val: programa.admision.corte_2026 },
                    { yr: "2025", val: programa.admision.corte_2025 },
                    { yr: "2024", val: programa.admision.corte_2024 },
                  ].map((c) => (
                    <div
                      key={c.yr}
                      className="bg-white rounded-lg border border-[#E6E3DC] py-2 px-1"
                    >
                      <div className="text-[10px] font-mono text-[#7C7970]">
                        Admisión {c.yr}
                      </div>
                      <div className="text-sm font-mono font-bold text-[#141413] tabular-nums mt-0.5">
                        {c.val !== null ? formatNumber(c.val, 1) : "—"}
                      </div>
                    </div>
                  ))}
                </div>
                {(programa.admision.vacantes_bea ||
                  programa.admision.vacantes_pace ||
                  programa.admision.vacantes_mujeres) ? (
                  <div className="text-[11px] font-mono text-[#57554F] pt-0.5">
                    Cupos especiales:{" "}
                    {[
                      programa.admision.vacantes_bea
                        ? `BEA ${programa.admision.vacantes_bea}`
                        : null,
                      programa.admision.vacantes_pace
                        ? `PACE ${programa.admision.vacantes_pace}`
                        : null,
                      programa.admision.vacantes_mujeres
                        ? `+Mujeres ${programa.admision.vacantes_mujeres}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                ) : null}
              </div>
            ) : !enriched.pide_paes ? (
              <div className="rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] p-4 space-y-1">
                <div className="text-xs font-bold text-[#141413]">
                  Sin puntaje de corte PAES · Otra vía de acceso
                </div>
                <p className="text-xs text-[#57554F] leading-relaxed">
                  Esta carrera no exige PAES ni participa del sistema de admisión centralizada (DEMRE), ya que cuenta con otra vía de ingreso (admisión directa, vespertina o requisitos propios de la institución).
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] p-3.5 text-xs text-[#57554F]">
                Sin puntaje de corte DEMRE publicado para los procesos 2024–2026.
              </div>
            )}

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#141413]">
                Ponderaciones de admisión
              </div>
              <PaesWeightsBar ponderaciones={programa.admision.ponderaciones} />
            </div>

            <GenderSplitBar
              mujeres={programa.matricula_total.fem}
              hombres={programa.matricula_total.masc}
              label="Matrícula total por género (2025)"
            />
          </div>

          {institucion ? (
            <div className="bg-white border border-[#E6E3DC] rounded-2xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#141413]">
                    Sobre {institucion.nombre}
                  </h3>
                  <p className="text-xs text-[#57554F] mt-0.5">
                    {institucion.autonomia ?? ""} · {institucion.acreditacion.vigencia ?? ""}
                  </p>
                </div>
                <AccreditationBadge
                  acreditada={institucion.acreditacion.acreditada}
                  anos={institucion.acreditacion.anos}
                />
              </div>

              {institucion.acreditacion.areas ? (
                <p className="text-xs text-[#57554F] leading-relaxed">
                  <strong>Áreas acreditadas:</strong> {institucion.acreditacion.areas}
                </p>
              ) : null}

              <div className="grid grid-cols-2 gap-2.5">
                <MetricPill
                  label="Retención IES 1er año"
                  value={formatPercent(institucion.indicadores.retencion_1er_ano)}
                />
                <MetricPill
                  label="Estudiantes / Docente JCE"
                  value={formatNumber(institucion.docentes.estudiantes_por_jce, 1)}
                />
              </div>

              <Link
                href={`/institucion/${institucion.slug}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4FD8] hover:underline"
              >
                <span>Ver ficha completa de la institución</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : null}
        </aside>
      </div>

      {/* Sibling programs */}
      {similares.length > 0 ? (
        <section className="bg-white border border-[#E6E3DC] rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[#141413]">
                Otras opciones de {programa.carrera_generica ?? "esta carrera"}
              </h2>
              <p className="text-xs text-[#57554F]">
                Compara arancel y acreditación en otras sedes o instituciones.
              </p>
            </div>
            {carrera_generica ? (
              <Link
                href={`/carrera/${carrera_generica.id}`}
                className="text-xs font-semibold text-[#1B4FD8] hover:underline"
              >
                Ver todas las instituciones
              </Link>
            ) : null}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#E6E3DC] text-[11px] font-mono uppercase tracking-wider text-[#7C7970]">
                  <th className="py-2.5 pr-3">Institución / Carrera</th>
                  <th className="py-2.5 px-3">Región · Jornada</th>
                  <th className="py-2.5 px-3 text-right">Arancel 2026</th>
                  <th className="py-2.5 px-3 text-right">Empleab. 1°</th>
                  <th className="py-2.5 pl-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F1EC]">
                {similares.map((sim) => (
                  <tr key={sim.codigo_unico} className="hover:bg-[#FAF9F6]">
                    <td className="py-3 pr-3">
                      <Link
                        href={`/programa/${sim.codigo_unico}`}
                        className="font-semibold text-[#141413] hover:text-[#1B4FD8]"
                      >
                        {sim.nombre_institucion}
                      </Link>
                      <div className="text-xs text-[#57554F]">{sim.nombre_carrera}</div>
                    </td>
                    <td className="py-3 px-3 text-xs text-[#57554F]">
                      {sim.region} · {sim.jornada}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-medium text-[#141413]">
                      {formatCLP(sim.arancel_anual_clp)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-medium text-[#0E7C5B]">
                      {formatPercent(sim.empleabilidad_1er_ano)}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <CompareButton
                        compact
                        codigo_unico={sim.codigo_unico}
                        nombre_carrera={sim.nombre_carrera}
                        nombre_institucion={sim.nombre_institucion}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <ReportDataIssueBanner
        entityType="Programa / Sede"
        titleSuffix={`${programa.nombre_carrera} (${enriched.nombre_institucion})`}
        identifier={`${programa.codigo_unico} — ${programa.nombre_carrera} (${enriched.nombre_institucion}, ${programa.sede ?? programa.region ?? ""})`}
      />
    </div>
  );
}
