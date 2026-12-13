import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Building2,
  Compass,
  Scale,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { getHomeOverview } from "@/lib/sies-store";
import {
  formatCLPCompact,
  formatNumber,
  formatPercent,
  formatSemesters,
} from "@/lib/format";
import { HomeSearchBox } from "@/components/home-search-box";
import { IesTypeBadge } from "@/components/ui/badges";

export default function HomePage() {
  const {
    counts,
    areas,
    topUniversitarias,
    topTecnicas,
    sampleCompareCodes,
  } = getHomeOverview();

  const sampleCompareHref =
    sampleCompareCodes.length >= 2
      ? `/comparar?p=${sampleCompareCodes.join(",")}`
      : "/comparar";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-16">
      {/* Hero */}
      <section className="space-y-8">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EEF3FF] border border-[#D5E1FC] text-xs font-mono text-[#1B4FD8]">
            <span>Datos Oficiales SIES · MINEDUC 2026–2027</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#141413] leading-[1.12]">
            Decide qué estudiar con datos reales, sin vueltas.
          </h1>
          <p className="text-base sm:text-lg text-[#57554F] leading-relaxed max-w-2xl">
            Reunimos aranceles 2026, acreditación institucional, empleabilidad al
            primer año, sueldos por percentiles y duración real en un solo lugar,
            pensado para estudiantes de 4to medio y sus familias.
          </p>
        </div>

        <HomeSearchBox />

        {/* Quick student pathways */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          <Link
            href="/carreras"
            className="group bg-white border border-[#E6E3DC] hover:border-[#1B4FD8] rounded-xl p-4 transition-colors flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between">
              <Compass className="w-5 h-5 text-[#1B4FD8]" />
              <ArrowRight className="w-4 h-4 text-[#7C7970] group-hover:text-[#1B4FD8] transition-colors" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#141413]">
                Explorar por región y arancel
              </h2>
              <p className="text-xs text-[#57554F] mt-1">
                Filtra 9.898 programas según tu presupuesto, sede y jornada.
              </p>
            </div>
          </Link>

          <Link
            href="/carreras?tipo_ies=CFT"
            className="group bg-white border border-[#E6E3DC] hover:border-[#B45309] rounded-xl p-4 transition-colors flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between">
              <TrendingUp className="w-5 h-5 text-[#B45309]" />
              <ArrowRight className="w-4 h-4 text-[#7C7970] group-hover:text-[#B45309] transition-colors" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#141413]">
                Carreras técnicas (CFT e IP)
              </h2>
              <p className="text-xs text-[#57554F] mt-1">
                Opciones más cortas, menor arancel y rápida salida laboral.
              </p>
            </div>
          </Link>

          <Link
            href="/instituciones?solo_acreditadas=1"
            className="group bg-white border border-[#E6E3DC] hover:border-[#0E7C5B] rounded-xl p-4 transition-colors flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between">
              <ShieldCheck className="w-5 h-5 text-[#0E7C5B]" />
              <ArrowRight className="w-4 h-4 text-[#7C7970] group-hover:text-[#0E7C5B] transition-colors" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#141413]">
                Instituciones acreditadas
              </h2>
              <p className="text-xs text-[#57554F] mt-1">
                Revisa años de acreditación, docentes, infraestructura y gratuidad.
              </p>
            </div>
          </Link>

          <Link
            href={sampleCompareHref}
            className="group bg-white border border-[#E6E3DC] hover:border-[#1B4FD8] rounded-xl p-4 transition-colors flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between">
              <Scale className="w-5 h-5 text-[#1B4FD8]" />
              <ArrowRight className="w-4 h-4 text-[#7C7970] group-hover:text-[#1B4FD8] transition-colors" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#141413]">
                Comparar opciones lado a lado
              </h2>
              <p className="text-xs text-[#57554F] mt-1">
                Contrasta hasta 4 carreras y comparte el enlace con tu familia.
              </p>
            </div>
          </Link>
        </div>
      </section>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 border-y border-[#E6E3DC] py-6">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-[#7C7970]">
            Programas 2026
          </div>
          <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#141413] mt-1">
            {formatNumber(counts.programas)}
          </div>
          <div className="text-xs text-[#57554F] mt-0.5">
            Con arancel, sede y vacantes
          </div>
        </div>
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-[#7C7970]">
            Instituciones
          </div>
          <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#141413] mt-1">
            {formatNumber(counts.instituciones)}
          </div>
          <div className="text-xs text-[#57554F] mt-0.5">
            Universidades, IP y CFT vigentes
          </div>
        </div>
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-[#7C7970]">
            Carreras analizadas
          </div>
          <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#141413] mt-1">
            {formatNumber(counts.carreras_genericas)}
          </div>
          <div className="text-xs text-[#57554F] mt-0.5">
            Con ingresos por percentiles P10–P90
          </div>
        </div>
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-[#7C7970]">
            Biblioteca SIES
          </div>
          <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#141413] mt-1">
            {formatNumber(counts.informes)}
          </div>
          <div className="text-xs text-[#57554F] mt-0.5">
            Informes PDF y bases oficiales
          </div>
        </div>
      </section>

      {/* Areas del Conocimiento */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#141413]">
              Explorar por Área del Conocimiento
            </h2>
            <p className="text-sm text-[#57554F] mt-1">
              Panorama de oferta actual, empleabilidad promedio e ingreso mediano al 4° año.
            </p>
          </div>
          <Link
            href="/carreras"
            className="text-sm font-semibold text-[#1B4FD8] hover:underline inline-flex items-center gap-1"
          >
            <span>Ver todos los programas</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {areas.map((a) => (
            <Link
              key={a.area}
              href={`/carreras?area=${encodeURIComponent(a.area)}`}
              className="bg-white border border-[#E6E3DC] hover:border-[#1B4FD8] rounded-xl p-4 transition-colors flex flex-col justify-between gap-3"
            >
              <div>
                <h3 className="text-sm font-semibold text-[#141413] leading-snug">
                  {a.area}
                </h3>
                <div className="text-xs font-mono text-[#7C7970] mt-1 tabular-nums">
                  {formatNumber(a.programas_count)} programas
                </div>
              </div>
              <div className="pt-2.5 border-t border-[#F3F1EC] flex items-center justify-between text-xs">
                <span className="text-[#57554F]">Ing. 4° año</span>
                <span className="font-mono font-semibold text-[#141413] tabular-nums">
                  {formatCLPCompact(a.ingreso_4to_mediana)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Panoramas destacados */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E6E3DC] rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[#141413]">
                Alta empleabilidad universitaria
              </h2>
              <p className="text-xs text-[#57554F] mt-0.5">
                Carreras profesionales con 80+ titulados y mayor empleo al 1er año.
              </p>
            </div>
            <IesTypeBadge tipo="U" />
          </div>

          <div className="divide-y divide-[#F3F1EC]">
            {topUniversitarias.map((c) => (
              <Link
                key={c.id}
                href={`/carrera/${c.id}`}
                className="py-3 flex items-center justify-between gap-3 hover:bg-[#FAF9F6] -mx-2 px-2 rounded-lg transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#141413] truncate">
                    {c.nombre}
                  </div>
                  <div className="text-xs text-[#57554F]">
                    {c.area} · Real {formatSemesters(c.duracion_real)}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-sm font-mono font-bold text-[#0E7C5B] tabular-nums">
                    {formatPercent(c.empleabilidad_1er_ano)}
                  </div>
                  <div className="text-[11px] font-mono text-[#7C7970] tabular-nums">
                    4° año: {formatCLPCompact(c.ingreso_4to_ano)}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E6E3DC] rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[#141413]">
                Alta empleabilidad técnica (IP y CFT)
              </h2>
              <p className="text-xs text-[#57554F] mt-0.5">
                Rutas prácticas con inserción rápida al mercado laboral.
              </p>
            </div>
            <IesTypeBadge tipo="CFT" />
          </div>

          <div className="divide-y divide-[#F3F1EC]">
            {topTecnicas.map((c) => (
              <Link
                key={c.id}
                href={`/carrera/${c.id}`}
                className="py-3 flex items-center justify-between gap-3 hover:bg-[#FAF9F6] -mx-2 px-2 rounded-lg transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#141413] truncate">
                      {c.nombre}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#F3F1EC] text-[#57554F]">
                      {c.tipo_ies}
                    </span>
                  </div>
                  <div className="text-xs text-[#57554F]">
                    {c.area} · Real {formatSemesters(c.duracion_real)}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-sm font-mono font-bold text-[#0E7C5B] tabular-nums">
                    {formatPercent(c.empleabilidad_1er_ano)}
                  </div>
                  <div className="text-[11px] font-mono text-[#7C7970] tabular-nums">
                    4° año: {formatCLPCompact(c.ingreso_4to_ano)}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Guia breve para 4to medio */}
      <section className="bg-[#F3F1EC] border border-[#E6E3DC] rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#57554F]">
          <BookOpen className="w-4 h-4 text-[#1B4FD8]" />
          <span>Guía rápida para leer estos datos en 4to medio</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-1.5">
            <h3 className="text-sm font-bold text-[#141413]">
              1. Duración formal vs. duración real
            </h3>
            <p className="text-xs text-[#57554F] leading-relaxed">
              Una carrera dice durar 10 semestres (5 años), pero en promedio los
              estudiantes tardan 12 o 13 semestres en titularse. Eso significa
              pagar 1 o 1,5 años adicionales de arancel.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-sm font-bold text-[#141413]">
              2. Acreditación institucional
            </h3>
            <p className="text-xs text-[#57554F] leading-relaxed">
              Las instituciones no acreditadas no pueden acceder a gratuidad ni
              becas estatales (CAE / Fondo Solidario). Revisa siempre el estado
              vigente y los años de acreditación antes de postular.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-sm font-bold text-[#141413]">
              3. Mediana vs. Promedio de sueldos
            </h3>
            <p className="text-xs text-[#57554F] leading-relaxed">
              Un promedio puede inflarse si unos pocos ganan muchísimo. Mira el{" "}
              <strong>Percentil 50 (Mediana)</strong> y el rango{" "}
              <strong>P25–P75</strong> en cada ficha para conocer lo que gana
              la mayoría real de los titulados.
            </p>
          </div>
        </div>

        <div className="pt-2 flex flex-wrap gap-3">
          <Link
            href="/instituciones"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141413] bg-white border border-[#E6E3DC] hover:border-[#1B4FD8] px-3.5 py-2 rounded-lg transition-colors"
          >
            <Building2 className="w-3.5 h-3.5 text-[#1B4FD8]" />
            <span>Ver directorio de instituciones</span>
          </Link>
          <Link
            href="/informes"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#57554F] hover:text-[#141413] px-2 py-2"
          >
            <span>Explorar 370 informes oficiales SIES</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
