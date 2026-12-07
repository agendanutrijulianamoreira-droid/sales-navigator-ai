import { describe, expect, test } from "bun:test";
import { readEditorial, reviewIsCurrent, hasCta, appendCta } from "./postEditorial";

describe("Editorial persistence and review safety", () => {
  test("invalid legacy metadata loads safe defaults", () => {
    expect(readEditorial({ versions: [{ body: 123 }] })).toEqual({ altText: "", keywords: "", versions: [], review: null, sourceIds: [] });
  });
  test("changed body invalidates the scientific review", () => {
    const review = { reviewedText: "Texto original", alerts: [], claims: [], sources: [], checkedAt: "2026-12-07T00:00:00Z" };
    expect(reviewIsCurrent(review, "Texto original")).toBe(true);
    expect(reviewIsCurrent(review, "Texto alterado")).toBe(false);
  });
  test("CTA can be detected separately from hashtags", () => {
    expect(hasCta("Dicas de alimentação\n#salve #compartilhe")).toBe(false);
    expect(hasCta(appendCta("Dicas de alimentação"))).toBe(true);
  });
  test("versions and selected sources survive serialization", () => {
    const metadata = { altText: "Prato", keywords: "fibra", sourceIds: ["fonte-1"], review: null, versions: [{ body: "Original", format: "carrossel", date: "2026-12-07", action: "Reescrita" }] };
    expect(readEditorial(JSON.parse(JSON.stringify(metadata)))).toEqual(metadata);
  });
});