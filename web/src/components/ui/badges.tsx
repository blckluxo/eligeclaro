import React from "react";
import { CheckCircle2, ShieldAlert, ShieldCheck } from "lucide-react";
import type { TipoIES } from "@/types/sies";

export function IesTypeBadge({ tipo }: { tipo: TipoIES }) {
  const styles: Record<TipoIES, string> = {
    U: "bg-[#EEF3FF] text-[#1B4FD8] border-[#D5E1FC]",
    IP: "bg-[#EBF8F6] text-[#0F766E] border-[#C4EAE4]",
    CFT: "bg-[#FEF5E7] text-[#B45309] border-[#F6DFB8]",
  };
  const labels: Record<TipoIES, string> = {
    U: "Universidad",
    IP: "Inst. Profesional",
    CFT: "CFT",
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-mono font-medium border ${styles[tipo]}`}
    >
      {labels[tipo]}
    </span>
  );
}

export function AccreditationBadge({
  acreditada,
  anos,
}: {
  acreditada: boolean;
  anos?: number | null;
}) {
  if (!acreditada) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#FEF2F2] text-[#B91C1C] border border-[#FAD4D4]">
        <ShieldAlert className="w-3 h-3" />
        <span>No acreditada</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#EAF7F2] text-[#0E7C5B] border border-[#C2E9D9]">
      <ShieldCheck className="w-3 h-3" />
      <span>
        Acreditada{anos && anos > 0 ? ` · ${anos} años` : ""}
      </span>
    </span>
  );
}

export function GratuidadBadge({
  adscrita,
}: {
  adscrita: boolean | null | undefined;
}) {
  if (adscrita !== true) return null;

  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#EEF3FF] text-[#1B4FD8] border border-[#D5E1FC]">
      <CheckCircle2 className="w-3 h-3" />
      <span>Adscrita a Gratuidad</span>
    </span>
  );
}

export function MetricPill({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: string;
  tone?: "neutral" | "good" | "warn";
}) {
  const valueColor =
    tone === "good"
      ? "text-[#0E7C5B]"
      : tone === "warn"
        ? "text-[#B45309]"
        : "text-[#141413]";

  return (
    <div className="bg-[#FAF9F6] border border-[#E6E3DC] rounded-lg px-3 py-2">
      <div className="text-[11px] font-medium text-[#7C7970] leading-tight">
        {label}
      </div>
      <div className={`mt-0.5 text-sm font-mono font-semibold tabular-nums ${valueColor}`}>
        {value}
      </div>
    </div>
  );
}
