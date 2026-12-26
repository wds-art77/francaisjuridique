import { describe, expect, it } from "vitest";
import { isSameOrigin } from "@/lib/security/origin";

const req = (headers: Record<string, string>) => new Request("https://example.test/api/tutor", { method: "POST", headers });

describe("same-origin check", () => {
  it("accepts a matching origin", () => {
    expect(isSameOrigin(req({ origin: "https://example.test", host: "example.test" }))).toBe(true);
  });
  it("rejects another site, a missing origin and a malformed origin", () => {
    expect(isSameOrigin(req({ origin: "https://evil.test", host: "example.test" }))).toBe(false);
    expect(isSameOrigin(req({ host: "example.test" }))).toBe(false);
    expect(isSameOrigin(req({ origin: "null", host: "example.test" }))).toBe(false);
  });
});
