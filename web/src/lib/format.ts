import type { TipoIES } from "@/types/sies";

export function formatCLP(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "Sin dato";
  }
  return new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatCLPCompact(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "Sin dato";
  }
  if (Math.abs(value) >= 1_000_000) {
    const m = value / 1_000_000;
    return `$${m.toLocaleString("es-CL", {
      minimumFractionDigits: m % 1 === 0 ? 0 : 1,
      maximumFractionDigits: 1,
    })}M`;
  }
  if (Math.abs(value) >= 1_000) {
    return `$${Math.round(value / 1_000).toLocaleString("es-CL")} mil`;
  }
  return formatCLP(value);
}

export function formatPercent(ratio: number | null | undefined, digits = 1): string {
  if (ratio === null || ratio === undefined || Number.isNaN(ratio)) {
    return "Sin dato";
  }
  return `${(ratio * 100).toLocaleString("es-CL", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}%`;
}

export function formatSemesters(sem: number | null | undefined): string {
  if (sem === null || sem === undefined || Number.isNaN(sem)) {
    return "Sin dato";
  }
  const years = sem / 2;
  const semStr = Number.isInteger(sem) ? String(sem) : sem.toFixed(1).replace(".", ",");
  const yrStr = Number.isInteger(years) ? String(years) : years.toFixed(1).replace(".", ",");
  return `${semStr} sem (${yrStr} años)`;
}

export function formatNumber(n: number | null | undefined, digits = 0): string {
  if (n === null || n === undefined || Number.isNaN(n)) {
    return "Sin dato";
  }
  return n.toLocaleString("es-CL", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function iesTypeLabel(tipo: TipoIES): string {
  switch (tipo) {
    case "U":
      return "Universidad";
    case "IP":
      return "Instituto Profesional";
    case "CFT":
      return "CFT";
  }
}

export function normalizeSearch(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
