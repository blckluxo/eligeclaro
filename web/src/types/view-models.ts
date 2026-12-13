import type {
  CarreraGenerica,
  EmpleabilidadCarrera,
  Institucion,
  MallaStatus,
  ProgramaOferta,
  SearchIndexItem,
  TipoIES,
} from "@/types/sies";

export interface EnrichedPrograma {
  codigo_unico: string;
  cod_institucion: number;
  institucion_slug: string;
  nombre_institucion: string;
  tipo_ies: TipoIES;
  acreditada: boolean;
  acreditacion_anos: number | null;
  adscrita_gratuidad: boolean | null;
  area: string | null;
  nombre_carrera: string;
  carrera_generica: string | null;
  carrera_generica_id: string | null;
  region: string | null;
  sede: string | null;
  jornada: string | null;
  nivel: string | null;
  arancel_anual_clp: number | null;
  costo_titulacion_clp: number | null;
  duracion_formal_sem: number | null;
  costo_total_formal_clp: number | null;
  codigo_demre: number | null;
  url_malla: string | null;
  url_malla_status: MallaStatus;
  url_malla_pdf: string | null;
  corte_ultimo: number | null;
  corte_ano: number | null;
  pide_paes: boolean;
  vacantes_1er_sem: number | null;
  promedio_paes: number | null;
  promedio_nem: number | null;
  matricula_total: number | null;
  empleabilidad_1er_ano: number | null;
  empleabilidad_fuente: "institucion" | "nacional" | null;
  ingreso_4to_ano_clp: number | null;
  ingreso_4to_ano_label: string | null;
  duracion_real_sem: number | null;
  retencion_1er_ano: number | null;
}

export interface ProgramasFacets {
  regiones: string[];
  areas: string[];
  jornadas: string[];
  tipos: TipoIES[];
}

export interface ProgramasQueryResult {
  items: EnrichedPrograma[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  facets: ProgramasFacets;
}

export interface SearchResponse {
  query: string;
  instituciones: SearchIndexItem[];
  carreras_genericas: SearchIndexItem[];
  programas: SearchIndexItem[];
}

export interface AreaSummary {
  area: string;
  programas_count: number;
  carreras_genericas_count: number;
  ingreso_4to_mediana: number | null;
  empleabilidad_promedio: number | null;
}

export interface CareerHighlight {
  id: string;
  nombre: string;
  tipo_ies: TipoIES;
  area: string | null;
  empleabilidad_1er_ano: number | null;
  ingreso_4to_ano: number | null;
  duracion_formal: number | null;
  duracion_real: number | null;
}

export interface CompareItem {
  programa: ProgramaOferta;
  institucion: Institucion | null;
  carrera_generica: CarreraGenerica | null;
  empleabilidad_especifica: EmpleabilidadCarrera | null;
  empleabilidad_1er_ano: number | null;
  empleabilidad_2do_ano: number | null;
  empleabilidad_fuente: "institucion" | "nacional" | null;
  ingreso_4to_ano_clp: number | null;
  ingreso_4to_ano_label: string | null;
  duracion_real_sem: number | null;
  retencion_1er_ano: number | null;
  costo_total_real_estimado_clp: number | null;
}

export interface CompareCarreraGenericaItem {
  carrera: CarreraGenerica;
  programas_count: number;
  instituciones_count: number;
  arancel_mediana_clp: number | null;
}

export interface SuggestedCompareSet {
  title: string;
  subtitle: string;
  codes: string[];
}
