import { NextResponse } from "next/server";
import { readGoldRawFile } from "@/lib/sies-store";

interface RouteContext {
  params: Promise<{ file: string }>;
}

export async function GET(_req: Request, { params }: RouteContext) {
  const { file } = await params;
  const buf = readGoldRawFile(file);

  if (!buf) {
    return NextResponse.json(
      { error: "Archivo Gold no encontrado." },
      { status: 404 }
    );
  }

  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${file}"`,
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
