import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatCLP,
  formatCLPCompact,
  formatPercent,
  formatSemesters,
  iesTypeLabel,
  normalizeSearch,
} from "../format.ts";

describe("format helpers", () => {
  it("formats CLP values and handles nullish/NaN", () => {
    assert.equal(formatCLP(null), "Sin dato");
    assert.equal(formatCLP(undefined), "Sin dato");
    assert.equal(formatCLP(Number.NaN), "Sin dato");
    assert.match(formatCLP(4500000), /4\.500\.000/);
  });

  it("formats compact CLP values", () => {
    assert.equal(formatCLPCompact(null), "Sin dato");
    assert.equal(formatCLPCompact(2_500_000), "$2,5M");
    assert.equal(formatCLPCompact(2_000_000), "$2M");
    assert.equal(formatCLPCompact(450_000), "$450 mil");
  });

  it("formats percentages and semesters", () => {
    assert.equal(formatPercent(0.845, 1), "84,5%");
    assert.equal(formatPercent(null), "Sin dato");
    assert.equal(formatSemesters(10), "10 sem (5 años)");
    assert.equal(formatSemesters(5), "5 sem (2,5 años)");
  });

  it("maps IES types and normalizes search queries", () => {
    assert.equal(iesTypeLabel("U"), "Universidad");
    assert.equal(iesTypeLabel("IP"), "Instituto Profesional");
    assert.equal(iesTypeLabel("CFT"), "CFT");
    assert.equal(
      normalizeSearch("  Ingeniería Civil en Computación — U. de Chile! "),
      "ingenieria civil en computacion u de chile"
    );
  });
});
