import fs from "node:fs";
import path from "node:path";
import type {
  CarreraGenerica,
  DataQualityReport,
  EmpleabilidadCarrera,
  GoldMetadata,
  InformesCatalogo,
  Institucion,
  ProgramaOferta,
  SearchIndexItem,
  TipoIES,
} from "@/types/sies";
import type {
  AreaSummary,
  CareerHighlight,
  CompareCarreraGenericaItem,
  CompareItem,
  EnrichedPrograma,
  ProgramasFacets,
  ProgramasQueryResult,
  SearchResponse,
  SuggestedCompareSet,
} from "@/types/view-models";
import { normalizeSearch } from "@/lib/format";

interface SiesDatabase {
  instituciones: Institucion[];
  iesById: Map<number, Institucion>;
  iesBySlug: Map<string, Institucion>;
  carrerasGenericas: CarreraGenerica[];
  cgById: Map<string, CarreraGenerica>;
  empleabilidad: EmpleabilidadCarrera[];
  empByCgId: Map<string, EmpleabilidadCarrera[]>;
  empByIesId: Map<number, EmpleabilidadCarrera[]>;
  programas: ProgramaOferta[];
  progByCode: Map<string, ProgramaOferta>;
  enrichedProgramas: EnrichedPrograma[];
  enrichedByCode: Map<string, EnrichedPrograma>;
  programasByCgId: Map<string, EnrichedPrograma[]>;
  programasByIesId: Map<number, EnrichedPrograma[]>;
  facets: ProgramasFacets;
  searchIndex: SearchIndexItem[];
  informes: InformesCatalogo;
  metadata: GoldMetadata;
  quality: DataQualityReport;
}

let cachedDb: SiesDatabase | null = null;

function resolveGoldDir(): string {
  const candidates = [
    path.resolve(process.cwd(), "../data/gold"),
    path.resolve(process.cwd(), "data/gold"),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, "instituciones.json"))) {
      return dir;
    }
  }
  throw new Error(
    `No se encontró el directorio data/gold. Rutas evaluadas: ${candidates.join(", ")}`
  );
}

export const GOLD_DOWNLOAD_FILES = [
  "instituciones.json",
  "carreras_genericas.json",
  "empleabilidad.json",
  "programas.json",
  "search_index.json",
  "informes.json",
  "metadata.json",
  "data_quality_report.json",
] as const;

export type GoldDownloadFile = (typeof GOLD_DOWNLOAD_FILES)[number];

const GOLD_FILE_SET = new Set<string>(GOLD_DOWNLOAD_FILES);

export function readGoldRawFile(filename: string): Buffer | null {
  if (!GOLD_FILE_SET.has(filename)) return null;
  const filePath = path.join(resolveGoldDir(), filename);
  if (!fs.existsSync(filePath)) return null;
  return fs.readFileSync(filePath);
}

function readJson<T>(dir: string, file: string): T {
  const raw = fs.readFileSync(path.join(dir, file), "utf-8");
  return JSON.parse(raw) as T;
}

function pickSpecificEmpleabilidad(
  prog: ProgramaOferta,
  empList: EmpleabilidadCarrera[] | undefined
): EmpleabilidadCarrera | null {
  if (!empList || empList.length === 0) return null;
  const exactIes = empList.filter((e) => e.cod_institucion === prog.cod_institucion);
  if (exactIes.length === 0) return null;
  if (exactIes.length === 1) return exactIes[0];

  const normProg = normalizeSearch(prog.nombre_carrera);
  const titleMatch = exactIes.find(
    (e) => e.nombre_titulo && normalizeSearch(e.nombre_titulo) === normProg
  );
  if (titleMatch) return titleMatch;

  const partialMatch = exactIes.find(
    (e) =>
      e.nombre_titulo &&
      (normalizeSearch(e.nombre_titulo).includes(normProg) ||
        normProg.includes(normalizeSearch(e.nombre_titulo)))
  );
  return partialMatch ?? exactIes[0];
}

