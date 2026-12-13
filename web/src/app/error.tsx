"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("EligeClaro error boundary:", error);
  }, [error]);

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-24 text-center space-y-6">
      <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#FEF2F2] text-[#B91C1C]">
        <AlertTriangle className="w-6 h-6" />
      </div>
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-[#141413]">
          Ocurrió un problema al cargar esta vista
        </h1>
        <p className="text-sm text-[#57554F] max-w-md mx-auto">
          Puedes intentar recargar la página o volver al explorador principal de carreras e instituciones.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1B4FD8] hover:bg-[#153EB0] text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Reintentar
        </button>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E6E3DC] bg-white hover:bg-[#F3F1EC] text-[#141413] text-sm font-medium transition-colors"
        >
          Volver al inicio
        </Link>
      </div>
    </div>
  );
}
