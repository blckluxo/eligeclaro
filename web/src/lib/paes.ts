import type { ProgramaOferta } from "@/types/sies";
import type { CompareItem } from "@/types/view-models";

export interface PaesScores {
  nem: number | null;
  ranking: number | null;
  lenguaje: number | null;
  m1: number | null;
  m2: number | null;
  historia: number | null;
  ciencias: number | null;
}

export const EMPTY_PAES_SCORES: PaesScores = {
  nem: null,
  ranking: null,
  lenguaje: null,
  m1: null,
  m2: null,
  historia: null,
  ciencias: null,
};

export interface PaesPreset {
  id: string;
  label: string;
  scores: PaesScores;
}

export const PAES_PRESETS: PaesPreset[] = [
  {
    id: "600",
    label: "~600 pts",
    scores: {
      nem: 610,
      ranking: 620,
      lenguaje: 600,
      m1: 590,
      m2: 520,
      historia: 595,
      ciencias: 585,
    },
  },
  {
    id: "720",
    label: "~720 pts",
    scores: {
      nem: 730,
      ranking: 750,
      lenguaje: 715,
      m1: 720,
      m2: 640,
      historia: 700,
      ciencias: 710,
    },
  },
  {
    id: "850",
    label: "~850 pts",
    scores: {
      nem: 860,
      ranking: 890,
      lenguaje: 830,
      m1: 865,
      m2: 780,
      historia: 815,
      ciencias: 840,
    },
  },
];

export interface WeightedPaesResult {
  applicable: boolean;
  ponderado: number | null;
  delta: number | null;
  referenciaTipo: "corte" | "promedio" | null;
  referenciaValor: number | null;
  referenciaAno: number | null;
  status: "above" | "near" | "below" | "no_ref" | "incomplete" | "no_paes";
  electivaUsada: "Historia" | "Ciencias" | null;
  missingFields: string[];
  hasOtros: boolean;
  otrosWeight: number;
}

export interface PaesReferenceInput {
  corte_2026: number | null;
  corte_2025: number | null;
  corte_2024: number | null;
  promedio_paes: number | null;
}

export function hasAnyPaesInput(scores: PaesScores): boolean {
  return Object.values(scores).some((v) => v !== null && v > 0);
}

export function computeWeightedPaes(
  scores: PaesScores,
  ponderaciones: ProgramaOferta["admision"]["ponderaciones"],
  referencia: PaesReferenceInput
): WeightedPaesResult {
  const wNem = ponderaciones.nem ?? 0;
  const wRank = ponderaciones.ranking ?? 0;
  const wLeng = ponderaciones.lenguaje ?? 0;
  const wM1 = ponderaciones.matematicas_1 ?? 0;
  const wM2 = ponderaciones.matematicas_2 ?? 0;
  const wHist = ponderaciones.historia ?? 0;
  const wCienc = ponderaciones.ciencias ?? 0;
  const wOtros = ponderaciones.otros ?? 0;

  const totalAll = wNem + wRank + wLeng + wM1 + wM2 + wHist + wCienc + wOtros;

  const corteRef =
    referencia.corte_2026 ?? referencia.corte_2025 ?? referencia.corte_2024 ?? null;
  const corteAno =
    referencia.corte_2026 !== null
      ? 2026
      : referencia.corte_2025 !== null
        ? 2025
        : referencia.corte_2024 !== null
          ? 2024
          : null;

  const referenciaTipo: "corte" | "promedio" | null =
    corteRef !== null ? "corte" : referencia.promedio_paes !== null ? "promedio" : null;
  const referenciaValor = corteRef ?? referencia.promedio_paes ?? null;
  const referenciaAno =
    corteRef !== null ? corteAno : referencia.promedio_paes !== null ? 2025 : null;

  if (totalAll <= 0) {
    return {
      applicable: false,
      ponderado: null,
      delta: null,
      referenciaTipo,
      referenciaValor,
      referenciaAno,
      status: "no_paes",
      electivaUsada: null,
      missingFields: [],
      hasOtros: false,
      otrosWeight: 0,
    };
  }

  const isElectivePair =
    wHist > 0 &&
    wCienc > 0 &&
    Math.abs(totalAll - Math.min(wHist, wCienc) - 100) <= 1.5;

  const missing: string[] = [];
  let sum = 0;

  const fixedChecks: Array<{
    weight: number;
    score: number | null;
    label: string;
  }> = [
    { weight: wNem, score: scores.nem, label: "NEM" },
    { weight: wRank, score: scores.ranking, label: "Ranking" },
    { weight: wLeng, score: scores.lenguaje, label: "Lectora" },
    { weight: wM1, score: scores.m1, label: "M1" },
    { weight: wM2, score: scores.m2, label: "M2" },
  ];

  for (const item of fixedChecks) {
    if (item.weight > 0) {
      if (item.score === null) {
        missing.push(item.label);
      } else {
        sum += item.score * (item.weight / 100);
      }
    }
  }

  let electivaUsada: "Historia" | "Ciencias" | null = null;

  if (isElectivePair) {
    const hasH = scores.historia !== null;
    const hasC = scores.ciencias !== null;
    if (!hasH && !hasC) {
      missing.push("Historia o Ciencias");
    } else {
      const valH = hasH ? (scores.historia as number) * (wHist / 100) : -1;
      const valC = hasC ? (scores.ciencias as number) * (wCienc / 100) : -1;
      if (valC >= valH) {
        sum += valC;
        electivaUsada = "Ciencias";
      } else {
        sum += valH;
        electivaUsada = "Historia";
      }
    }
  } else {
    if (wHist > 0) {
      if (scores.historia === null) missing.push("Historia");
      else sum += scores.historia * (wHist / 100);
    }
    if (wCienc > 0) {
      if (scores.ciencias === null) missing.push("Ciencias");
      else sum += scores.ciencias * (wCienc / 100);
    }
  }

  if (missing.length > 0) {
    return {
      applicable: true,
      ponderado: null,
      delta: null,
      referenciaTipo,
      referenciaValor,
      referenciaAno,
      status: "incomplete",
      electivaUsada,
      missingFields: missing,
      hasOtros: wOtros > 0,
      otrosWeight: wOtros,
    };
  }

  const ponderado = Math.round(sum * 10) / 10;
  if (referenciaValor === null) {
    return {
      applicable: true,
      ponderado,
      delta: null,
      referenciaTipo: null,
      referenciaValor: null,
      referenciaAno: null,
      status: "no_ref",
      electivaUsada,
      missingFields: [],
      hasOtros: wOtros > 0,
      otrosWeight: wOtros,
    };
  }

  const delta = Math.round((ponderado - referenciaValor) * 10) / 10;
  const status =
    referenciaTipo === "corte"
      ? delta >= 15
        ? "above"
        : delta >= -15
          ? "near"
          : "below"
      : delta >= 20
        ? "above"
        : delta >= -25
          ? "near"
          : "below";

  return {
    applicable: true,
    ponderado,
    delta,
    referenciaTipo,
    referenciaValor,
    referenciaAno,
    status,
    electivaUsada,
    missingFields: [],
    hasOtros: wOtros > 0,
    otrosWeight: wOtros,
  };
}