function getDb(): SiesDatabase {
  if (cachedDb) return cachedDb;

  const goldDir = resolveGoldDir();
  const instituciones = readJson<Institucion[]>(goldDir, "instituciones.json");
  const carrerasGenericas = readJson<CarreraGenerica[]>(goldDir, "carreras_genericas.json");
  const empleabilidad = readJson<EmpleabilidadCarrera[]>(goldDir, "empleabilidad.json");
  const programas = readJson<ProgramaOferta[]>(goldDir, "programas.json");
  const searchIndex = readJson<SearchIndexItem[]>(goldDir, "search_index.json");
  const informes = readJson<InformesCatalogo>(goldDir, "informes.json");
  const metadata = readJson<GoldMetadata>(goldDir, "metadata.json");
  const quality = readJson<DataQualityReport>(goldDir, "data_quality_report.json");

  const iesById = new Map<number, Institucion>();
  const iesBySlug = new Map<string, Institucion>();
  for (const ies of instituciones) {
    iesById.set(ies.cod_institucion, ies);
    iesBySlug.set(ies.slug, ies);
  }

  const cgById = new Map<string, CarreraGenerica>();
  for (const cg of carrerasGenericas) {
    cgById.set(cg.id, cg);
  }

  const empByCgId = new Map<string, EmpleabilidadCarrera[]>();
  const empByIesId = new Map<number, EmpleabilidadCarrera[]>();
  for (const e of empleabilidad) {
    const cgArr = empByCgId.get(e.carrera_generica_id) ?? [];
    cgArr.push(e);
    empByCgId.set(e.carrera_generica_id, cgArr);

    const iesArr = empByIesId.get(e.cod_institucion) ?? [];
    iesArr.push(e);
    empByIesId.set(e.cod_institucion, iesArr);
  }

  const progByCode = new Map<string, ProgramaOferta>();
  const enrichedProgramas: EnrichedPrograma[] = [];
  const enrichedByCode = new Map<string, EnrichedPrograma>();
  const programasByCgId = new Map<string, EnrichedPrograma[]>();
  const programasByIesId = new Map<number, EnrichedPrograma[]>();

  const regionSet = new Set<string>();
  const areaSet = new Set<string>();
  const jornadaSet = new Set<string>();

  for (const p of programas) {
    progByCode.set(p.codigo_unico, p);
    if (p.region) regionSet.add(p.region);
    if (p.area) areaSet.add(p.area);
    if (p.jornada) jornadaSet.add(p.jornada);

    const ies = iesById.get(p.cod_institucion);
    const cg = p.carrera_generica_id ? cgById.get(p.carrera_generica_id) : undefined;
    const empMatches = p.carrera_generica_id ? empByCgId.get(p.carrera_generica_id) : undefined;
    const empSpec = pickSpecificEmpleabilidad(p, empMatches);

    const emp1 =
      empSpec?.empleabilidad_1er_ano ?? cg?.empleabilidad.ano_1 ?? null;
    const empFuente: "institucion" | "nacional" | null =
      empSpec?.empleabilidad_1er_ano != null
        ? "institucion"
        : cg?.empleabilidad.ano_1 != null
          ? "nacional"
          : null;

    const ingresoClp =
      empSpec?.ingreso_4to_ano?.midpoint_clp ?? cg?.ingresos_promedio.ano_4 ?? null;
    const ingresoLabel = empSpec?.ingreso_4to_ano?.label ?? null;

    const corteUltimo =
      p.admision.corte_2026 ?? p.admision.corte_2025 ?? p.admision.corte_2024 ?? null;
    const corteAno =
      p.admision.corte_2026 !== null
        ? 2026
        : p.admision.corte_2025 !== null
          ? 2025
          : p.admision.corte_2024 !== null
            ? 2024
            : null;

    const hasPonderaciones = Object.values(p.admision.ponderaciones).some(
      (w) => (w ?? 0) > 0
    );
    const pidePaes =
      p.codigo_demre !== null ||
      p.admision.promedio_paes !== null ||
      corteUltimo !== null ||
      hasPonderaciones;

    const enriched: EnrichedPrograma = {
      codigo_unico: p.codigo_unico,
      cod_institucion: p.cod_institucion,
      institucion_slug: ies?.slug ?? String(p.cod_institucion),
      nombre_institucion: ies?.nombre ?? p.nombre_institucion ?? "Institución SIES",
      tipo_ies: p.tipo_ies,
      acreditada: ies?.acreditacion.acreditada ?? false,
      acreditacion_anos: ies?.acreditacion.anos ?? null,
      adscrita_gratuidad: ies?.adscrita_gratuidad ?? null,
      area: p.area,
      nombre_carrera: p.nombre_carrera,
      carrera_generica: p.carrera_generica,
      carrera_generica_id: p.carrera_generica_id,
      region: p.region,
      sede: p.sede,
      jornada: p.jornada,
      nivel: p.nivel,
      arancel_anual_clp: p.arancel_anual_clp,
      costo_titulacion_clp: p.costo_titulacion_clp,
      duracion_formal_sem: p.duracion_formal_sem,
      costo_total_formal_clp: p.costo_total_formal_clp,
      codigo_demre: p.codigo_demre ?? null,
      url_malla: p.url_malla ?? null,
      url_malla_status: p.url_malla_status ?? "missing",
      url_malla_pdf: p.url_malla_pdf ?? null,
      corte_ultimo: corteUltimo,
      corte_ano: corteAno,
      pide_paes: pidePaes,
      vacantes_1er_sem: p.admision.vacantes_1er_sem,
      promedio_paes: p.admision.promedio_paes,
      promedio_nem: p.admision.promedio_nem,
      matricula_total: p.matricula_total.total,
      empleabilidad_1er_ano: emp1,
      empleabilidad_fuente: empFuente,
      ingreso_4to_ano_clp: ingresoClp,
      ingreso_4to_ano_label: ingresoLabel,
      duracion_real_sem: empSpec?.duracion_real ?? cg?.duracion_real ?? null,
      retencion_1er_ano: empSpec?.retencion_1er_ano ?? cg?.retencion_1er_ano ?? null,
    };

    enrichedProgramas.push(enriched);
    enrichedByCode.set(p.codigo_unico, enriched);

    if (p.carrera_generica_id) {
      const arr = programasByCgId.get(p.carrera_generica_id) ?? [];
      arr.push(enriched);
      programasByCgId.set(p.carrera_generica_id, arr);
    }

    const iesProgArr = programasByIesId.get(p.cod_institucion) ?? [];
    iesProgArr.push(enriched);
    programasByIesId.set(p.cod_institucion, iesProgArr);
  }

  const facets: ProgramasFacets = {
    regiones: Array.from(regionSet).sort((a, b) => a.localeCompare(b, "es")),
    areas: Array.from(areaSet).sort((a, b) => a.localeCompare(b, "es")),
    jornadas: Array.from(jornadaSet).sort((a, b) => a.localeCompare(b, "es")),
    tipos: ["U", "IP", "CFT"],
  };

  cachedDb = {
    instituciones,
    iesById,
    iesBySlug,
    carrerasGenericas,
    cgById,
    empleabilidad,
    empByCgId,
    empByIesId,
    programas,
    progByCode,
    enrichedProgramas,
    enrichedByCode,
    programasByCgId,
    programasByIesId,
    facets,
    searchIndex,
    informes,
    metadata,
    quality,
  };
  return cachedDb;
}

