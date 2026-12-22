import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, ExternalLink, MapPin } from "lucide-react";
import { getInstitucionDetail } from "@/lib/sies-store";
import {
  formatNumber,
  formatPercent,
  formatSemesters,
  iesTypeLabel,
} from "@/lib/format";
import {
  AccreditationBadge,
  GratuidadBadge,
  IesTypeBadge,
  MetricPill,
} from "@/components/ui/badges";
import { EnrollmentBars } from "@/components/charts/enrollment-bars";
import { InstitucionProgramasTable } from "@/components/institucion-programas-table";
import { ReportDataIssueBanner } from "@/components/report-data-issue";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const detail = getInstitucionDetail(decodeURIComponent(slug));
  if (!detail) return { title: "Institución no encontrada" };
  return {
    title: detail.institucion.nombre,
    description: `Acreditación, carreras, retención, matrícula e infraestructura de ${detail.institucion.nombre} (SIES).`,
  };
}

export default async function InstitucionDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const detail = getInstitucionDetail(decodeURIComponent(slug));
  if (!detail) notFound();

  const { institucion: ies, programas } = detail;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <nav aria-label="Ruta de navegación" className="flex flex-wrap items-center gap-1.5 text-xs text-[#57554F]">
        <Link href="/" className="hover:text-[#141413]">Inicio</Link>
        <ChevronRight className="w-3.5 h-3.5 text-[#7C7970]" />
        <Link href="/instituciones" className="hover:text-[#141413]">Instituciones</Link>
        <ChevronRight className="w-3.5 h-3.5 text-[#7C7970]" />
        <span className="text-[#141413] font-medium truncate max-w-xs">{ies.nombre}</span>
      </nav>

      {/* Header */}
      <header className="bg-white border border-[#E6E3DC] rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <IesTypeBadge tipo={ies.tipo_ies} />
              <AccreditationBadge
                acreditada={ies.acreditacion.acreditada}
                anos={ies.acreditacion.anos}
              />
              <GratuidadBadge adscrita={ies.adscrita_gratuidad} />
              {ies.autonomia ? (
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F3F1EC] text-[#57554F]">
                  {ies.autonomia}
                </span>
              ) : null}
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#141413]">
              {ies.nombre}
            </h1>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs sm:text-sm text-[#57554F]">
              <span>{iesTypeLabel(ies.tipo_ies)}</span>
              {ies.direccion ? (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#7C7970]" />
                  <span>{ies.direccion}</span>
                </span>
              ) : null}
              {ies.tipo_sociedad ? <span>{ies.tipo_sociedad}</span> : null}
            </div>
          </div>

          {ies.web ? (
            <a
              href={ies.web.startsWith("http") ? ies.web : `https://${ies.web}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E6E3DC] hover:border-[#1B4FD8] text-xs font-semibold text-[#141413] bg-white shrink-0"
            >
              <span>Sitio oficial</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ) : null}
        </div>

        {ies.acreditacion.areas || ies.acreditacion.vigencia ? (
          <div className="bg-[#FAF9F6] border border-[#E6E3DC] rounded-xl p-4 text-xs text-[#57554F] space-y-1">
            {ies.acreditacion.vigencia ? (
              <div>
                <strong>Vigencia acreditación:</strong> {ies.acreditacion.vigencia}
              </div>
            ) : null}
            {ies.acreditacion.areas ? (
              <div>
                <strong>Áreas acreditadas:</strong> {ies.acreditacion.areas}
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <MetricPill
            label="Matrícula Pregrado 2026"
            value={formatNumber(ies.matricula_pregrado["2026"])}
          />
          <MetricPill
            label="Retención 1er año"
            value={formatPercent(ies.indicadores.retencion_1er_ano)}
            tone={
              ies.indicadores.retencion_1er_ano != null &&
              ies.indicadores.retencion_1er_ano >= 0.78
                ? "good"
                : "neutral"
            }
          />
          <MetricPill
            label="Duración real promedio"
            value={formatSemesters(ies.indicadores.duracion_real)}
          />
          <MetricPill
            label="Programas vigentes 2026"
            value={formatNumber(programas.length)}
          />
        </div>
      </header>

      {/* Matrícula + Docentes & Infraestructura */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-[#E6E3DC] rounded-2xl p-6 space-y-5">
          <h2 className="text-lg font-bold text-[#141413]">
            Evolución de matrícula y admisión
          </h2>
          <EnrollmentBars series={ies.matricula_pregrado} />

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <MetricPill
              label="Promedio PAES 1er año"
              value={
                ies.indicadores.paes_promedio
                  ? `${formatNumber(ies.indicadores.paes_promedio, 1)} pts`
                  : ies.tipo_ies === "U"
                    ? "Otra vía de acceso"
                    : "No exige PAES"
              }
            />
            <MetricPill
              label="Promedio NEM 1er año"
              value={
                ies.indicadores.nem_promedio
                  ? formatNumber(ies.indicadores.nem_promedio, 2)
                  : "Sin dato"
              }
            />
          </div>
          {ies.indicadores.paes_promedio === null ? (
            <p className="text-xs text-[#57554F]">
              {ies.tipo_ies === "U"
                ? "Esta universidad no registra promedio PAES ni puntajes de corte centralizados porque sus carreras ingresan por otra vía de acceso (admisión directa o requisitos propios)."
                : "Los IP y CFT no exigen PAES ni tienen puntaje de corte centralizado; su admisión es por vía directa."}
            </p>
          ) : null}
        </div>

        <div className="lg:col-span-6 bg-white border border-[#E6E3DC] rounded-2xl p-6 space-y-5">
          <h2 className="text-lg font-bold text-[#141413]">
            Cuerpo docente e infraestructura
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <MetricPill
              label="Docentes JCE totales"
              value={formatNumber(ies.docentes.total_jce, 1)}
            />
            <MetricPill
              label="Estudiantes por JCE"
              value={formatNumber(ies.docentes.estudiantes_por_jce, 1)}
            />
            <MetricPill
              label="% JCE con Doctorado"
              value={formatPercent(ies.docentes.pct_doctorado)}
            />
            <MetricPill
              label="% JCE con Magíster"
              value={formatPercent(ies.docentes.pct_magister)}
            />
            <MetricPill
              label="m² por estudiante"
              value={formatNumber(ies.infraestructura.m2_por_estudiante, 1)}
            />
            <MetricPill
              label="Laboratorios y talleres"
              value={formatNumber(ies.infraestructura.laboratorios_talleres)}
            />
          </div>
          <p className="text-xs text-[#7C7970]">
            JCE = Jornada Completa Equivalente (44 hrs semanales). Datos oficiales informados al SIES.
          </p>
        </div>
      </section>

      {/* Programas de la institución */}
      <section className="bg-white border border-[#E6E3DC] rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#141413]">
            Carreras impartidas en 2026 ({programas.length})
          </h2>
          <p className="text-xs text-[#57554F] mt-0.5">
            Explora aranceles, sedes, PAES y agrega programas al comparador.
          </p>
        </div>
        <InstitucionProgramasTable programas={programas} />
      </section>

      <ReportDataIssueBanner
        entityType="Institución"
        titleSuffix={ies.nombre}
        identifier={`cod_institucion ${ies.cod_institucion} — ${ies.nombre}`}
      />
    </div>
  );
}
