import Link from "next/link";
import { ExternalLink, Flag } from "lucide-react";
import {
  buildDataIssueUrl,
  type DataIssueEntityType,
} from "@/lib/github-issues";

interface ReportDataIssueBannerProps {
  entityType: DataIssueEntityType;
  identifier: string;
  titleSuffix: string;
}

export function ReportDataIssueBanner({
  entityType,
  identifier,
  titleSuffix,
}: ReportDataIssueBannerProps) {
  const issueUrl = buildDataIssueUrl({ entityType, identifier, titleSuffix });

  return (
    <aside
      aria-label="Reporte de calidad de datos"
      className="no-print print:hidden bg-[#FAF9F6] border border-[#E6E3DC] rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="space-y-0.5 text-xs sm:text-sm">
        <p className="font-semibold text-[#141413]">
          ¿Detectaste una cifra desactualizada, error de parseo o enlace roto?
        </p>
        <p className="text-xs text-[#57554F]">
          Los datos provienen del SIES (MINEDUC). Revisa cómo los procesamos en{" "}
          <Link
            href="/datos"
            className="font-medium text-[#1B4FD8] hover:underline"
          >
            Ver metodología y fuentes
          </Link>{" "}
          o ayúdanos a corregirlos con un reporte prellenado.
        </p>
      </div>

      <a
        href={issueUrl}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#E6E3DC] hover:border-[#1B4FD8] hover:text-[#1B4FD8] text-xs font-semibold text-[#141413] transition-colors shrink-0"
      >
        <Flag className="w-3.5 h-3.5" />
        <span>Reportar error en este dato</span>
        <ExternalLink className="w-3 h-3 text-[#7C7970]" />
      </a>
    </aside>
  );
}
