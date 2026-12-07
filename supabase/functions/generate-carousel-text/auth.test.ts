import { describe, expect, test } from "bun:test";
import { authenticatedUserId } from "./auth";

describe("Carousel generation session validation", () => {
  test("missing bearer token is rejected before verification", async () => {
    let calls = 0;
    const client = { auth: { getClaims: async () => { calls++; return { data: null, error: null }; } } };
    expect(await authenticatedUserId(new Request("https://example.test"), client)).toBeNull();
    expect(calls).toBe(0);
  });
  test("verified professional session is accepted", async () => {
    let verifiedToken = "";
    const client = { auth: { getClaims: async (token: string) => { verifiedToken = token; return { data: { claims: { sub: "professional-id", role: "authenticated" } }, error: null }; } } };
    expect(await authenticatedUserId(new Request("https://example.test", { headers: { Authorization: "Bearer valid-test-token" } }), client)).toBe("professional-id");
    expect(verifiedToken).toBe("valid-test-token");
  });
  test("invalid signature and anonymous claims cannot generate", async () => {
    const request = new Request("https://example.test", { headers: { Authorization: "Bearer invalid-test-token" } });
    expect(await authenticatedUserId(request, { auth: { getClaims: async () => ({ data: null, error: new Error("invalid signature") }) } })).toBeNull();
    expect(await authenticatedUserId(request, { auth: { getClaims: async () => ({ data: { claims: { sub: "anonymous", role: "anon" } }, error: null }) } })).toBeNull();
  });
  test("verification failure remains closed", async () => {
    expect(await authenticatedUserId(new Request("https://example.test", { headers: { Authorization: "Bearer test-token" } }), { auth: { getClaims: async () => { throw new Error("unavailable"); } } })).toBeNull();
  });
});