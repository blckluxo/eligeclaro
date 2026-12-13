import React from "react";
import { ExternalLink, FileText, Search } from "lucide-react";
import type { MallaStatus } from "@/types/sies";

interface MallaLinkProps {
  urlMalla: string | null;
  urlMallaPdf: string | null;
  urlMallaStatus: MallaStatus;
  nombreCarrera: string;
  institucionWeb?: string | null;
  variant?: "button" | "inline";
}

function extractDomain(webUrl: string | null | undefined): string | null {
  if (!webUrl) return null;
  try {
    const u = webUrl.startsWith("http") ? webUrl : `https://${webUrl}`;
    const host = new URL(u).hostname.toLowerCase();
    return host.replace(/^www\./, "");
  } catch {
    return null;
  }
}

export function MallaLink({
  urlMalla,
  urlMallaPdf,
  urlMallaStatus,
  nombreCarrera,
  institucionWeb,
  variant = "inline",
}: MallaLinkProps) {
  const domain = extractDomain(institucionWeb);
  const searchQuery = domain
    ? `site:${domain} malla "${nombreCarrera}"`
    : `malla "${nombreCarrera}"`;
  const fallbackHref = `https://www.google.com/search?q=${encodeURIComponent(searchQuery)}`;

  const isRejected =
    urlMallaStatus === "news_redirect" ||
    urlMallaStatus === "broken" ||
    urlMallaStatus === "soft_404" ||
    urlMallaStatus === "generic_landing" ||
    urlMallaStatus === "low_confidence";

  if (urlMallaPdf) {
    if (variant === "button") {
      return (
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={urlMallaPdf}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#E6E3DC] hover:border-[#1B4FD8] text-xs sm:text-sm font-medium text-[#141413] transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-[#0E7C5B]" />
            <span>Descargar malla (PDF)</span>
            <ExternalLink className="w-3 h-3 text-[#7C7970]" />
          </a>
          {urlMalla && urlMalla !== urlMallaPdf ? (
            <a
              href={urlMalla}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#F3F1EC] hover:bg-[#E6E3DC] text-xs font-medium text-[#141413] transition-colors"
            >
              <span>Ficha en la U</span>
              <ExternalLink className="w-3 h-3 text-[#7C7970]" />
            </a>
          ) : null}
        </div>
      );
    }

    return (
      <div className="space-y-1">
        <a
          href={urlMallaPdf}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 font-semibold text-[#0E7C5B] hover:underline"
        >
          <FileText className="w-3.5 h-3.5 shrink-0" />
          <span>Descargar malla (PDF)</span>
          <ExternalLink className="w-3 h-3 shrink-0" />
        </a>
        {urlMalla && urlMalla !== urlMallaPdf ? (
          <div>
            <a
              href={urlMalla}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] text-[#57554F] hover:text-[#1B4FD8] hover:underline"
            >
              <span>Ver ficha en la U</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        ) : null}
      </div>
    );
  }

  if (urlMallaStatus === "verified_page" && urlMalla) {
    if (variant === "button") {
      return (
        <a
          href={urlMalla}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#E6E3DC] hover:border-[#1B4FD8] text-xs sm:text-sm font-medium text-[#141413] transition-colors"
        >
          <span>Ver ficha / malla en la U</span>
          <ExternalLink className="w-3.5 h-3.5 text-[#7C7970]" />
        </a>
      );
    }

    return (
      <a
        href={urlMalla}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 font-semibold text-[#1B4FD8] hover:underline"
      >
        <span>Ver ficha / malla en la U</span>
        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
      </a>
    );
  }

  // Fallback seguro cuando el enlace de Acceso MINEDUC fue rechazado o no existe
  const label = domain ? `Buscar malla en ${domain}` : "Buscar malla oficial";

  if (variant === "button") {
    return (
      <div className="flex flex-col items-start">
        <a
          href={fallbackHref}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FAF9F6] border border-[#E6E3DC] hover:border-[#1B4FD8] text-xs sm:text-sm font-medium text-[#57554F] hover:text-[#141413] transition-colors"
        >
          <Search className="w-3.5 h-3.5" />
          <span>{label}</span>
          <ExternalLink className="w-3 h-3 text-[#7C7970]" />
        </a>
        {isRejected ? (
          <span className="mt-1 text-[10px] font-mono text-[#7C7970]">
            Enlace MINEDUC desactualizado
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-0.5">
      <a
        href={fallbackHref}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 font-medium text-[#57554F] hover:text-[#1B4FD8] hover:underline"
      >
        <Search className="w-3 h-3 shrink-0" />
        <span>{label}</span>
        <ExternalLink className="w-3 h-3 shrink-0" />
      </a>
      {isRejected ? (
        <span className="block text-[10px] text-[#7C7970]">
          Enlace MINEDUC desactualizado
        </span>
      ) : null}
    </div>
  );
}
