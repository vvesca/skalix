import { describe, it, expect } from "vitest";
import {
  buildScale, buildScaleCss, buildScaleTailwind, buildScaleJson, buildScaleMarkdown,
  type ScaleInput
} from "../../core/scale";

const base: ScaleInput = {
  baseSize: 16,
  ratio: 1.25,
  mode: "desktop",
  weights: { display: 700, bridge: 700, subhead: 600, body: 400 },
  families: { display: "Playfair Display", body: "Inter" },
  stacks: {
    display: '"Playfair Display", Georgia, "Times New Roman", serif',
    bridge: '"Playfair Display", Georgia, "Times New Roman", serif',
    subhead: '"Inter", system-ui, -apple-system, "Segoe UI", sans-serif',
    body: '"Inter", system-ui, -apple-system, "Segoe UI", sans-serif'
  },
  available: { display: [400, 700, 900], body: [100, 400, 500, 700] },
  bridgeFont: "display",
  importUrl: "https://fonts.googleapis.com/css2?family=Inter",
  shareUrl: "https://example.com/#s=abc"
};

const at = (rows: ReturnType<typeof buildScale>, step: string) =>
  rows.find((r) => r.step === step)!;

describe("buildScale", () => {
  it("ratio 1.25 base 16 → h1 ≈ 61px", () => {
    expect(at(buildScale(base), "h1").px).toBe(61);
  });

  it("mobile ratio 1.2 produces all 9 rows", () => {
    const rows = buildScale({ ...base, ratio: 1.2, mode: "mobile" });
    expect(rows).toHaveLength(9);
    expect(at(rows, "h1").px).toBe(48);
    expect(at(rows, "body").px).toBe(16);
    expect(at(rows, "caption").px).toBe(11);
  });

  it("rounds px to 0.5 and rem to 3 decimals", () => {
    const rows = buildScale({ ...base, ratio: 1.333 });
    expect(at(rows, "h2").px).toBe(67.5);
    expect(at(rows, "h2").rem).toBe(4.219);
  });

  it("line-height auto clamps display to 1.25", () => {
    expect(at(buildScale(base), "h1").lineHeight).toBe(1.25);
  });

  it("line-height auto clamps text to the 1.4 floor", () => {
    const rows = buildScale({ ...base, baseSize: 40 });
    expect(at(rows, "body").lineHeight).toBe(1.4);
  });

  it("tracking auto covers all five bands", () => {
    const rows = buildScale({ ...base, ratio: 1.333 });
    expect(at(rows, "h1").tracking).toBe(-0.02);   // ≥ 48
    expect(at(rows, "h4").tracking).toBe(-0.01);   // 32–48
    expect(at(rows, "h5").tracking).toBe(0);       // 20–32
    expect(at(rows, "body").tracking).toBe(0.005); // 14–20
    expect(at(rows, "caption").tracking).toBe(0.01); // < 14
  });

  it("snaps a missing 700 to the nearest existing weight (I8)", () => {
    const rows = buildScale({ ...base, available: { display: [400, 600], body: [400] } });
    const h1 = at(rows, "h1");
    expect(h1.weight).toBe(600);
    expect(h1.snaps[0]).toEqual({ requested: 700, actual: 600 });
  });

  it("body stays 400 (I9)", () => {
    expect(at(buildScale(base), "body").weight).toBe(400);
  });

  it("manual line-height and tracking override the auto values", () => {
    const rows = buildScale({ ...base, lineHeight: 1.8, tracking: 0.02 });
    expect(at(rows, "h1").lineHeight).toBe(1.8);
    expect(at(rows, "h1").tracking).toBe(0.02);
  });
});

describe("scale exports", () => {
  it("CSS carries tokens, a fallback stack and a header comment", () => {
    const css = buildScaleCss(base);
    expect(css).toContain("--fs-h1");
    expect(css).toContain("--lh-h1");
    expect(css).toContain("--tracking-h1");
    expect(css).toContain("Georgia");
    expect(css).toContain("/* Skalix scale");
  });

  it("Tailwind fragment is valid JSON", () => {
    const tw = buildScaleTailwind(base).replace(/^\/\/.*\n/, "");
    const parsed = JSON.parse(tw);
    expect(parsed.h1[0]).toBe("3.812rem");
    expect(parsed.h1[1].lineHeight).toBe("1.25");
  });

  it("JSON round-trips input and rows", () => {
    const parsed = JSON.parse(buildScaleJson(base));
    expect(parsed.rows).toHaveLength(9);
    expect(parsed.input.ratio).toBe(1.25);
  });

  it("Markdown carries the table and the #s= link, never user text (I6)", () => {
    const md = buildScaleMarkdown(base);
    expect(md).toContain("| Step | px | rem |");
    expect(md).toContain("#s=abc");
    expect(md).not.toContain("Съешь");
  });
});