export function getMetadata(): { metadata: GoldMetadata; quality: DataQualityReport } {
  const db = getDb();
  return { metadata: db.metadata, quality: db.quality };
}

export function getHomeOverview(): {
  counts: {
    programas: number;
    instituciones: number;
    carreras_genericas: number;
    informes: number;
  };
  areas: AreaSummary[];
  topUniversitarias: CareerHighlight[];
  topTecnicas: CareerHighlight[];
  sampleCompareCodes: string[];
} {
  const db = getDb();

  const areaProgs = new Map<string, number>();
  for (const p of db.programas) {
    if (p.area) {
      areaProgs.set(p.area, (areaProgs.get(p.area) ?? 0) + 1);
    }
  }

  const areaCgs = new Map<string, CarreraGenerica[]>();
  for (const cg of db.carrerasGenericas) {
    if (cg.area) {
      const list = areaCgs.get(cg.area) ?? [];
      list.push(cg);
      areaCgs.set(cg.area, list);
    }
  }

  const areas: AreaSummary[] = db.facets.areas.map((area) => {
    const cgs = areaCgs.get(area) ?? [];
    const incomes = cgs
      .map((c) => c.ingresos_promedio.ano_4)
      .filter((v): v is number => v !== null)
      .sort((a, b) => a - b);
    const emps = cgs
      .map((c) => c.empleabilidad.ano_1)
      .filter((v): v is number => v !== null);

    const mid = incomes.length > 0 ? incomes[Math.floor(incomes.length / 2)] : null;
    const empAvg =
      emps.length > 0 ? emps.reduce((acc, v) => acc + v, 0) / emps.length : null;

    return {
      area,
      programas_count: areaProgs.get(area) ?? 0,
      carreras_genericas_count: cgs.length,
      ingreso_4to_mediana: mid,
      empleabilidad_promedio: empAvg,
    };
  });

  const toHighlight = (cg: CarreraGenerica): CareerHighlight => ({
    id: cg.id,
    nombre: cg.nombre,
    tipo_ies: cg.tipo_ies,
    area: cg.area,
    empleabilidad_1er_ano: cg.empleabilidad.ano_1,
    ingreso_4to_ano: cg.ingresos_promedio.ano_4,
    duracion_formal: cg.duracion_formal,
    duracion_real: cg.duracion_real,
  });

  const topUniversitarias = db.carrerasGenericas
    .filter(
      (c) =>
        c.tipo_ies === "U" &&
        c.empleabilidad.ano_1 !== null &&
        (c.titulados.total ?? 0) >= 80
    )
    .sort((a, b) => (b.empleabilidad.ano_1 ?? 0) - (a.empleabilidad.ano_1 ?? 0))
    .slice(0, 6)
    .map(toHighlight);

  const topTecnicas = db.carrerasGenericas
    .filter(
      (c) =>
        (c.tipo_ies === "IP" || c.tipo_ies === "CFT") &&
        c.empleabilidad.ano_1 !== null &&
        (c.titulados.total ?? 0) >= 80
    )
    .sort((a, b) => (b.empleabilidad.ano_1 ?? 0) - (a.empleabilidad.ano_1 ?? 0))
    .slice(0, 6)
    .map(toHighlight);

  // Obtener códigos reales para comparaciones de ejemplo
  const enfermeria = (db.programasByCgId.get("u-enfermeria") ?? [])
    .filter((p) => p.jornada === "Diurna" && p.arancel_anual_clp)
    .slice(0, 3)
    .map((p) => p.codigo_unico);

  return {
    counts: {
      programas: db.programas.length,
      instituciones: db.instituciones.length,
      carreras_genericas: db.carrerasGenericas.length,
      informes: db.informes.total_archivos,
    },
    areas: areas.sort((a, b) => b.programas_count - a.programas_count),
    topUniversitarias,
    topTecnicas,
    sampleCompareCodes: enfermeria,
  };
}

