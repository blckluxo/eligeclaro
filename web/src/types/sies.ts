export type TipoIES = 'U' | 'IP' | 'CFT';

export type MallaStatus =
  | 'verified_pdf'
  | 'verified_page'
  | 'news_redirect'
  | 'broken'
  | 'soft_404'
  | 'generic_landing'
  | 'low_confidence'
  | 'missing';

export interface OrigenEscolar {
  municipal: number | null;
  subvencionado: number | null;
  pagado: number | null;
  admin_delegada: number | null;
}

export interface ConteoGenero {
  fem: number | null;
  masc: number | null;
  total: number | null;
}

export interface ConteoGeneroMH {
  mujeres: number | null;
  hombres: number | null;
  total: number | null;
}

export interface IncomeBracket {
  label: string;
  min_clp: number | null;
  max_clp: number | null;
  midpoint_clp: number | null;
  unparsed?: boolean;
}

export interface Institucion {
  cod_institucion: number;
  slug: string;
  nombre: string;
  tipo_ies: TipoIES;
  autonomia: string | null;
  direccion: string | null;
  web: string | null;
  rut: string | null;
  tipo_sociedad: string | null;
  beneficios_estatales: string | null;
  adscrita_gratuidad: boolean | null;
  acreditacion: {
    estado: string | null;
    acreditada: boolean;
    anos: number | null;
    vigencia: string | null;
    areas: string | null;
  };
  finanzas: {
    estado_financiero: string | null;
    principio_contable: string | null;
    activos_corrientes: number | null;
    activos_no_corrientes: number | null;
    total_activos: number | null;
    pasivos_corrientes: number | null;
    pasivos_no_corrientes: number | null;
    total_pasivos: number | null;
    patrimonio: number | null;
    ingresos_ordinarios: number | null;
    otros_ingresos: number | null;
    ingresos_totales: number | null;
    costos_gastos: number | null;
    resultado_operacion: number | null;
    otras_ganancias_perdidas: number | null;
    resultado_financiero: number | null;
    ganancia_perdida: number | null;
  };
  matricula_pregrado: Record<string, number | null>;
  matricula_posgrado: Record<string, number | null>;
  titulados_pregrado: Record<string, number | null>;
  titulados_posgrado: Record<string, number | null>;
  areas_conocimiento: Record<string, number | null>;
  origen_escolar: OrigenEscolar;
  indicadores: {
    retencion_1er_ano: number | null;
    retencion_2do_ano: number | null;
    retencion_1er_ano_cohorte_2025: number | null;
    nem_promedio: number | null;
    rango_nem: string | null;
    paes_promedio: number | null;
    rango_paes: string | null;
    duracion_formal: number | null;
    duracion_real: number | null;
  };
  docentes: {
    jce_doctorado: number | null;
    jce_magister: number | null;
    jce_especialidad: number | null;
    jce_profesional: number | null;
    jce_tecnico: number | null;
    jce_sin_grado: number | null;
    total_jce: number | null;
    estudiantes_por_jce: number | null;
    pct_doctorado: number | null;
    pct_magister: number | null;
  };
  infraestructura: {
    m2_construidos: number | null;
    m2_ponderados: number | null;
    volumenes_biblioteca: number | null;
    laboratorios_talleres: number | null;
    m2_laboratorios: number | null;
    computadores: number | null;
    m2_por_estudiante: number | null;
    volumenes_por_estudiante: number | null;
    computadores_por_estudiante: number | null;
    m2_biblioteca: number | null;
    m2_areas_verdes: number | null;
  };
}

export interface PercentilesIngreso {
  p10: number | null;
  p25: number | null;
  p50: number | null;
  p75: number | null;
  p90: number | null;
}

export interface CarreraGenerica {
  id: string;
  sies_id: number;
  area: string | null;
  tipo_ies: TipoIES;
  nombre: string;
  ingresos_promedio: {
    ano_1: number | null;
    ano_2: number | null;
    ano_3: number | null;
    ano_4: number | null;
    ano_5: number | null;
  };
  percentiles_ano_1: PercentilesIngreso;
  percentiles_ano_5: PercentilesIngreso;
  ingresos_ano_4_historico: Record<string, number | null>;
  empleabilidad: {
    ano_1: number | null;
    ano_2: number | null;
    hist_ano_1: Record<string, number | null>;
    hist_ano_2: Record<string, number | null>;
  };
  titulados: ConteoGeneroMH;
  matricula_1er_ano: ConteoGeneroMH;
  matricula_total: ConteoGeneroMH;
  duracion_formal: number | null;
  duracion_real: number | null;
  sobreduracion_sem: number | null;
  retencion_1er_ano: number | null;
  retencion_2do_ano: number | null;
  origen_escolar: OrigenEscolar;
}

