export const ENGINE_VERSION = "1.0.5";
export const TIER_FORMAT = "H1-H2 / H3 / H4-H6 / body-UI";

export const PERFECT_MIN = 78;
export const FAIR_MIN = 55;

export const FOCUS_GATES = {
  ru: {
    cyrQualityMin: 0.70,
    extendedMin: 0.95,
    italicRuTextRequired: 1.0
  },
  en: {
    latnQualityMin: 0.70,
    latinExtendedMin: 0.95
  },
  both: {}
} as const;

export const X_HEIGHT_TEXT_MIN = 0.44;

export const TEXT_POOL_BREAKPOINTS = {
  balance: 0.06,
  min: 0.06,
  max: 0.30
};

export const CURATED_OVERRIDE_SCORE = 88;

export const SCENARIO_WEIGHTS: Record<
  string,
  { C: number; X: number; H: number; R: number; V: number }
> = {
  landing: { C: 1, X: 1, H: 1, R: 1, V: 1 },
  longread: { C: 0.8, X: 1, H: 1.25, R: 1.35, V: 1 },
  dashboard: { C: 1, X: 1, H: 1, R: 1.3, V: 1.2 },
  poster: { C: 1.4, X: 1.3, H: 0.7, R: 1.2, V: 1 }
};

export const CONTRAST_PRESETS: Record<string, { C: number; H: number }> = {
  calm: { C: 0.6, H: 1.4 },
  balanced: { C: 1, H: 1 },
  contrasty: { C: 1.4, H: 0.6 }
};

export const CLASS_CONTRAST: Record<string, number> = {
  "serif×sans": 1.0,
  "slab×sans": 0.95,
  "display×sans": 0.9,
  "mono×sans": 0.8,
  "mono×serif": 0.8,
  "handwriting×sans": 0.75,
  "sans×sans": 0.55,
  "serif×serif": 0.35,
  "slab×serif": 0.7,
  "display×serif": 0.85,
  "display×display": 0.6
};

export const BASELINE_WEIGHT = 400;
export const DISPLAY_TARGET = 700;
export const SUBHEAD_TARGET = 600;
export const BRIDGE_TARGET = 600;
export const BRIDGE_BODY_TARGET = 700;