export function searchAll(query: string, limitPerGroup = 6): SearchResponse {
  const db = getDb();
  const norm = normalizeSearch(query);
  if (!norm) {
    return {
      query,
      instituciones: [],
      carreras_genericas: [],
      programas: [],
    };
  }
  const tokens = norm.split(" ").filter(Boolean);

  const scoreItem = (item: SearchIndexItem): number => {
    for (const tok of tokens) {
      if (!item.search_text.includes(tok)) return 0;
    }
    const titleNorm = normalizeSearch(item.title);
    if (titleNorm === norm) return 100;
    if (titleNorm.startsWith(norm)) return 80;
    if (tokens.every((t) => titleNorm.includes(t))) return 60;
    return 30;
  };

  const iesHits: Array<{ item: SearchIndexItem; score: number }> = [];
  const cgHits: Array<{ item: SearchIndexItem; score: number }> = [];
  const progHits: Array<{ item: SearchIndexItem; score: number }> = [];

  for (const item of db.searchIndex) {
    const sc = scoreItem(item);
    if (sc === 0) continue;
    if (item.kind === "institucion") {
      iesHits.push({ item, score: sc });
    } else if (item.kind === "carrera_generica") {
      cgHits.push({ item, score: sc });
    } else {
      progHits.push({ item, score: sc });
    }
  }

  iesHits.sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title, "es"));
  cgHits.sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title, "es"));
  progHits.sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title, "es"));

  return {
    query,
    instituciones: iesHits.slice(0, limitPerGroup).map((x) => x.item),
    carreras_genericas: cgHits.slice(0, limitPerGroup).map((x) => x.item),
    programas: progHits.slice(0, limitPerGroup + 2).map((x) => x.item),
  };
}

