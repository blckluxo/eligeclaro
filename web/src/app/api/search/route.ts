import { NextRequest, NextResponse } from "next/server";
import { searchAll } from "@/lib/sies-store";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q") ?? "";
  const limitParam = Number(request.nextUrl.searchParams.get("limit") ?? "6");
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 15) : 6;
  const results = searchAll(q, limit);
  return NextResponse.json(results);
}
