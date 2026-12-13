import type { Metadata } from "next";
import { listInstituciones } from "@/lib/sies-store";
import { InstitucionesDirectory } from "@/components/instituciones-directory";

export const metadata: Metadata = {
  title: "Instituciones de Educación Superior",
  description:
    "Directorio de Universidades, Institutos Profesionales y CFT en Chile con años de acreditación, matrícula y retención SIES.",
};

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function InstitucionesPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const soloAcred = sp.solo_acreditadas === "1";
  const tipo = typeof sp.tipo_ies === "string" ? sp.tipo_ies : "";
  const instituciones = listInstituciones();

  return (
    <InstitucionesDirectory
      instituciones={instituciones}
      initialSoloAcreditadas={soloAcred}
      initialTipo={tipo}
    />
  );
}
