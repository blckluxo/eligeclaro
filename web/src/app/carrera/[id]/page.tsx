import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ChevronRight, Scale } from "lucide-react";
import { getCarreraGenericaDetail } from "@/lib/sies-store";
import {
  formatCLP,
  formatCLPCompact,
  formatNumber,
  formatPercent,
  formatSemesters,
  iesTypeLabel,
} from "@/lib/format";
import { AccreditationBadge, IesTypeBadge, MetricPill } from "@/components/ui/badges";
import { IncomeTrajectoryChart } from "@/components/charts/income-trajectory-chart";
import { PercentileRangeBar } from "@/components/charts/percentile-range-bar";
import { GenderSplitBar } from "@/components/charts/enrollment-bars";
import { CompareButton } from "@/components/compare-button";
import { ReportDataIssueBanner } from "@/components/report-data-issue";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const detail = getCarreraGenericaDetail(decodeURIComponent(id));
  if (!detail) return { title: "Carrera no encontrada" };
  return {
    title: `${detail.carrera.nombre} (${iesTypeLabel(detail.carrera.tipo_ies)})`,
    description: `Sueldos reales por percentiles, empleabilidad, retención y duración real de ${detail.carrera.nombre} en Chile.`,
  };
}

export default async function CarreraGenericaPage({ params }: PageProps) {
  const { id } = await params;
  const detail = getCarreraGenericaDetail(decodeURIComponent(id));
  if (!detail) notFound();

  const { carrera, empleabilidad_ies, programas, otras_modalidades } = detail;
  const maxScale = Math.max(
    carrera.percentiles_ano_5.p90 ?? 0,
    carrera.percentiles_ano_1.p90 ?? 0,
    1
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <nav aria-label="Ruta de navegación" className="flex flex-wrap items-center gap-1.5 text-xs text-[#57554F]">
        <Link href="/" className="hover:text-[#141413]">Inicio</Link>
        <ChevronRight className="w-3.5 h-3.5 text-[#7C7970]" />
        <Link href="/carreras" className="hover:text-[#141413]">Carreras</Link>
        <ChevronRight className="w-3.5 h-3.5 text-[#7C7970]" />
        <span className="text-[#141413] font-medium">{carrera.nombre}</span>
      </nav>

      {/* Header */}
      <header className="bg-white border border-[#E6E3DC] rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <IesTypeBadge tipo={carrera.tipo_ies} />
              {carrera.area ? (
                <Link
                  href={`/carreras?area=${encodeURIComponent(carrera.area)}`}
                  className="text-xs font-mono px-2 py-0.5 rounded bg-[#F3F1EC] text-[#57554F] hover:text-[#141413]"
                >
                  {carrera.area}
                </Link>
              ) : null}
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#141413]">
              {carrera.nombre}
            </h1>
            <p className="text-sm text-[#57554F]">
              Panorama nacional SIES en{" "}
              <strong>{iesTypeLabel(carrera.tipo_ies)}</strong> ·{" "}
              {formatNumber(programas.length)} programas vigentes en 2026.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href={`/comparar?mode=carreras&c=${encodeURIComponent(carrera.id)}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1B4FD8] hover:bg-[#153EB0] text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              <Scale className="w-3.5 h-3.5" />
              <span>Comparar carrera</span>
            </Link>
            {otras_modalidades.length > 0 ? (
              <>
                <span className="text-xs text-[#7C7970] ml-1">Ver en:</span>
                {otras_modalidades.map((otra) => (
                  <Link
                    key={otra.id}
                    href={`/carrera/${otra.id}`}
                    className="px-3 py-1.5 rounded-lg bg-[#F3F1EC] hover:bg-[#E6E3DC] text-xs font-semibold text-[#141413]"
                  >
                    {iesTypeLabel(otra.tipo_ies)}
                  </Link>
                ))}
              </>
            ) : null}
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          <MetricPill
            label="Ingreso promedio 1er año"
            value={formatCLPCompact(carrera.ingresos_promedio.ano_1)}
          />
          <MetricPill
            label="Ingreso promedio 5° año"
            value={formatCLPCompact(carrera.ingresos_promedio.ano_5)}
            tone="good"
          />
          <MetricPill
            label="Empleabilidad 1er año"
            value={formatPercent(carrera.empleabilidad.ano_1)}
            tone={
              carrera.empleabilidad.ano_1 != null && carrera.empleabilidad.ano_1 >= 0.75
                ? "good"
                : "neutral"
            }
          />
          <MetricPill
            label="Duración real vs formal"
            value={`${formatSemesters(carrera.duracion_real)}`}
            tone={
              carrera.sobreduracion_sem != null && carrera.sobreduracion_sem > 1.5
                ? "warn"
                : "neutral"
            }
          />
        </div>

        {carrera.sobreduracion_sem !== null && carrera.sobreduracion_sem > 1 ? (
          <div className="flex items-start gap-3 bg-[#FEF5E7] border border-[#F6DFB8] rounded-xl p-4 text-xs sm:text-sm text-[#78350F]">
            <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
            <span>
              La duración formal promedio es de{" "}
              <strong className="font-mono">{formatSemesters(carrera.duracion_formal)}</strong>,
              pero la duración real llega a{" "}
              <strong className="font-mono">{formatSemesters(carrera.duracion_real)}</strong>{" "}
              (+{carrera.sobreduracion_sem.toFixed(1).replace(".", ",")} semestres).
            </span>
          </div>
        ) : null}
      </header>

      {/* Ingresos + Población */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#E6E3DC] rounded-2xl p-6 space-y-5">
          <h2 className="text-lg font-bold text-[#141413]">
            Evolución salarial y dispersión real (P10–P90)
          </h2>
          <IncomeTrajectoryChart
            ingresos={carrera.ingresos_promedio}
            percentiles1={carrera.percentiles_ano_1}
            percentiles5={carrera.percentiles_ano_5}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <PercentileRangeBar
              title="1er año tras titularse"
              percentiles={carrera.percentiles_ano_1}
              maxScale={maxScale}
            />
            <PercentileRangeBar
              title="5° año tras titularse"
              percentiles={carrera.percentiles_ano_5}
              maxScale={maxScale}
            />
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E6E3DC] rounded-2xl p-6 space-y-5">
          <h2 className="text-lg font-bold text-[#141413]">
            Retención, matrícula y titulación
          </h2>

          <div className="grid grid-cols-2 gap-2.5">
            <MetricPill
              label="Retención 1er año"
              value={formatPercent(carrera.retencion_1er_ano)}
            />
            <MetricPill
              label="Empleabilidad 2° año"
              value={formatPercent(carrera.empleabilidad.ano_2)}
            />
            <MetricPill
              label="Matrícula 1er año"
              value={formatNumber(carrera.matricula_1er_ano.total)}
            />
            <MetricPill
              label="Titulados último año"
              value={formatNumber(carrera.titulados.total)}
            />
          </div>

          <GenderSplitBar
            mujeres={carrera.matricula_total.mujeres}
            hombres={carrera.matricula_total.hombres}
            label="Matrícula total nacional por género"
          />

          <GenderSplitBar
            mujeres={carrera.titulados.mujeres}
            hombres={carrera.titulados.hombres}
            label="Titulados por género"
          />
        </div>
      </section>

      {/* Empleabilidad por Institución */}
      {empleabilidad_ies.length > 0 ? (
        <section className="bg-white border border-[#E6E3DC] rounded-2xl p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[#141413]">
              Empleabilidad e ingresos según institución ({empleabilidad_ies.length})
            </h2>
            <p className="text-xs text-[#57554F] mt-0.5">
              Resultados específicos informados por el SIES para titulados de cada casa de estudios.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#E6E3DC] text-[11px] font-mono uppercase tracking-wider text-[#7C7970]">
                  <th className="py-2.5 pr-3">Institución / Título</th>
                  <th className="py-2.5 px-3 text-right">Retención 1°</th>
                  <th className="py-2.5 px-3 text-right">Dur. Real</th>
                  <th className="py-2.5 px-3 text-right">Empleab. 1°</th>
                  <th className="py-2.5 px-3 text-right">Empleab. 2°</th>
                  <th className="py-2.5 pl-3 text-right">Ingreso 4° año</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F1EC]">
                {empleabilidad_ies.map((e) => (
                  <tr key={e.id} className="hover:bg-[#FAF9F6]">
                    <td className="py-3 pr-3">
                      <Link
                        href={`/institucion/${e.institucion_slug}`}
                        className="font-semibold text-[#141413] hover:text-[#1B4FD8]"
                      >
                        {e.nombre_institucion}
                      </Link>
                      <div className="text-xs text-[#57554F]">{e.nombre_titulo}</div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {formatPercent(e.retencion_1er_ano)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {e.duracion_real ? `${e.duracion_real.toFixed(1)} sem` : "s/i"}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-[#0E7C5B]">
                      {formatPercent(e.empleabilidad_1er_ano)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {formatPercent(e.empleabilidad_2do_ano)}
                    </td>
                    <td className="py-3 pl-3 text-right font-mono tabular-nums text-xs">
                      {e.ingreso_4to_ano?.label ?? "Sin dato"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {/* Programas disponibles */}
      <section className="bg-white border border-[#E6E3DC] rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#141413]">
            Programas vigentes 2026 ({programas.length})
          </h2>
          <p className="text-xs text-[#57554F] mt-0.5">
            Selecciona hasta 4 sedes para compararlas lado a lado.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#E6E3DC] text-[11px] font-mono uppercase tracking-wider text-[#7C7970]">
                <th className="py-2.5 pr-3">Institución y Carrera</th>
                <th className="py-2.5 px-3">Acreditación</th>
                <th className="py-2.5 px-3">Sede · Jornada</th>
                <th className="py-2.5 px-3 text-right">Arancel 2026</th>
                <th className="py-2.5 px-3 text-right">PAES Prom.</th>
                <th className="py-2.5 pl-3 text-right">Comparar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F1EC]">
              {programas.slice(0, 60).map((p) => (
                <tr key={p.codigo_unico} className="hover:bg-[#FAF9F6]">
                  <td className="py-3 pr-3">
                    <Link
                      href={`/programa/${p.codigo_unico}`}
                      className="font-semibold text-[#141413] hover:text-[#1B4FD8]"
                    >
                      {p.nombre_carrera}
                    </Link>
                    <div className="text-xs text-[#57554F]">{p.nombre_institucion}</div>
                  </td>
                  <td className="py-3 px-3">
                    <AccreditationBadge
                      acreditada={p.acreditada}
                      anos={p.acreditacion_anos}
                    />
                  </td>
                  <td className="py-3 px-3 text-xs text-[#57554F]">
                    {p.region} · {p.sede} ({p.jornada})
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-medium">
                    {formatCLP(p.arancel_anual_clp)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    {p.promedio_paes ? formatNumber(p.promedio_paes, 1) : "—"}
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

        {programas.length > 60 ? (
          <div className="pt-2 text-xs text-[#57554F]">
            Mostrando 60 de {programas.length} programas.{" "}
            <Link
              href={`/carreras?q=${encodeURIComponent(carrera.nombre)}`}
              className="text-[#1B4FD8] font-semibold hover:underline"
            >
              Ver todos en el explorador con filtros por región
            </Link>
          </div>
        ) : null}
      </section>

      <ReportDataIssueBanner
        entityType="Carrera genérica"
        titleSuffix={`${carrera.nombre} (${iesTypeLabel(carrera.tipo_ies)})`}
        identifier={`${carrera.id} — ${carrera.nombre} (${iesTypeLabel(carrera.tipo_ies)})`}
      />
    </div>
  );
}
