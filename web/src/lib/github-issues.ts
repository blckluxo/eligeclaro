export type DataIssueEntityType =
  | "Programa / Sede"
  | "Carrera genérica"
  | "Institución"
  | "Malla curricular (enlace roto o incorrecto)"
  | "Informe SIES / Biblioteca"
  | "Otro";

export interface DataIssueUrlInput {
  entityType: DataIssueEntityType;
  identifier: string;
  titleSuffix: string;
}

const GITHUB_NEW_ISSUE_BASE =
  "https://github.com/blckluxo/eligeclaro/issues/new";

export function buildDataIssueUrl({
  entityType,
  identifier,
  titleSuffix,
}: DataIssueUrlInput): string {
  const params = new URLSearchParams({
    template: "data_issue.yml",
    title: `[Dato SIES]: ${titleSuffix}`,
    entity_type: entityType,
    identifier,
  });
  return `${GITHUB_NEW_ISSUE_BASE}?${params.toString()}`;
}
