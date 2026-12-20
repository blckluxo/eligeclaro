"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Scale, Trash2, X } from "lucide-react";

export interface CompareSelection {
  codigo_unico: string;
  nombre_carrera: string;
  nombre_institucion: string;
}

interface CompareContextValue {
  items: CompareSelection[];
  has: (codigo: string) => boolean;
  toggle: (item: CompareSelection) => void;
  remove: (codigo: string) => void;
  clear: () => void;
  maxReached: boolean;
}

const STORAGE_KEY = "mifuturo_compare_v1";
const MAX_COMPARE = 4;
const EMPTY_JSON = "[]";

let memoryRaw: string | null = null;
const listeners = new Set<() => void>();

function subscribeCompareStore(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY || e.key === null) {
      memoryRaw = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getCompareSnapshot(): string {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ?? memoryRaw ?? EMPTY_JSON;
  } catch {
    return memoryRaw ?? EMPTY_JSON;
  }
}

function getCompareServerSnapshot(): string {
  return EMPTY_JSON;
}

function parseCompareItems(raw: string): CompareSelection[] {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.slice(0, MAX_COMPARE);
    }
  } catch {
    // ignore parse errors
  }
  return [];
}

function writeCompareItems(next: CompareSelection[]): void {
  const serialized = JSON.stringify(next.slice(0, MAX_COMPARE));
  memoryRaw = serialized;
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // ignore storage errors
  }
  for (const listener of listeners) {
    listener();
  }
}

const CompareContext = createContext<CompareContextValue | null>(null);

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const raw = useSyncExternalStore(
    subscribeCompareStore,
    getCompareSnapshot,
    getCompareServerSnapshot
  );
  const items = useMemo(() => parseCompareItems(raw), [raw]);

  const has = useCallback(
    (codigo: string) => items.some((i) => i.codigo_unico === codigo),
    [items]
  );

  const toggle = useCallback((item: CompareSelection) => {
    const prev = parseCompareItems(getCompareSnapshot());
    const exists = prev.some((i) => i.codigo_unico === item.codigo_unico);
    if (exists) {
      writeCompareItems(prev.filter((i) => i.codigo_unico !== item.codigo_unico));
      return;
    }
    if (prev.length >= MAX_COMPARE) {
      return;
    }
    writeCompareItems([...prev, item]);
  }, []);

  const remove = useCallback((codigo: string) => {
    const prev = parseCompareItems(getCompareSnapshot());
    writeCompareItems(prev.filter((i) => i.codigo_unico !== codigo));
  }, []);

  const clear = useCallback(() => {
    writeCompareItems([]);
  }, []);

  return (
    <CompareContext.Provider
      value={{
        items,
        has,
        toggle,
        remove,
        clear,
        maxReached: items.length >= MAX_COMPARE,
      }}
    >
      {children}
      <CompareDock />
    </CompareContext.Provider>
  );
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) {
    throw new Error("useCompare debe usarse dentro de CompareProvider");
  }
  return ctx;
}

function CompareDock() {
  const pathname = usePathname();
  const { items, remove, clear } = useCompare();

  if (items.length === 0 || pathname.startsWith("/comparar")) {
    return null;
  }

  const href = `/comparar?p=${items.map((i) => encodeURIComponent(i.codigo_unico)).join(",")}`;

  return (
    <div
      className="no-print print:hidden fixed bottom-4 inset-x-0 z-40 px-4 pointer-events-none"
      role="region"
      aria-label="Bandeja de comparación"
    >
      <div className="max-w-4xl mx-auto bg-[#141413] text-[#FAF9F6] rounded-xl shadow-lg border border-[#2D2C29] px-4 py-3 pointer-events-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 overflow-x-auto">
          <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#C7C4BC] shrink-0">
            <Scale className="w-4 h-4 text-[#8AB4F8]" />
            <span>{items.length}/4</span>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto">
            {items.map((item) => (
              <span
                key={item.codigo_unico}
                className="inline-flex items-center gap-1.5 bg-[#242320] border border-[#383631] rounded-md px-2.5 py-1 text-xs max-w-[200px]"
              >
                <span className="truncate font-medium">{item.nombre_carrera}</span>
                <button
                  type="button"
                  onClick={() => remove(item.codigo_unico)}
                  aria-label={`Quitar ${item.nombre_carrera}`}
                  className="text-[#9E9B93] hover:text-white transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
          <button
            type="button"
            onClick={clear}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#C7C4BC] hover:text-white transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Limpiar</span>
          </button>
          <Link
            href={href}
            className="inline-flex items-center gap-1.5 bg-[#1B4FD8] hover:bg-[#153EB0] text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition-colors"
          >
            <span>Comparar ahora</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