export interface ProgramasFilters {
  q?: string;
  tipo_ies?: string;
  region?: string;
  area?: string;
  jornada?: string;
  max_arancel?: number;
  solo_acreditadas?: boolean;
  solo_gratuidad?: boolean;
  sort?: string;
  page?: number;
  pageSize?: number;
}

export function queryProgramas(filters: ProgramasFilters): ProgramasQueryResult {
  const db = getDb();
  const qNorm = filters.q ? normalizeSearch(filters.q) : "";
  const tokens = qNorm ? qNorm.split(" ").filter(Boolean) : [];
  const tipoFilter =
    filters.tipo_ies && ["U", "IP", "CFT"].includes(filters.tipo_ies)
      ? (filters.tipo_ies as TipoIES)
      : null;

  const matched: Array<{ item: EnrichedPrograma; score: number }> = [];

  for (const p of db.enrichedProgramas) {
    if (tipoFilter && p.tipo_ies !== tipoFilter) continue;
    if (filters.region && p.region !== filters.region) continue;
    if (filters.area && p.area !== filters.area) continue;
    if (filters.jornada && p.jornada !== filters.jornada) continue;
    if (filters.solo_acreditadas && !p.acreditada) continue;
    if (filters.solo_gratuidad && p.adscrita_gratuidad !== true) continue;
    if (
      filters.max_arancel &&
      filters.max_arancel > 0 &&
      (p.arancel_anual_clp === null || p.arancel_anual_clp > filters.max_arancel)
    ) {
      continue;
    }

    let score = 1;
    if (tokens.length > 0) {
      const hay = normalizeSearch(
        `${p.nombre_carrera} ${p.nombre_institucion} ${p.carrera_generica ?? ""} ${p.sede ?? ""} ${p.region ?? ""}`
      );
      let ok = true;
      for (const t of tokens) {
        if (!hay.includes(t)) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;

      const titleNorm = normalizeSearch(p.nombre_carrera);
      if (titleNorm === qNorm) score = 100;
      else if (titleNorm.startsWith(qNorm)) score = 70;
      else if (tokens.every((t) => titleNorm.includes(t))) score = 50;
      else score = 20;
    }

    matched.push({ item: p, score });
  }

  const sortBy = filters.sort ?? "relevancia";
  matched.sort((a, b) => {
    switch (sortBy) {
      case "arancel_asc":
        return (
          (a.item.arancel_anual_clp ?? Number.MAX_SAFE_INTEGER) -
          (b.item.arancel_anual_clp ?? Number.MAX_SAFE_INTEGER)
        );
      case "arancel_desc":
        return (b.item.arancel_anual_clp ?? -1) - (a.item.arancel_anual_clp ?? -1);
      case "empleabilidad_desc":
        return (b.item.empleabilidad_1er_ano ?? -1) - (a.item.empleabilidad_1er_ano ?? -1);
      case "ingreso_desc":
        return (b.item.ingreso_4to_ano_clp ?? -1) - (a.item.ingreso_4to_ano_clp ?? -1);
      case "vacantes_desc":
        return (b.item.vacantes_1er_sem ?? -1) - (a.item.vacantes_1er_sem ?? -1);
      default:
        return (
          b.score - a.score ||
          (b.item.matricula_total ?? 0) - (a.item.matricula_total ?? 0)
        );
    }
  });

  const pageSize = Math.min(Math.max(filters.pageSize ?? 24, 1), 60);
  const total = matched.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(filters.page ?? 1, 1), totalPages);
  const start = (page - 1) * pageSize;

  return {
    items: matched.slice(start, start + pageSize).map((m) => m.item),
    total,
    page,
    pageSize,
    totalPages,
    facets: db.facets,
  };
}

