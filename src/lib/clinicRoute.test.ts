// @ts-expect-error bun test runner types are not installed
import { describe, expect, it } from "bun:test";
import { CLINIC_ROUTE_STEPS, getClinicRouteProgress } from "./clinicRoute";

describe("getClinicRouteProgress", () => {
  it("counts only filled answers and points to the first missing question", () => {
    const p = getClinicRouteProgress({ nome: "Juliana", titulo_profissional: "  " });
    expect(p.completed).toBe(1);
    expect(p.done).toBe(false);
    expect(p.next?.key).toBe("titulo_profissional");
  });
  it("is done when every question is answered", () => {
    const full = Object.fromEntries(CLINIC_ROUTE_STEPS.map((s) => [s.key, "x"]));
    const p = getClinicRouteProgress(full);
    expect(p.percent).toBe(100);
    expect(p.done).toBe(true);
  });
});
