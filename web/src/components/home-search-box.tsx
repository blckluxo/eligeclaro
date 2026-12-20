"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Building2, GraduationCap, MapPin, Search } from "lucide-react";
import type { SearchResponse } from "@/types/view-models";

const QUICK_SUGGESTIONS = [
  "Enfermería",
  "Ingeniería en Informática",
  "Medicina",
  "Técnico en Enfermería",
  "Derecho",
];

export function HomeSearchBox() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResponse | null>(null);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}&limit=4`,
          { signal: ctrl.signal }
        );
        if (res.ok) {
          setResults((await res.json()) as SearchResponse);
        }
      } catch {
        // ignore abort
      }
    }, 150);

    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) {
      router.push("/carreras");
      return;
    }
    router.push(`/carreras?q=${encodeURIComponent(query.trim())}`);
  };

  const activeResults = query.trim().length >= 2 ? results : null;

  const hasDropdown =
    focused &&
    activeResults &&
    (activeResults.carreras_genericas.length > 0 ||
      activeResults.instituciones.length > 0 ||
      activeResults.programas.length > 0);

  return (
    <div className="relative max-w-3xl">
      <form
        onSubmit={onSubmit}
        className="flex flex-col sm:flex-row gap-2 p-2 bg-white border border-[#E6E3DC] rounded-xl shadow-sm focus-within:border-[#1B4FD8] transition-colors"
      >
        <div className="flex items-center gap-3 flex-1 px-2">
          <Search className="w-5 h-5 text-[#7C7970] shrink-0" />
          <input
            type="text"
            value={query}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 180)}
            onChange={(e) => {
              const val = e.target.value;
              setQuery(val);
              if (val.trim().length < 2) setResults(null);
            }}
            placeholder="Busca una carrera, universidad, IP, CFT o región..."
            aria-label="Buscar carrera o institución"
            className="w-full py-2 text-base text-[#141413] placeholder:text-[#7C7970] bg-transparent outline-none"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 bg-[#1B4FD8] hover:bg-[#153EB0] text-white font-semibold text-sm px-5 py-2.5 rounded-lg transition-colors shrink-0"
        >
          <span>Buscar programas</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      {hasDropdown && activeResults ? (
        <div className="absolute left-0 right-0 top-full mt-2 z-30 bg-white border border-[#E6E3DC] rounded-xl shadow-xl p-3 space-y-3 max-h-96 overflow-y-auto">
          {activeResults.carreras_genericas.length > 0 ? (
            <div>
              <div className="px-2 pb-1 text-[11px] font-mono uppercase tracking-wider text-[#7C7970] flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Carreras (Ingresos y Empleabilidad Nacional)</span>
              </div>
              {activeResults.carreras_genericas.map((c) => (
                <Link
                  key={c.id}
                  href={`/carrera/${c.id}`}
                  className="flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-[#F3F1EC] text-sm"
                >
                  <span className="font-medium text-[#141413] truncate">{c.title}</span>
                  <span className="text-xs text-[#57554F] shrink-0 ml-2">{c.subtitle}</span>
                </Link>
              ))}
            </div>
          ) : null}

          {activeResults.instituciones.length > 0 ? (
            <div>
              <div className="px-2 pb-1 text-[11px] font-mono uppercase tracking-wider text-[#7C7970] flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5" />
                <span>Instituciones</span>
              </div>
              {activeResults.instituciones.map((i) => (
                <Link
                  key={i.id}
                  href={`/institucion/${i.id}`}
                  className="flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-[#F3F1EC] text-sm"
                >
                  <span className="font-medium text-[#141413] truncate">{i.title}</span>
                  <span className="text-xs text-[#57554F] shrink-0 ml-2">{i.subtitle}</span>
                </Link>
              ))}
            </div>
          ) : null}

          {activeResults.programas.length > 0 ? (
            <div>
              <div className="px-2 pb-1 text-[11px] font-mono uppercase tracking-wider text-[#7C7970] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                <span>Programas por sede</span>
              </div>
              {activeResults.programas.map((p) => (
                <Link
                  key={p.id}
                  href={`/programa/${p.id}`}
                  className="flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-[#F3F1EC] text-sm"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-[#141413] truncate">{p.title}</div>
                    <div className="text-xs text-[#57554F] truncate">{p.subtitle}</div>
                  </div>
                  <span className="text-xs font-mono text-[#7C7970] shrink-0 ml-2">
                    {p.region}
                  </span>
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        <span className="text-[#7C7970]">Búsquedas frecuentes:</span>
        {QUICK_SUGGESTIONS.map((term) => (
          <Link
            key={term}
            href={`/carreras?q=${encodeURIComponent(term)}`}
            className="px-2.5 py-1 rounded-md bg-[#F3F1EC] hover:bg-[#E6E3DC] text-[#57554F] hover:text-[#141413] transition-colors font-medium"
          >
            {term}
          </Link>
        ))}
      </div>
    </div>
  );
}