export function getProgramaDetail(codigoUnico: string): {
  programa: ProgramaOferta;
  enriched: EnrichedPrograma;
  institucion: Institucion | null;
  carrera_generica: CarreraGenerica | null;
  empleabilidad_especifica: EmpleabilidadCarrera | null;
  similares: EnrichedPrograma[];
} | null {
  const db = getDb();
  const programa = db.progByCode.get(codigoUnico);
  const enriched = db.enrichedByCode.get(codigoUnico);
  if (!programa || !enriched) return null;

  const institucion = db.iesById.get(programa.cod_institucion) ?? null;
  const carrera_generica = programa.carrera_generica_id
    ? db.cgById.get(programa.carrera_generica_id) ?? null
    : null;
  const empMatches = programa.carrera_generica_id
    ? db.empByCgId.get(programa.carrera_generica_id)
    : undefined;
  const empleabilidad_especifica = pickSpecificEmpleabilidad(programa, empMatches);

  const siblings = programa.carrera_generica_id
    ? (db.programasByCgId.get(programa.carrera_generica_id) ?? [])
        .filter((s) => s.codigo_unico !== codigoUnico)
        .sort((a, b) => {
          const sameRegA = a.region === programa.region ? 0 : 1;
          const sameRegB = b.region === programa.region ? 0 : 1;
          return (
            sameRegA - sameRegB ||
            (b.acreditada ? 1 : 0) - (a.acreditada ? 1 : 0) ||
            (b.matricula_total ?? 0) - (a.matricula_total ?? 0)
          );
        })
        .slice(0, 12)
    : [];

  return {
    programa,
    enriched,
    institucion,
    carrera_generica,
    empleabilidad_especifica,
    similares: siblings,
  };
}

export function getCarreraGenericaDetail(id: string): {
  carrera: CarreraGenerica;
  empleabilidad_ies: Array<
    EmpleabilidadCarrera & { institucion_slug: string; acreditada: boolean }
  >;
  programas: EnrichedPrograma[];
  otras_modalidades: CarreraGenerica[];
} | null {
  const db = getDb();
  const carrera = db.cgById.get(id);
  if (!carrera) return null;

  const empRaw = db.empByCgId.get(id) ?? [];
  const empleabilidad_ies = empRaw
    .map((e) => {
      const ies = db.iesById.get(e.cod_institucion);
      return {
        ...e,
        institucion_slug: ies?.slug ?? String(e.cod_institucion),
        acreditada: ies?.acreditacion.acreditada ?? (e.acreditacion_anos ?? 0) > 0,
      };
    })
    .sort(
      (a, b) =>
        (b.empleabilidad_1er_ano ?? -1) - (a.empleabilidad_1er_ano ?? -1)
    );

  const programas = [...(db.programasByCgId.get(id) ?? [])].sort(
    (a, b) =>
      (b.acreditada ? 1 : 0) - (a.acreditada ? 1 : 0) ||
      (b.matricula_total ?? 0) - (a.matricula_total ?? 0)
  );

  const normName = normalizeSearch(carrera.nombre);
  const otras_modalidades = db.carrerasGenericas.filter(
    (c) => c.id !== id && normalizeSearch(c.nombre) === normName
  );

  return {
    carrera,
    empleabilidad_ies,
    programas,
    otras_modalidades,
  };
}

