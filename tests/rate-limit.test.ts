import { describe, it, expect } from "vitest";
import { allowRequest } from "@/lib/rate-limit";

describe("allowRequest", () => {
  it("allows 60 requests in a minute and blocks the next", () => {
    for (let i = 0; i < 60; i += 1) expect(allowRequest("rate-limit-one", 0)).toBe(true);
    expect(allowRequest("rate-limit-one", 59_999)).toBe(false);
    expect(allowRequest("rate-limit-one", 60_000)).toBe(true);
  });

  it("keeps separate IPs separate", () => {
    expect(allowRequest("rate-limit-two", 0)).toBe(true);
    expect(allowRequest("rate-limit-three", 0)).toBe(true);
  });
});
