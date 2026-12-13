"use client";

import React, { useMemo, useState } from "react";
import { ExternalLink, FileSpreadsheet, FileText, Search } from "lucide-react";
import type { InformesCatalogo } from "@/types/sies";
import { normalizeSearch } from "@/lib/format";

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.round(bytes / 1024)} KB`;
}

export function InformesExplorer({ catalogo }: { catalogo: InformesCatalogo }) {
  const [query, setQuery] = useState("");
  const [categoria, setCategoria] = useState("");
  const [ext, setExt] = useState("");

  const categorias = useMemo(
    () => Array.from(new Set(catalogo.archivos.map((a) => a.categoria))).sort(),
    [catalogo.archivos]
  );

  const extensions = useMemo(
    () => Array.from(new Set(catalogo.archivos.map((a) => a.extension))).sort(),
    [catalogo.archivos]
  );

  const filtered = useMemo(() => {
    const qNorm = normalizeSearch(query);
    return catalogo.archivos.filter((a) => {
      if (categoria && a.categoria !== categoria) return false;
      if (ext && a.extension !== ext) return false;
      if (
        qNorm &&
        !normalizeSearch(
          `${a.titulo_archivo} ${a.nombre_archivo} ${a.subcategoria ?? ""}`
        ).includes(qNorm)
      ) {
        return false;
      }
      return true;
    });
  }, [catalogo.archivos, query, categoria, ext]);

  return (
    <div className="space-y-8">
      {/* Power BI Oficiales */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[#141413]">
          Tableros interactivos oficiales (Power BI SIES)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {catalogo.power_bi.map((pbi) => (
            <div
              key={pbi.id}
              className="bg-white border border-[#E6E3DC] rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-[#EEF3FF] text-[#1B4FD8]">
                  Power BI
                </span>
                <h3 className="text-sm font-bold text-[#141413] mt-2.5">
                  {pbi.titulo}
                </h3>
              </div>
              <div className="flex items-center gap-3 text-xs font-semibold">
                <a
                  href={pbi.embed_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#1B4FD8] hover:underline"
                >
                  <span>Abrir tablero</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href={pbi.pagina_origen}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#57554F] hover:text-[#141413]"
                >
                  Página SIES
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Catálogo de archivos */}
      <section className="bg-white border border-[#E6E3DC] rounded-2xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#141413]">
              Biblioteca de Informes PDF y Bases de Datos ({catalogo.total_archivos})
            </h2>
            <p className="text-xs text-[#57554F]">
              Índice completo de documentos oficiales procesados en data/raw/.
            </p>
          </div>
          <span className="text-xs font-mono text-[#7C7970] tabular-nums">
            Mostrando {filtered.length} archivos
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="flex-1 flex items-center gap-2 border border-[#E6E3DC] rounded-lg px-3 h-10 bg-[#FAF9F6]">
            <Search className="w-4 h-4 text-[#7C7970]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar informe por tema, año (ej. 2025) o palabra clave..."
              className="flex-1 text-sm bg-transparent outline-none"
            />
          </div>

          <select
            value={categoria}
            onChange={(e) => setCategoria(e.target.value)}
            className="h-10 px-3 rounded-lg border border-[#E6E3DC] bg-white text-sm"
          >
            <option value="">Todas las categorías</option>
            {categorias.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={ext}
            onChange={(e) => setExt(e.target.value)}
            className="h-10 px-3 rounded-lg border border-[#E6E3DC] bg-white text-sm uppercase font-mono"
          >
            <option value="">Todos los formatos</option>
            {extensions.map((ex) => (
              <option key={ex} value={ex}>
                .{ex}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#E6E3DC] text-[11px] font-mono uppercase tracking-wider text-[#7C7970]">
                <th className="py-2.5 pr-3">Documento / Base</th>
                <th className="py-2.5 px-3">Categoría</th>
                <th className="py-2.5 px-3">Año</th>
                <th className="py-2.5 px-3">Formato</th>
                <th className="py-2.5 pl-3 text-right">Tamaño</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F1EC]">
              {filtered.slice(0, 100).map((item) => (
                <tr key={item.id} className="hover:bg-[#FAF9F6]">
                  <td className="py-3 pr-3">
                    <div className="flex items-start gap-2">
                      {item.extension === "pdf" ? (
                        <FileText className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" />
                      ) : (
                        <FileSpreadsheet className="w-4 h-4 text-[#0E7C5B] shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="font-medium text-[#141413]">
                          {item.titulo_archivo}
                        </div>
                        <div className="text-[11px] font-mono text-[#7C7970]">
                          {item.ruta_relativa}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-xs text-[#57554F]">
                    {item.subcategoria ?? item.categoria}
                  </td>
                  <td className="py-3 px-3 font-mono tabular-nums text-xs">
                    {item.ano_detectado ?? "—"}
                  </td>
                  <td className="py-3 px-3">
                    <span className="font-mono text-[11px] uppercase px-2 py-0.5 rounded bg-[#F3F1EC] text-[#141413]">
                      {item.extension}
                    </span>
                  </td>
                  <td className="py-3 pl-3 text-right font-mono tabular-nums text-xs text-[#57554F]">
                    {formatBytes(item.tamano_bytes)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filtered.length > 100 ? (
          <p className="text-xs text-[#7C7970]">
            Mostrando los primeros 100 de {filtered.length} archivos coincidentes.
          </p>
        ) : null}
      </section>
    </div>
  );
}