export function listInstituciones(filters?: {
  q?: string;
  tipo_ies?: string;
  solo_acreditadas?: boolean;
  sort?: string;
}): Array<Institucion & { programas_count: number }> {
  const db = getDb();
  const qNorm = filters?.q ? normalizeSearch(filters.q) : "";
  const tipoFilter =
    filters?.tipo_ies && ["U", "IP", "CFT"].includes(filters.tipo_ies)
      ? (filters.tipo_ies as TipoIES)
      : null;

  const list = db.instituciones
    .filter((ies) => {
      if (tipoFilter && ies.tipo_ies !== tipoFilter) return false;
      if (filters?.solo_acreditadas && !ies.acreditacion.acreditada) return false;
      if (qNorm && !normalizeSearch(ies.nombre).includes(qNorm)) return false;
      return true;
    })
    .map((ies) => ({
      ...ies,
      programas_count: (db.programasByIesId.get(ies.cod_institucion) ?? []).length,
    }));

  const sortBy = filters?.sort ?? "matricula_desc";
  list.sort((a, b) => {
    switch (sortBy) {
      case "acreditacion_desc":
        return (
          (b.acreditacion.anos ?? 0) - (a.acreditacion.anos ?? 0) ||
          (b.matricula_pregrado["2026"] ?? 0) - (a.matricula_pregrado["2026"] ?? 0)
        );
      case "retencion_desc":
        return (
          (b.indicadores.retencion_1er_ano ?? -1) -
          (a.indicadores.retencion_1er_ano ?? -1)
        );
      case "nombre_asc":
        return a.nombre.localeCompare(b.nombre, "es");
      default:
        return (
          (b.matricula_pregrado["2026"] ?? 0) - (a.matricula_pregrado["2026"] ?? 0)
        );
    }
  });

  return list;
}

export function getInstitucionDetail(slugOrCod: string): {
  institucion: Institucion;
  programas: EnrichedPrograma[];
  empleabilidad: EmpleabilidadCarrera[];
} | null {
  const db = getDb();
  let ies = db.iesBySlug.get(slugOrCod);
  if (!ies && /^\d+$/.test(slugOrCod)) {
    ies = db.iesById.get(Number(slugOrCod));
  }
  if (!ies) return null;

  const programas = [...(db.programasByIesId.get(ies.cod_institucion) ?? [])].sort(
    (a, b) => a.nombre_carrera.localeCompare(b.nombre_carrera, "es")
  );
  const empleabilidad = [...(db.empByIesId.get(ies.cod_institucion) ?? [])].sort(
    (a, b) => (b.empleabilidad_1er_ano ?? -1) - (a.empleabilidad_1er_ano ?? -1)
  );

  return { institucion: ies, programas, empleabilidad };
}

export function getCompareItems(codigos: string[]): CompareItem[] {
  const uniqueCodes = Array.from(new Set(codigos.filter(Boolean))).slice(0, 4);
  const items: CompareItem[] = [];

  for (const code of uniqueCodes) {
    const detail = getProgramaDetail(code);
    if (!detail) continue;

    const { programa, institucion, carrera_generica, empleabilidad_especifica } = detail;
    const emp1 =
      empleabilidad_especifica?.empleabilidad_1er_ano ??
      carrera_generica?.empleabilidad.ano_1 ??
      null;
    const emp2 =
      empleabilidad_especifica?.empleabilidad_2do_ano ??
      carrera_generica?.empleabilidad.ano_2 ??
      null;
    const empFuente: "institucion" | "nacional" | null =
      empleabilidad_especifica?.empleabilidad_1er_ano != null
        ? "institucion"
        : carrera_generica?.empleabilidad.ano_1 != null
          ? "nacional"
          : null;

    const durReal =
      empleabilidad_especifica?.duracion_real ??
      carrera_generica?.duracion_real ??
      null;

    const costoRealEst =
      programa.arancel_anual_clp != null && durReal != null
        ? Math.round(programa.arancel_anual_clp * (durReal / 2)) +
          (programa.costo_titulacion_clp ?? 0)
        : null;

    items.push({
      programa,
      institucion,
      carrera_generica,
      empleabilidad_especifica,
      empleabilidad_1er_ano: emp1,
      empleabilidad_2do_ano: emp2,
      empleabilidad_fuente: empFuente,
      ingreso_4to_ano_clp:
        empleabilidad_especifica?.ingreso_4to_ano?.midpoint_clp ??
        carrera_generica?.ingresos_promedio.ano_4 ??
        null,
      ingreso_4to_ano_label:
        empleabilidad_especifica?.ingreso_4to_ano?.label ?? null,
      duracion_real_sem: durReal,
      retencion_1er_ano:
        empleabilidad_especifica?.retencion_1er_ano ??
        carrera_generica?.retencion_1er_ano ??
        null,
      costo_total_real_estimado_clp: costoRealEst,
    });
  }

  return items;
}

