import Link from "next/link";
import { getMetadata } from "@/lib/sies-store";

export function SiteFooter() {
  const { metadata } = getMetadata();
  const dateStr = new Date(metadata.generated_at).toLocaleDateString("es-CL", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <footer className="no-print print:hidden border-t border-[#E6E3DC] bg-[#F3F1EC]/60 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm text-[#141413]">EligeClaro</span>
            <span className="text-xs font-mono text-[#7C7970]">
              · Datos procesados {dateStr}
            </span>
          </div>
          <p className="text-xs text-[#57554F] leading-relaxed">
            Datos oficiales del{" "}
            <a
              href="https://www.mifuturo.cl/sies/"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-[#141413]"
            >
              Servicio de Información de Educación Superior (SIES)
            </a>
            , Subsecretaría de Educación Superior — Ministerio de Educación de Chile.
            Proyecto open source ciudadano sin afiliación oficial al MINEDUC.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#57554F]">
          <Link href="/carreras" className="hover:text-[#141413]">
            Explorador
          </Link>
          <Link href="/instituciones" className="hover:text-[#141413]">
            Instituciones
          </Link>
          <Link href="/comparar" className="hover:text-[#141413]">
            Comparador
          </Link>
          <Link href="/informes" className="hover:text-[#141413]">
            Informes y Calidad de Datos
          </Link>
          <Link href="/datos" className="hover:text-[#141413]">
            Datos y Metodología
          </Link>
          <a
            href="https://github.com/blckluxo/eligeclaro"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[#141413]"
          >
            GitHub
          </a>
          <a
            href="https://github.com/blckluxo/eligeclaro/issues/new/choose"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[#141413]"
          >
            Reportar un error
          </a>
        </div>
      </div>
    </footer>
  );
}
