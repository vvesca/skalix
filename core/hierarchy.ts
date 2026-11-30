export interface HierarchyStep {
  level: "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "body";
  size: number;
  lineHeight: number;
  tracking: number;
  weight: number;
}

const RATIO_DESKTOP = 1.25;
const RATIO_MOBILE = 1.2;

const LH: Record<string, number> = {
  h1: 1.1,
  h2: 1.15,
  h3: 1.2,
  h4: 1.3,
  h5: 1.4,
  h6: 1.45,
  body: 1.55
};

export function buildHierarchy(
  baseH1: number,
  baseBody: number,
  plan: { display: number; bridge: number; subhead: number; body: number },
  ratio: "desktop" | "mobile" = "desktop"
): HierarchyStep[] {
  const r = ratio === "desktop" ? RATIO_DESKTOP : RATIO_MOBILE;
  const sizes = [baseH1, baseH1 / r, baseH1 / (r * r), baseH1 / (r * r * r), baseH1 / (r * r * r * r), baseH1 / (r * r * r * r * r)];
  const h6 = Math.max(baseBody * 1.05, sizes[5]);
  return [
    { level: "h1", size: baseH1, lineHeight: LH.h1, tracking: -0.01, weight: plan.display },
    { level: "h2", size: sizes[1], lineHeight: LH.h2, tracking: -0.005, weight: plan.display },
    { level: "h3", size: sizes[2], lineHeight: LH.h3, tracking: 0, weight: plan.bridge },
    { level: "h4", size: sizes[3], lineHeight: LH.h4, tracking: 0.005, weight: plan.subhead },
    { level: "h5", size: sizes[4], lineHeight: LH.h5, tracking: 0.01, weight: plan.subhead },
    { level: "h6", size: h6, lineHeight: LH.h6, tracking: 0.02, weight: plan.subhead },
    { level: "body", size: baseBody, lineHeight: LH.body, tracking: 0.005, weight: plan.body }
  ];
}