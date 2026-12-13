import Link from "next/link";
import { Compass, Search } from "lucide-react";

export default function NotFound() {
  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-24 text-center space-y-6">
      <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#EEF3FF] text-[#1B4FD8] font-mono font-bold text-lg">
        404
      </div>
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#141413]">
          Página o registro no encontrado
        </h1>
        <p className="text-sm sm:text-base text-[#57554F] max-w-md mx-auto">
          El programa, carrera o institución que buscas no existe o cambió de código en el catálogo oficial del SIES.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1B4FD8] hover:bg-[#153EB0] text-white text-sm font-semibold transition-colors"
        >
          <Search className="w-4 h-4" />
          Ir al inicio
        </Link>
        <Link
          href="/carreras"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E6E3DC] bg-white hover:bg-[#F3F1EC] text-[#141413] text-sm font-medium transition-colors"
        >
          <Compass className="w-4 h-4" />
          Explorar carreras
        </Link>
      </div>
    </div>
  );
}
