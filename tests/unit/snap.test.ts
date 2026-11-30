import { describe, it, expect } from "vitest";
import { snapHeading, pickDisplayWeight } from "../../core/snap";

describe("snapHeading", () => {
  it("Lato 600 → 700", () => {
    expect(snapHeading([100, 300, 400, 700, 900], 600)?.weight).toBe(700);
  });
  it("PT Sans 600 → 700", () => {
    expect(snapHeading([400, 700], 600)?.weight).toBe(700);
  });
  it("returns null if no weights ≥ min", () => {
    expect(snapHeading([400], 600)).toBeNull();
  });
});

describe("pickDisplayWeight", () => {
  it("single weight returns that weight", () => {
    expect(pickDisplayWeight([400]).weight).toBe(400);
  });
  it("targets 700", () => {
    expect(pickDisplayWeight([300, 400, 700, 900]).weight).toBe(700);
  });
});