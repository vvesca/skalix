import { describe, it, expect } from "vitest";
import { contrastRatio, wcagBadge } from "../../core/contrast";

describe("contrastRatio", () => {
  it("black on white = 21", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 0);
  });
  it("same color = 1", () => {
    expect(contrastRatio("#0D1220", "#0D1220")).toBeCloseTo(1, 2);
  });
  it("badge AAA for high contrast", () => {
    expect(wcagBadge(contrastRatio("#000000", "#ffffff"))).toBe("AAA");
  });
});