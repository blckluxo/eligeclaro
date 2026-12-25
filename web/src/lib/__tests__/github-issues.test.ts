import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildDataIssueUrl } from "../github-issues.ts";

describe("buildDataIssueUrl", () => {
  it("builds a prefilled GitHub data issue URL with exact YAML template fields", () => {
    const raw = buildDataIssueUrl({
      entityType: "Programa / Sede",
      identifier: "I93S1C8J1V2 — Ingeniería Civil Informática (UCSC, Concepción)",
      titleSuffix: "Ingeniería Civil Informática (UCSC)",
    });

    const url = new URL(raw);
    assert.equal(url.origin, "https://github.com");
    assert.equal(url.pathname, "/blckluxo/eligeclaro/issues/new");
    assert.equal(url.searchParams.get("template"), "data_issue.yml");
    assert.equal(
      url.searchParams.get("title"),
      "[Dato SIES]: Ingeniería Civil Informática (UCSC)"
    );
    assert.equal(url.searchParams.get("entity_type"), "Programa / Sede");
    assert.equal(
      url.searchParams.get("identifier"),
      "I93S1C8J1V2 — Ingeniería Civil Informática (UCSC, Concepción)"
    );
  });

  it("supports accented entity types and preserves UTF-8 encoding", () => {
    const raw = buildDataIssueUrl({
      entityType: "Carrera genérica",
      identifier: "u-medicina — Medicina (Universidad)",
      titleSuffix: "Medicina (Universidad)",
    });

    const url = new URL(raw);
    assert.equal(url.searchParams.get("entity_type"), "Carrera genérica");
    assert.match(raw, /Carrera\+gen%C3%A9rica/);
  });
});
