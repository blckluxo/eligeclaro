import type { Metadata } from "next";
import Link from "next/link";
import {
  Archive,
  BookOpen,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  FileJson,
  Flag,
  ShieldCheck,
} from "lucide-react";
import { GOLD_DOWNLOAD_FILES, getMetadata, type GoldDownloadFile } from "@/lib/sies-store";
import { formatNumber, formatPercent } from "@/lib/format";
import { buildDataIssueUrl } from "@/lib/github-issues";

export const metadata: Metadata = {
  title: "Datos Abiertos, Auditoría y Metodología",
  description:
    "Descarga directa de los datasets Gold del SIES, auditoría automática del pipeline ETL, cobertura de llaves, glosario ciudadano de metodología y cómo citar EligeClaro.",
};

const RELEASE_ZIP_URL =
  "https://github.com/blckluxo/eligeclaro/releases/latest/download/eligeclaro-sies-gold-2026-2027.zip";

const FILE_DESCRIPTIONS: Record<GoldDownloadFile, string> = {
  "instituciones.json":
    "Universidades, IP y CFT con acreditación, finanzas IFRS, docentes JCE, matrícula e infraestructura.",
  "carreras_genericas.json":
    "Estadísticas nacionales por carrera genérica y tipo de institución: ingresos P10–P90, empleabilidad y sobreduración.",
  "empleabilidad.json":
    "Retención 1er año, duración real, empleabilidad y tramo de ingreso 4° año por institución y título.",
  "programas.json":
    "Oferta específica por sede, región y jornada: aranceles, vacantes, cortes DEMRE, ponderaciones y mallas validadas.",
  "search_index.json":
    "Índice compacto unificado para búsqueda instantánea en cliente (instituciones, carreras y programas).",
  "informes.json":
    "Catálogo documental de los archivos oficiales SIES indexados y los 3 tableros embebidos Power BI.",
  "metadata.json":
    "Versión de esquema, fecha de compilación, archivos Excel fuente y tamaños de cada artefacto Gold.",
  "data_quality_report.json":
    "Reporte automático de calidad ETL: llaves primarias, cobertura foránea, rangos y validación de mallas.",
};

const SOURCE_LABELS: Record<string, string> = {
  instituciones: "Instituciones (U, IP, CFT)",
  carreras_genericas: "Carreras genéricas",
  empleabilidad: "Empleabilidad e ingresos",
  programas: "Oferta de programas / sedes",
  informes: "Catálogo de informes SIES",
};