export interface EmpleabilidadCarrera {
  id: string;
  cod_institucion: number;
  tipo_ies: TipoIES;
  nombre_institucion: string | null;
  acreditacion_anos: number | null;
  area: string | null;
  carrera_generica: string;
  carrera_generica_id: string;
  nombre_titulo: string | null;
  continuidad_estudios: number | null;
  retencion_1er_ano: number | null;
  duracion_real: number | null;
  empleabilidad_1er_ano: number | null;
  empleabilidad_2do_ano: number | null;
  ingreso_4to_ano: IncomeBracket | null;
}

export interface ProgramaOferta {
  codigo_unico: string;
  cod_institucion: number;
  tipo_ies: TipoIES;
  nombre_institucion: string | null;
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
  costo_matricula_anual_clp: number | null;
  duracion_formal_sem: number | null;
  costo_total_formal_clp: number | null;
  codigo_demre: number | null;
  url_malla: string | null;
  url_malla_status: MallaStatus;
  url_malla_pdf: string | null;
  titulo_oficial: string | null;
  grado_academico: string | null;
  matricula_total: ConteoGenero;
  matricula_1er_ano: ConteoGenero;
  titulacion_2024: ConteoGenero;
  origen_escolar: OrigenEscolar;
  admision: {
    vacantes_1er_sem: number | null;
    vacantes_bea: number | null;
    vacantes_pace: number | null;
    vacantes_mujeres: number | null;
    rango_paes: string | null;
    promedio_paes: number | null;
    promedio_nem: number | null;
    corte_2026: number | null;
    corte_2025: number | null;
    corte_2024: number | null;
    situacion_m2: string | null;
    minimo_postulacion: number | null;
    ponderaciones: {
      nem: number | null;
      ranking: number | null;
      lenguaje: number | null;
      matematicas_1: number | null;
      matematicas_2: number | null;
      historia: number | null;
      ciencias: number | null;
      otros: number | null;
    };
  };
}

export interface SearchIndexItem {
  id: string;
  kind: 'institucion' | 'carrera_generica' | 'programa';
  title: string;
  subtitle: string;
  search_text: string;
  tipo_ies: TipoIES;
  area: string | null;
  region: string | null;
}

export interface InformeArchivo {
  id: string;
  categoria: string;
  subcategoria: string | null;
  titulo_archivo: string;
  nombre_archivo: string;
  extension: string;
  ano_detectado: number | null;
  tamano_bytes: number;
  ruta_relativa: string;
}

export interface PowerBIEmbed {
  id: string;
  titulo: string;
  pagina_origen: string;
  embed_url: string;
}

export interface InformesCatalogo {
  total_archivos: number;
  power_bi: PowerBIEmbed[];
  archivos: InformeArchivo[];
}

export interface GoldMetadata {
  schema_version: string;
  generated_at: string;
  source: string;
  sources: Record<string, Record<string, unknown>>;
  files: Record<string, { bytes: number; mb: number }>;
  total_gold_mb: number;
}

export interface DataQualityReport {
  passed: boolean;
  counts: {
    instituciones: number;
    carreras_genericas: number;
    empleabilidad: number;
    programas: number;
  };
  primary_keys: {
    duplicate_instituciones: number[];
    duplicate_carreras_genericas: string[];
    duplicate_programas: string[];
    raw_duplicate_programas_skipped: string[];
  };
  foreign_key_coverage: {
    programas_to_instituciones: number;
    empleabilidad_to_instituciones: number;
    programas_to_carreras_genericas: number;
    empleabilidad_to_carreras_genericas: number;
    unmatched_empleabilidad_carreras_genericas: string[];
    unmatched_programas_carreras_genericas: string[];
  };
  range_errors_count: number;
  range_errors_sample: string[];
  unparsed_income_brackets_count: number;
  unparsed_income_brackets_sample: string[];
  acceso_enrichment?: {
    programas_con_corte_demre: number;
    programas_con_url_malla: number;
    instituciones_con_beneficios: number;
    instituciones_con_gratuidad: number;
  };
  mallas_validation?: {
    verified_pdf: number;
    verified_page: number;
    discovered_pdf: number;
    rejected_news_redirect: number;
    rejected_broken: number;
    rejected_soft_404: number;
    rejected_generic_landing: number;
    rejected_low_confidence: number;
    missing: number;
  };
}