export type FinancingMode = "completo" | "gratuidad" | "beca_50";

export interface FinancingSummary {
  mode: FinancingMode;
  gratuidadElegible: boolean;
  gratuidadOficial: boolean;
  cubreGratuidad: boolean;
  costoFormalClp: number | null;
  costoSobreduracionClp: number | null;
  costoEstimadoClp: number | null;
  ahorroClp: number | null;
  sobreduracionSem: number;
  mesesSueldo4to: number | null;
}

export function computeFinancingSummary(
  item: CompareItem,
  mode: FinancingMode
): FinancingSummary {
  const acredAnos = item.institucion?.acreditacion.anos ?? 0;
  const acreditada = item.institucion?.acreditacion.acreditada ?? false;
  const oficial = item.institucion?.adscrita_gratuidad;
  const gratuidadOficial = oficial !== null && oficial !== undefined;
  const gratuidadElegible =
    oficial !== null && oficial !== undefined
      ? oficial
      : acreditada && acredAnos >= 4;

  const durFormal = item.programa.duracion_formal_sem;
  const durReal = item.duracion_real_sem ?? durFormal;
  const sobreduracionSem =
    durFormal !== null && durReal !== null
      ? Math.max(0, Math.round((durReal - durFormal) * 10) / 10)
      : 0;

  const arancel = item.programa.arancel_anual_clp;
  const titulacion = item.programa.costo_titulacion_clp ?? 0;

  if (arancel === null || durFormal === null) {
    return {
      mode,
      gratuidadElegible,
      gratuidadOficial,
      cubreGratuidad: false,
      costoFormalClp: null,
      costoSobreduracionClp: null,
      costoEstimadoClp: null,
      ahorroClp: null,
      sobreduracionSem,
      mesesSueldo4to: null,
    };
  }

  const costoFormalClp = Math.round(arancel * (durFormal / 2));
  const costoSobreduracionClp = Math.round(arancel * (sobreduracionSem / 2));
  const fullTotal = costoFormalClp + costoSobreduracionClp + titulacion;

  let costoEstimadoClp = fullTotal;
  let ahorroClp = 0;
  let cubreGratuidad = false;

  if (mode === "gratuidad") {
    if (gratuidadElegible) {
      costoEstimadoClp = costoSobreduracionClp;
      ahorroClp = costoFormalClp + titulacion;
      cubreGratuidad = true;
    }
  } else if (mode === "beca_50") {
    ahorroClp = Math.round(costoFormalClp * 0.5);
    costoEstimadoClp = fullTotal - ahorroClp;
  }

  const mesesSueldo4to =
    item.ingreso_4to_ano_clp && item.ingreso_4to_ano_clp > 0
      ? Math.round((costoEstimadoClp / item.ingreso_4to_ano_clp) * 10) / 10
      : null;

  return {
    mode,
    gratuidadElegible,
    gratuidadOficial,
    cubreGratuidad,
    costoFormalClp,
    costoSobreduracionClp,
    costoEstimadoClp,
    ahorroClp,
    sobreduracionSem,
    mesesSueldo4to,
  };
}
