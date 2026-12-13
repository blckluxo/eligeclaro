import type { Metadata } from "next";
import {
  getCompareCarrerasGenericas,
  getCompareItems,
  getSuggestedCompareSets,
  getSuggestedGenericCompareSets,
} from "@/lib/sies-store";
import { ComparadorClient } from "@/components/comparador-client";

export const metadata: Metadata = {
  title: "Comparador 2.0",
  description:
    "Compara hasta 4 carreras o programas lado a lado: simula tu puntaje ponderado PAES, costo con o sin Gratuidad, empleabilidad e ingresos reales SIES.",
};

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function parseCodesParam(raw: string | string[] | undefined): string[] {
  if (typeof raw !== "string") return [];
  return raw
    .split(",")
    .map((s) => decodeURIComponent(s).trim())
    .filter(Boolean)
    .slice(0, 4);
}

export default async function CompararPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const modeParam = typeof sp.mode === "string" ? sp.mode : "";
  const urlCodes = parseCodesParam(sp.p);
  const urlCareerIds = parseCodesParam(sp.c);

  const initialMode: "programas" | "carreras" =
    modeParam === "carreras" || (urlCareerIds.length > 0 && urlCodes.length === 0)
      ? "carreras"
      : "programas";

  const programItems = getCompareItems(urlCodes);
  const genericItems = getCompareCarrerasGenericas(urlCareerIds);
  const suggestedProgramSets = getSuggestedCompareSets();
  const suggestedGenericSets = getSuggestedGenericCompareSets();

  return (
    <ComparadorClient
      initialMode={initialMode}
      programItems={programItems}
      urlCodes={urlCodes}
      genericItems={genericItems}
      urlCareerIds={urlCareerIds}
      suggestedProgramSets={suggestedProgramSets}
      suggestedGenericSets={suggestedGenericSets}
    />
  );
}