function formatFileSize(bytes?: number, mb?: number): string {
  if (bytes != null) {
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1).replace(".", ",")} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(2).replace(".", ",")} MB`;
  }
  if (mb != null) {
    return `${mb.toFixed(2).replace(".", ",")} MB`;
  }
  return "Metadato";
}

export default function DatosPage() {
  const { metadata: meta, quality } = getMetadata();
  const generatedDate = new Date(meta.generated_at).toLocaleDateString("es-CL", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const mv = quality.mallas_validation;
  const rejectedMallas = mv
    ? mv.rejected_news_redirect +
      mv.rejected_broken +
      mv.rejected_soft_404 +
      mv.rejected_generic_landing +
      mv.rejected_low_confidence
    : 0;

  const fkRows = [
    {
      label: "Programas → Instituciones",
      value: quality.foreign_key_coverage.programas_to_instituciones,
      note: "Cruce por código SIES de institución (cod_institucion).",
    },
    {
      label: "Empleabilidad → Instituciones",
      value: quality.foreign_key_coverage.empleabilidad_to_instituciones,
      note: "Incluye títulos históricos de instituciones fusionadas o cerradas.",
    },
    {
      label: "Empleabilidad → Carreras genéricas",
      value: quality.foreign_key_coverage.empleabilidad_to_carreras_genericas,
      note: "Cruce normalizado por tipo IES y carrera genérica.",
    },
    {
      label: "Programas → Carreras genéricas",
      value: quality.foreign_key_coverage.programas_to_carreras_genericas,
      note: "Programas sin carrera genérica homologada conservan ficha propia sin sueldo imputado.",
    },
  ];

  const unmatchedEmp =
    quality.foreign_key_coverage.unmatched_empleabilidad_carreras_genericas;
  const unmatchedProg =
    quality.foreign_key_coverage.unmatched_programas_carreras_genericas;

  const reportIssueUrl = buildDataIssueUrl({
    entityType: "Otro",
    titleSuffix: "Consulta o error en metodología / dataset Gold",
    identifier: `schema ${meta.schema_version} — /datos`,
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Cabecera */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="space-y-2 max-w-3xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#1B4FD8]">
            <Database className="w-3.5 h-3.5" />
            <span>Transparencia y Reproducibilidad</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#141413]">
            Datos Abiertos, Auditoría y Metodología
          </h1>
          <p className="text-sm sm:text-base text-[#57554F] leading-relaxed">
            Todo lo que muestra EligeClaro proviene de planillas oficiales del{" "}
            <a
              href="https://www.mifuturo.cl/sies/"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-[#141413]"
            >
              SIES (MINEDUC)
            </a>
            , procesadas por un pipeline ETL open source en Python con controles
            automáticos de integridad. Aquí puedes descargar los datasets limpios,
            revisar las métricas de calidad y entender nuestras reglas de cálculo.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-2 shrink-0">
          <div
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold ${
              quality.passed
                ? "bg-[#EAF7F2] border-[#C2E9D9] text-[#0E7C5B]"
                : "bg-[#FEF5E7] border-[#F6D59B] text-[#B45309]"
            }`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              Calidad ETL: {quality.passed ? "Aprobada" : "Con observaciones"} ·
              Esquema v{meta.schema_version}
            </span>
          </div>
          <span className="text-xs font-mono text-[#7C7970]">
            Compilado el {generatedDate} · {meta.total_gold_mb} MB Gold
          </span>
        </div>
      </header>

      {/* Descargas directas */}
      <section className="bg-white border border-[#E6E3DC] rounded-2xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#141413]">
              Descarga directa de datasets Gold (JSON)
            </h2>
            <p className="text-xs sm:text-sm text-[#57554F] mt-1">
              Listos para análisis en Python, R, Excel/Power Query o proyectos cívicos,
              sin necesidad de clonar el repositorio ni ejecutar el ETL.
            </p>
          </div>
          <a
            href={RELEASE_ZIP_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#1B4FD8] hover:bg-[#153EB0] text-white text-xs sm:text-sm font-semibold transition-colors shrink-0"
          >
            <Archive className="w-4 h-4" />
            <span>Descargar paquete completo (.zip)</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-80" />
          </a>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#E6E3DC] text-[11px] font-mono uppercase tracking-wider text-[#7C7970]">
                <th className="py-2.5 pr-4">Archivo</th>
                <th className="py-2.5 px-4">Contenido</th>
                <th className="py-2.5 px-4 text-right">Tamaño</th>
                <th className="py-2.5 pl-4 text-right">Descarga</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F1EC]">
              {GOLD_DOWNLOAD_FILES.map((file) => {
                const fileMeta = meta.files[file];
                return (
                  <tr key={file} className="hover:bg-[#FAF9F6]">
                    <td className="py-3 pr-4 font-mono text-xs font-semibold text-[#141413] whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <FileJson className="w-3.5 h-3.5 text-[#1B4FD8]" />
                        {file}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#57554F]">
                      {FILE_DESCRIPTIONS[file]}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-[#57554F] tabular-nums whitespace-nowrap">
                      {formatFileSize(fileMeta?.bytes, fileMeta?.mb)}
                    </td>
                    <td className="py-3 pl-4 text-right whitespace-nowrap">
                      <a
                        href={`/api/datos/${file}`}
                        download={file}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E6E3DC] bg-white hover:border-[#1B4FD8] hover:text-[#1B4FD8] text-xs font-medium text-[#141413] transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>JSON</span>
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Fuentes oficiales procesadas */}
      <section className="bg-white border border-[#E6E3DC] rounded-2xl p-6 sm:p-7 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#141413]">
              Fuentes oficiales procesadas
            </h2>
            <p className="text-xs sm:text-sm text-[#57554F] mt-0.5">
              Trazabilidad directa desde <code>metadata.json</code> hacia las planillas originales publicadas por SIES.
            </p>
          </div>
          <a
            href="https://github.com/blckluxo/eligeclaro/blob/main/docs/data-sources.md"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B4FD8] hover:underline"
          >
            <span>Ver manifiesto y runbook anual</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#E6E3DC] text-[11px] font-mono uppercase tracking-wider text-[#7C7970]">
                <th className="py-2.5 pr-4">Dominio</th>
                <th className="py-2.5 px-4">Archivo origen</th>
                <th className="py-2.5 px-4 text-right">Registros</th>
                <th className="py-2.5 pl-4 text-right">Filas pie omitidas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F1EC]">
              {Object.entries(meta.sources).map(([key, info]) => {
                const sourceFile =
                  typeof info.source_file === "string"
                    ? info.source_file
                    : "Escaneo recursivo de data/raw/";
                const records =
                  typeof info.records === "number" ? info.records : null;
                const skipped =
                  typeof info.skipped_rows === "number" ? info.skipped_rows : null;
                return (
                  <tr key={key} className="hover:bg-[#FAF9F6]">
                    <td className="py-3 pr-4 font-semibold text-[#141413]">
                      {SOURCE_LABELS[key] ?? key}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#57554F]">
                      {sourceFile}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-[#141413]">
                      {formatNumber(records)}
                    </td>
                    <td className="py-3 pl-4 text-right font-mono tabular-nums text-[#7C7970]">
                      {skipped != null ? formatNumber(skipped) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Auditoría ETL */}
      <section className="space-y-5">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-[#141413]">
            Auditoría automática de calidad (<code>data_quality_report.json</code>)
          </h2>
          <p className="text-xs sm:text-sm text-[#57554F] mt-0.5">
            Verificaciones ejecutadas en cada corrida del pipeline Python y revalidadas en nuestros tests de CI.
          </p>
        </div>

        {/* Conteos + KPIs críticos */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "Instituciones", value: formatNumber(quality.counts.instituciones), sub: "0 PK duplicadas" },
            { label: "Carreras genéricas", value: formatNumber(quality.counts.carreras_genericas), sub: "0 PK duplicadas" },
            { label: "Empleabilidad", value: formatNumber(quality.counts.empleabilidad), sub: "Por IES y título" },
            { label: "Programas oferta", value: formatNumber(quality.counts.programas), sub: "0 PK duplicadas" },
          ].map((item) => (
            <div
              key={item.label}
              className="bg-white border border-[#E6E3DC] rounded-xl p-4 space-y-1"
            >
              <div className="text-xs text-[#7C7970]">{item.label}</div>
              <div className="text-2xl font-mono font-bold text-[#141413] tabular-nums">
                {item.value}
              </div>
              <div className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0E7C5B]">
                <CheckCircle2 className="w-3 h-3" />
                <span>{item.sub}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Cobertura de llaves foráneas */}
          <div className="bg-white border border-[#E6E3DC] rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-bold text-[#141413]">
              Cobertura de llaves foráneas y rangos
            </h3>
            <div className="space-y-3.5">
              {fkRows.map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-medium text-[#141413]">{row.label}</span>
                    <span className="font-mono font-bold tabular-nums text-[#141413]">
                      {formatPercent(row.value, 2)}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#F3F1EC] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#1B4FD8]"
                      style={{ width: `${Math.min(100, row.value * 100)}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-[#7C7970]">{row.note}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#F3F1EC] text-xs">
              <div className="bg-[#FAF9F6] border border-[#E6E3DC] rounded-lg p-3">
                <div className="text-[#7C7970]">Errores de rango</div>
                <div className="font-mono font-bold text-lg text-[#0E7C5B] tabular-nums mt-0.5">
                  {quality.range_errors_count}
                </div>
              </div>
              <div className="bg-[#FAF9F6] border border-[#E6E3DC] rounded-lg p-3">
                <div className="text-[#7C7970]">Tramos ingreso sin parsear</div>
                <div className="font-mono font-bold text-lg text-[#0E7C5B] tabular-nums mt-0.5">
                  {quality.unparsed_income_brackets_count}
                </div>
              </div>
            </div>
          </div>

          {/* Enriquecimiento Acceso/DEMRE y Mallas */}
          <div className="bg-white border border-[#E6E3DC] rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-bold text-[#141413]">
              Enriquecimiento Acceso MINEDUC / DEMRE y mallas
            </h3>
            {quality.acceso_enrichment ? (
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-[#FAF9F6] border border-[#E6E3DC] rounded-lg p-3">
                  <div className="text-[#7C7970]">Programas con corte DEMRE</div>
                  <div className="font-mono font-bold text-lg text-[#141413] tabular-nums mt-0.5">
                    {formatNumber(quality.acceso_enrichment.programas_con_corte_demre)}
                  </div>
                </div>
                <div className="bg-[#FAF9F6] border border-[#E6E3DC] rounded-lg p-3">
                  <div className="text-[#7C7970]">Mallas verificadas activas</div>
                  <div className="font-mono font-bold text-lg text-[#0E7C5B] tabular-nums mt-0.5">
                    {formatNumber(quality.acceso_enrichment.programas_con_url_malla)}
                  </div>
                </div>
                <div className="bg-[#FAF9F6] border border-[#E6E3DC] rounded-lg p-3">
                  <div className="text-[#7C7970]">IES con info beneficios</div>
                  <div className="font-mono font-bold text-lg text-[#141413] tabular-nums mt-0.5">
                    {formatNumber(quality.acceso_enrichment.instituciones_con_beneficios)}
                  </div>
                </div>
                <div className="bg-[#FAF9F6] border border-[#E6E3DC] rounded-lg p-3">
                  <div className="text-[#7C7970]">IES adscritas a Gratuidad</div>
                  <div className="font-mono font-bold text-lg text-[#1B4FD8] tabular-nums mt-0.5">
                    {formatNumber(quality.acceso_enrichment.instituciones_con_gratuidad)}
                  </div>
                </div>
              </div>
            ) : null}

            {mv ? (
              <div className="pt-3 border-t border-[#F3F1EC] space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#141413]">
                    Desglose de validación de enlaces de malla
                  </span>
                  <span className="font-mono text-[#57554F]">
                    {formatNumber(rejectedMallas)} filtradas
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-[11px]">
                  <div className="px-2.5 py-1.5 rounded bg-[#EAF7F2] text-[#0E7C5B]">
                    PDF directo: {formatNumber(mv.verified_pdf)}
                  </div>
                  <div className="px-2.5 py-1.5 rounded bg-[#EAF7F2] text-[#0E7C5B]">
                    Página válida: {formatNumber(mv.verified_page)}
                  </div>
                  <div className="px-2.5 py-1.5 rounded bg-[#EEF3FF] text-[#1B4FD8]">
                    PDF hallado: {formatNumber(mv.discovered_pdf)}
                  </div>
                  <div className="px-2.5 py-1.5 rounded bg-[#F3F1EC] text-[#57554F]">
                    Rotas (HTTP): {formatNumber(mv.rejected_broken)}
                  </div>
                  <div className="px-2.5 py-1.5 rounded bg-[#F3F1EC] text-[#57554F]">
                    Redir. noticia: {formatNumber(mv.rejected_news_redirect)}
                  </div>
                  <div className="px-2.5 py-1.5 rounded bg-[#F3F1EC] text-[#57554F]">
                    Baja confianza: {formatNumber(mv.rejected_low_confidence)}
                  </div>
                  <div className="px-2.5 py-1.5 rounded bg-[#F3F1EC] text-[#57554F]">
                    Soft 404: {formatNumber(mv.rejected_soft_404)}
                  </div>
                  <div className="px-2.5 py-1.5 rounded bg-[#F3F1EC] text-[#57554F]">
                    Landing genérica: {formatNumber(mv.rejected_generic_landing)}
                  </div>
                  <div className="px-2.5 py-1.5 rounded bg-[#F3F1EC] text-[#7C7970]">
                    Sin URL origen: {formatNumber(mv.missing)}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* Muestras sin emparejar */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <details className="bg-white border border-[#E6E3DC] rounded-xl p-4 text-xs">
            <summary className="cursor-pointer font-semibold text-[#141413]">
              Muestra: Empleabilidad sin carrera genérica homologada ({unmatchedEmp.length})
            </summary>
            <ul className="mt-3 space-y-1 font-mono text-[11px] text-[#57554F] max-h-56 overflow-y-auto pr-2">
              {unmatchedEmp.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </details>

          <details className="bg-white border border-[#E6E3DC] rounded-xl p-4 text-xs">
            <summary className="cursor-pointer font-semibold text-[#141413]">
              Muestra: Programas sin carrera genérica homologada ({unmatchedProg.length})
            </summary>
            <ul className="mt-3 space-y-1 font-mono text-[11px] text-[#57554F] max-h-56 overflow-y-auto pr-2">
              {unmatchedProg.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </details>
        </div>
      </section>

      {/* Metodología y glosario ciudadano */}
      <section className="bg-white border border-[#E6E3DC] rounded-2xl p-6 sm:p-7 space-y-5">
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-[#1B4FD8]" />
          <h2 className="text-lg sm:text-xl font-bold text-[#141413]">
            Metodología y glosario ciudadano
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
          <div className="bg-[#FAF9F6] border border-[#E6E3DC] rounded-xl p-4 space-y-1.5">
            <h3 className="font-bold text-[#141413]">¿Por qué aparece &ldquo;Sin dato&rdquo; o <code>s/i</code>?</h3>
            <p className="text-[#57554F] leading-relaxed">
              Normalizamos los valores sentinela del SIES (<code>s/i</code>, <code>n/a</code>, <code>-</code>, <code>sin información</code>) a <code>null</code>. Cuando falta un ingreso o empleabilidad suele deberse a confidencialidad estadística (pocos titulados en la cohorte), programas nuevos o falta de seguimiento en el periodo reportado. Nunca inventamos ni imputamos cifras faltantes.
            </p>
          </div>

          <div className="bg-[#FAF9F6] border border-[#E6E3DC] rounded-xl p-4 space-y-1.5">
            <h3 className="font-bold text-[#141413]">Sobreduración y costo total estimado</h3>
            <p className="text-[#57554F] leading-relaxed">
              La <strong>duración formal</strong> es lo que indica la malla; la <strong>duración real</strong> es el promedio efectivo que tardan los titulados según SIES. La diferencia (<code>sobreduración</code>) se usa en el comparador para estimar el costo total real multiplicando el arancel anual por los años efectivos más costos de titulación.
            </p>
          </div>

          <div className="bg-[#FAF9F6] border border-[#E6E3DC] rounded-xl p-4 space-y-1.5">
            <h3 className="font-bold text-[#141413]">Tramos de ingreso bruto mensual</h3>
            <p className="text-[#57554F] leading-relaxed">
              Los 22 tramos textuales oficiales del SIES (ej. &ldquo;De $1 millón a $1 millón 100 mil&rdquo; o &ldquo;Sobre $3 millones 500 mil&rdquo;) se convierten a rangos numéricos <code>min_clp</code>, <code>max_clp</code> y <code>midpoint_clp</code> en pesos chilenos brutos mensuales, verificando que los 22 tramos parseen sin errores.
            </p>
          </div>

          <div className="bg-[#FAF9F6] border border-[#E6E3DC] rounded-xl p-4 space-y-1.5">
            <h3 className="font-bold text-[#141413]">Filtrado automático de mallas rotas</h3>
            <p className="text-[#57554F] leading-relaxed">
              Antes de publicar una URL de malla curricular verificamos su respuesta HTTP, redirecciones a noticias antiguas, páginas genéricas de admisión y soft-404. Los enlaces rechazados se ocultan para evitar enviar a estudiantes a páginas caídas o engañosas.
            </p>
          </div>
        </div>
      </section>

      {/* Cómo citar, licencia y reporte */}
      <section className="bg-[#F3F1EC] border border-[#E6E3DC] rounded-2xl p-6 sm:p-7 space-y-4">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <h2 className="text-lg font-bold text-[#141413]">
              Cómo citar y licencia
            </h2>
            <p className="text-xs sm:text-sm text-[#57554F] leading-relaxed">
              El código fuente de EligeClaro se distribuye bajo licencia{" "}
              <a
                href="https://github.com/blckluxo/eligeclaro/blob/main/LICENSE"
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-[#141413]"
              >
                MIT
              </a>
              . Los datos originales pertenecen al{" "}
              <strong>Servicio de Información de Educación Superior (SIES)</strong>,
              Subsecretaría de Educación Superior — Ministerio de Educación de Chile.
              Este proyecto no está afiliado oficialmente al MINEDUC.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href="https://github.com/blckluxo/eligeclaro/blob/main/docs/data-dictionary.md"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#E6E3DC] hover:border-[#1B4FD8] text-xs font-semibold text-[#141413] transition-colors"
            >
              <span>Diccionario de datos</span>
              <ExternalLink className="w-3 h-3 text-[#7C7970]" />
            </a>
            <a
              href={reportIssueUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#E6E3DC] hover:border-[#1B4FD8] text-xs font-semibold text-[#141413] transition-colors"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>Reportar error</span>
            </a>
          </div>
        </div>

        <pre className="bg-white border border-[#E6E3DC] rounded-xl p-4 text-xs font-mono text-[#141413] overflow-x-auto whitespace-pre-wrap">
{`EligeClaro (v${meta.schema_version}). Datasets Gold procesados desde SIES — Subsecretaría de Educación Superior, Ministerio de Educación de Chile (mifuturo.cl/sies/). Compilado el ${generatedDate}. Disponible en https://github.com/blckluxo/eligeclaro`}
        </pre>

        <div className="text-xs text-[#57554F]">
          ¿Buscas los 370 informes PDF y tableros oficiales Power BI?{" "}
          <Link href="/informes" className="font-semibold text-[#1B4FD8] hover:underline">
            Ir a la Biblioteca de Informes SIES →
          </Link>
        </div>
      </section>
    </div>
  );
}
