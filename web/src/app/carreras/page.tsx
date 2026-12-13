import type { Metadata } from "next";
import { queryProgramas } from "@/lib/sies-store";
import { CarrerasExplorer } from "@/components/carreras-explorer";

export const metadata: Metadata = {
  title: "Explorador de Carreras",
  description:
    "Filtra carreras en Chile por región, arancel anual, acreditación, jornada, empleabilidad e ingresos SIES.",
};

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function pickStr(v: string | string[] | undefined): string {
  return typeof v === "string" ? v : Array.isArray(v) ? v[0] ?? "" : "";
}

export default async function CarrerasPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const q = pickStr(sp.q);
  const tipo_ies = pickStr(sp.tipo_ies);
  const region = pickStr(sp.region);
  const area = pickStr(sp.area);
  const jornada = pickStr(sp.jornada);
  const max_arancel = pickStr(sp.max_arancel);
  const solo_acreditadas = pickStr(sp.solo_acreditadas) === "1";
  const solo_gratuidad = pickStr(sp.solo_gratuidad) === "1";
  const sort = pickStr(sp.sort) || "relevancia";
  const pageNum = Math.max(1, Number(pickStr(sp.page) || "1") || 1);

  const initialData = queryProgramas({
    q: q || undefined,
    tipo_ies: tipo_ies || undefined,
    region: region || undefined,
    area: area || undefined,
    jornada: jornada || undefined,
    max_arancel: max_arancel ? Number(max_arancel) : undefined,
    solo_acreditadas,
    solo_gratuidad,
    sort,
    page: pageNum,
    pageSize: 24,
  });

  return (
    <CarrerasExplorer
      initialData={initialData}
      initialFilters={{
        q,
        tipo_ies,
        region,
        area,
        jornada,
        max_arancel,
        solo_acreditadas,
        solo_gratuidad,
        sort,
        page: initialData.page,
      }}
    />
  );
}
