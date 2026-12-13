import { NextRequest, NextResponse } from "next/server";
import { queryProgramas } from "@/lib/sies-store";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const maxArancelRaw = sp.get("max_arancel");
  const pageRaw = sp.get("page");

  const result = queryProgramas({
    q: sp.get("q") ?? undefined,
    tipo_ies: sp.get("tipo_ies") ?? undefined,
    region: sp.get("region") ?? undefined,
    area: sp.get("area") ?? undefined,
    jornada: sp.get("jornada") ?? undefined,
    max_arancel: maxArancelRaw ? Number(maxArancelRaw) : undefined,
    solo_acreditadas: sp.get("solo_acreditadas") === "1",
    solo_gratuidad: sp.get("solo_gratuidad") === "1",
    sort: sp.get("sort") ?? undefined,
    page: pageRaw ? Number(pageRaw) : 1,
    pageSize: 24,
  });

  return NextResponse.json(result);
}
