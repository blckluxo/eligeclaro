import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { getInformesCatalog, getMetadata } from "@/lib/sies-store";
import { InformesExplorer } from "@/components/informes-explorer";

export const metadata: Metadata = {
  title: "Informes SIES y Calidad de Datos",
  description:
    "Catálogo de informes PDF, bases de datos oficiales SIES, tableros Power BI y reporte de calidad de datos.",
};

export default function InformesPage() {
  const catalogo = getInformesCatalog();
  const { metadata: meta, quality } = getMetadata();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#141413]">
            Informes SIES y Transparencia de Datos
          </h1>
          <p className="text-sm text-[#57554F] mt-1">
            Acceso ordenado a los 370 archivos oficiales de mifuturo.cl/sies/, tableros Power BI y auditoría de nuestro pipeline ETL.
          </p>
        </div>

        <div className="flex flex-col sm:items-end gap-1.5">
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#EAF7F2] border border-[#C2E9D9] text-xs font-medium text-[#0E7C5B]">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              Calidad ETL: {quality.passed ? "Aprobada" : "Con observaciones"} ·{" "}
              {meta.total_gold_mb} MB Gold
            </span>
          </div>
          <Link
            href="/datos"
            className="text-xs font-semibold text-[#1B4FD8] hover:underline"
          >
            Ver metodología, auditoría completa y descargas Gold →
          </Link>
        </div>
      </div>

      {/* Pipeline Transparency Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-[#F3F1EC] border border-[#E6E3DC] rounded-xl p-4 text-xs">
        <div>
          <div className="text-[#7C7970]">Cruce Programas → IES</div>
          <div className="font-mono font-bold text-[#141413] tabular-nums mt-0.5">
            {(quality.foreign_key_coverage.programas_to_instituciones * 100).toFixed(1)}%
          </div>
        </div>
        <div>
          <div className="text-[#7C7970]">Cruce Empleabilidad → Carreras</div>
          <div className="font-mono font-bold text-[#141413] tabular-nums mt-0.5">
            {(quality.foreign_key_coverage.empleabilidad_to_carreras_genericas * 100).toFixed(1)}%
          </div>
        </div>
        <div>
          <div className="text-[#7C7970]">Mallas verificadas</div>
          <div className="font-mono font-bold text-[#0E7C5B] tabular-nums mt-0.5">
            {quality.mallas_validation
              ? `${(quality.mallas_validation.verified_pdf + quality.mallas_validation.verified_page).toLocaleString("es-CL")} (${(
                  quality.mallas_validation.rejected_news_redirect +
                  quality.mallas_validation.rejected_broken +
                  quality.mallas_validation.rejected_soft_404 +
                  quality.mallas_validation.rejected_generic_landing +
                  quality.mallas_validation.rejected_low_confidence
                ).toLocaleString("es-CL")} filtradas)`
              : "—"}
          </div>
        </div>
        <div>
          <div className="text-[#7C7970]">Errores de rango</div>
          <div className="font-mono font-bold text-[#0E7C5B] tabular-nums mt-0.5">
            {quality.range_errors_count}
          </div>
        </div>
        <div>
          <div className="text-[#7C7970]">Tramos ingreso sin parsear</div>
          <div className="font-mono font-bold text-[#0E7C5B] tabular-nums mt-0.5">
            {quality.unparsed_income_brackets_count}
          </div>
        </div>
      </div>

      <InformesExplorer catalogo={catalogo} />
    </div>
  );
}