export function getSuggestedCompareSets(): Array<{
  title: string;
  subtitle: string;
  codes: string[];
}> {
  const db = getDb();
  const sets: Array<{ title: string; subtitle: string; codes: string[] }> = [];

  const presets = [
    {
      cgId: "u-enfermeria",
      title: "Enfermería en 3 Universidades",
      subtitle: "Compara arancel, acreditación, PAES y empleabilidad",
    },
    {
      cgId: "u-ingenieria-en-computacion-e-informatica",
      title: "Ingeniería en Informática (U)",
      subtitle: "Diferencias reales de costo y retención entre sedes",
    },
    {
      cgId: "cft-tecnico-en-enfermeria",
      title: "Técnico en Enfermería (CFT)",
      subtitle: "Opciones técnicas de corta duración y alta demanda",
    },
  ];

  for (const preset of presets) {
    const progs = (db.programasByCgId.get(preset.cgId) ?? [])
      .filter((p) => p.arancel_anual_clp !== null && p.acreditada)
      .sort((a, b) => (b.matricula_total ?? 0) - (a.matricula_total ?? 0));

    const picked: EnrichedPrograma[] = [];
    const seenIes = new Set<number>();
    for (const p of progs) {
      if (seenIes.has(p.cod_institucion)) continue;
      seenIes.add(p.cod_institucion);
      picked.push(p);
      if (picked.length === 3) break;
    }
    if (picked.length >= 2) {
      sets.push({
        title: preset.title,
        subtitle: preset.subtitle,
        codes: picked.map((p) => p.codigo_unico),
      });
    }
  }

  return sets;
}

export function getCompareCarrerasGenericas(
  ids: string[]
): CompareCarreraGenericaItem[] {
  const db = getDb();
  const uniqueIds = Array.from(new Set(ids.filter(Boolean))).slice(0, 4);
  const out: CompareCarreraGenericaItem[] = [];

  for (const id of uniqueIds) {
    const carrera = db.cgById.get(id);
    if (!carrera) continue;
    const progs = db.programasByCgId.get(id) ?? [];
    const iesIds = new Set(progs.map((p) => p.cod_institucion));
    const aranceles = progs
      .map((p) => p.arancel_anual_clp)
      .filter((v): v is number => v !== null)
      .sort((a, b) => a - b);

    const arancel_mediana_clp =
      aranceles.length > 0 ? aranceles[Math.floor(aranceles.length / 2)] : null;

    out.push({
      carrera,
      programas_count: progs.length,
      instituciones_count: iesIds.size,
      arancel_mediana_clp,
    });
  }

  return out;
}

export function getSuggestedGenericCompareSets(): SuggestedCompareSet[] {
  const db = getDb();
  const presets = [
    {
      title: "Carreras de alta demanda (U)",
      subtitle: "Medicina vs. Derecho vs. Ing. Civil en Computación",
      ids: [
        "u-medicina",
        "u-derecho",
        "u-ingenieria-civil-en-computacion-e-informatica",
      ],
    },
    {
      title: "Salud, Negocios y Ciencias Sociales",
      subtitle: "Enfermería vs. Ingeniería Comercial vs. Psicología",
      ids: ["u-enfermeria", "u-ingenieria-comercial", "u-psicologia"],
    },
    {
      title: "Rutas técnicas y tecnológicas (CFT / IP)",
      subtitle: "TNS Enfermería vs. TNS Informática vs. Ing. Informática IP",
      ids: [
        "cft-tecnico-en-enfermeria",
        "cft-tecnico-en-computacion-e-informatica",
        "ip-ingenieria-en-computacion-e-informatica",
      ],
    },
  ];

  const out: SuggestedCompareSet[] = [];
  for (const p of presets) {
    const valid = p.ids.filter((id) => db.cgById.has(id));
    if (valid.length >= 2) {
      out.push({
        title: p.title,
        subtitle: p.subtitle,
        codes: valid,
      });
    }
  }
  return out;
}

export function getInformesCatalog(): InformesCatalogo {
  return getDb().informes;
}
