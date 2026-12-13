"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  GraduationCap,
  MapPin,
  Menu,
  Scale,
  Search,
  X,
} from "lucide-react";
import type { SearchResponse } from "@/types/view-models";
import { useCompare } from "@/components/compare-context";

const NAV_LINKS = [
  { href: "/carreras", label: "Explorar carreras" },
  { href: "/instituciones", label: "Instituciones" },
  { href: "/comparar", label: "Comparar" },
  { href: "/informes", label: "Informes SIES" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { items: compareItems } = useCompare();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  return (
    <>
      <header className="no-print print:hidden sticky top-0 z-30 h-16 bg-[#FAF9F6]/92 backdrop-blur-sm border-b border-[#E6E3DC]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="flex items-center gap-2.5 text-[#141413] hover:opacity-90 transition-opacity"
            >
              <span
                aria-hidden="true"
                className="w-7 h-7 rounded-md bg-[#1B4FD8] text-white font-mono text-xs font-semibold flex items-center justify-center tracking-tight"
              >
                EC
              </span>
              <span className="font-bold text-[17px] tracking-tight">
                EligeClaro
              </span>
              <span className="font-mono text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#F3F1EC] text-[#57554F] border border-[#E6E3DC]">
                SIES
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-1" aria-label="Navegación principal">
              {NAV_LINKS.map((link) => {
                const active =
                  pathname === link.href || pathname.startsWith(`${link.href}/`);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors inline-flex items-center gap-1.5 ${
                      active
                        ? "bg-[#EEF3FF] text-[#1B4FD8]"
                        : "text-[#57554F] hover:text-[#141413] hover:bg-[#F3F1EC]"
                    }`}
                  >
                    {link.href === "/comparar" ? (
                      <Scale className="w-3.5 h-3.5" />
                    ) : null}
                    <span>{link.label}</span>
                    {link.href === "/comparar" && compareItems.length > 0 ? (
                      <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-[#1B4FD8] text-white font-mono text-[11px] tabular-nums">
                        {compareItems.length}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2.5 h-9 px-3 rounded-lg bg-white border border-[#E6E3DC] hover:border-[#C9C4B8] text-sm text-[#57554F] transition-colors"
              aria-label="Abrir búsqueda rápida"
            >
              <Search className="w-4 h-4 text-[#7C7970]" />
              <span className="hidden sm:inline text-[#7C7970]">
                Buscar carrera o institución...
              </span>
              <kbd className="hidden lg:inline-flex items-center px-1.5 py-0.5 text-[11px] font-mono text-[#7C7970] bg-[#F3F1EC] border border-[#E6E3DC] rounded">
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E6E3DC] bg-white text-[#141413]"
              aria-label="Menú"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {mobileOpen ? (
          <div className="md:hidden bg-[#FAF9F6] border-b border-[#E6E3DC] px-4 py-3 space-y-1">
            {NAV_LINKS.map((link) => {
              const active =
                pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`block px-3 py-2 rounded-lg text-sm font-medium ${
                    active
                      ? "bg-[#EEF3FF] text-[#1B4FD8]"
                      : "text-[#57554F] hover:bg-[#F3F1EC]"
                  }`}
                >
                  {link.label}
                  {link.href === "/comparar" && compareItems.length > 0
                    ? ` (${compareItems.length})`
                    : ""}
                </Link>
              );
            })}
          </div>
        ) : null}
      </header>

      {searchOpen ? (
        <CommandSearchModal onClose={() => setSearchOpen(false)} />
      ) : null}
    </>
  );
}

function CommandSearchModal({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [data, setData] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setData(null);
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}&limit=5`,
          { signal: ctrl.signal }
        );
        if (res.ok) {
          const json = (await res.json()) as SearchResponse;
          setData(json);
        }
      } catch {
        // ignore abort
      } finally {
        setLoading(false);
      }
    }, 150);

    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    onClose();
    router.push(`/carreras?q=${encodeURIComponent(query.trim())}`);
  };

  const hasResults =
    data &&
    (data.carreras_genericas.length > 0 ||
      data.instituciones.length > 0 ||
      data.programas.length > 0);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#141413]/45 backdrop-blur-[2px] flex items-start justify-center pt-16 sm:pt-24 px-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Búsqueda rápida"
    >
      <div
        className="w-full max-w-2xl bg-white rounded-xl border border-[#E6E3DC] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-3 px-4 h-14 border-b border-[#E6E3DC]"
        >
          <Search className="w-4 h-4 text-[#7C7970] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ej: Enfermería, Ingeniería Informática, U de Chile, Valparaíso..."
            className="flex-1 text-sm text-[#141413] placeholder:text-[#7C7970] bg-transparent outline-none"
          />
          {loading ? (
            <span className="text-xs font-mono text-[#7C7970]">Buscando...</span>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-mono text-[#7C7970] hover:text-[#141413] px-1.5 py-0.5 border border-[#E6E3DC] rounded"
          >
            Esc
          </button>
        </form>

        <div className="max-h-[65vh] overflow-y-auto p-3 space-y-4">
          {query.trim().length < 2 ? (
            <div className="py-8 text-center text-sm text-[#57554F]">
              Escribe al menos 2 letras para buscar entre 9.898 programas, 253 carreras y 116 instituciones.
            </div>
          ) : !loading && data && !hasResults ? (
            <div className="py-8 text-center text-sm text-[#57554F]">
              No encontramos resultados para &ldquo;{query}&rdquo;.
            </div>
          ) : null}

          {data && data.carreras_genericas.length > 0 ? (
            <div>
              <div className="px-2 pb-1.5 text-[11px] font-mono uppercase tracking-wider text-[#7C7970] flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Carreras (Estadística nacional de sueldos)</span>
              </div>
              <div className="space-y-1">
                {data.carreras_genericas.map((item) => (
                  <Link
                    key={item.id}
                    href={`/carrera/${item.id}`}
                    onClick={onClose}
                    className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg hover:bg-[#F3F1EC] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#141413] truncate">
                        {item.title}
                      </p>
                      <p className="text-xs text-[#57554F] truncate">{item.subtitle}</p>
                    </div>
                    <span className="text-xs font-mono text-[#1B4FD8] shrink-0">
                      Ver ficha
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}

          {data && data.instituciones.length > 0 ? (
            <div>
              <div className="px-2 pb-1.5 text-[11px] font-mono uppercase tracking-wider text-[#7C7970] flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5" />
                <span>Instituciones</span>
              </div>
              <div className="space-y-1">
                {data.instituciones.map((item) => (
                  <Link
                    key={item.id}
                    href={`/institucion/${item.id}`}
                    onClick={onClose}
                    className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg hover:bg-[#F3F1EC] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#141413] truncate">
                        {item.title}
                      </p>
                      <p className="text-xs text-[#57554F] truncate">{item.subtitle}</p>
                    </div>
                    <span className="text-xs font-mono text-[#57554F] shrink-0">
                      Institución
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}

          {data && data.programas.length > 0 ? (
            <div>
              <div className="px-2 pb-1.5 text-[11px] font-mono uppercase tracking-wider text-[#7C7970] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                <span>Programas por sede y jornada</span>
              </div>
              <div className="space-y-1">
                {data.programas.map((item) => (
                  <Link
                    key={item.id}
                    href={`/programa/${item.id}`}
                    onClick={onClose}
                    className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg hover:bg-[#F3F1EC] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#141413] truncate">
                        {item.title}
                      </p>
                      <p className="text-xs text-[#57554F] truncate">{item.subtitle}</p>
                    </div>
                    <span className="text-xs font-mono text-[#7C7970] shrink-0">
                      {item.region ?? ""}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {query.trim().length >= 2 ? (
          <div className="px-4 py-2.5 bg-[#FAF9F6] border-t border-[#E6E3DC] flex items-center justify-between text-xs text-[#57554F]">
            <span>Presiona Enter para ver todos los filtros en el explorador</span>
            <Link
              href={`/carreras?q=${encodeURIComponent(query.trim())}`}
              onClick={onClose}
              className="font-semibold text-[#1B4FD8] hover:underline"
            >
              Ver todos los resultados
            </Link>
          </div>
        ) : null}
      </div>
    </div>
  );
}
