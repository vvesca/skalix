export type Category =
  | "SERIF"
  | "SANS_SERIF"
  | "DISPLAY"
  | "MONOSPACE"
  | "HANDWRITING";

export type Tone = "any" | "strict" | "modern" | "premium" | "friendly" | "technical";
export type Scenario = "landing" | "longread" | "dashboard" | "poster";
export type ContrastPreset = "calm" | "balanced" | "contrasty";
export type LangFocus = "ru" | "en" | "both";
export type Role = "accent" | "text";
export type Tier = "perfect" | "fair";
export type BridgeVariant = "accent" | "body";

export interface Snap {
  requested: number;
  actual: number;
}

export interface TierLevelDisplay {
  slug: string;
  font: string;
  weight: number;
  snaps: Snap[];
}
export interface TierLevelBridge {
  slug: string;
  font: string;
  weight: number;
  variant: BridgeVariant;
  alt?: { slug: string; font: string; weight: number; variant: BridgeVariant };
  snaps: Snap[];
}
export interface TierLevelSubhead {
  slug: string;
  font: string;
  weight: number;
  snaps: Snap[];
}
export interface TierLevelBody {
  slug: string;
  font: string;
  weight: 400;
}

export interface TierPlan {
  display: TierLevelDisplay;
  bridge: TierLevelBridge;
  subhead: TierLevelSubhead;
  body: TierLevelBody;
}

export interface Coverage {
  ru_core: number;
  latin_core: number;
  extended: number;
  latin_extended: number;
  italic_ru: number;
  missing: string[];
}

export interface Quality {
  cyrQuality: number;
  latnQuality: number;
  ligatures?: boolean;
}

export interface FontMetrics {
  upm: number;
  xhCyrl: number;
  capCyrl: number;
  xhLatn: number;
  widthClass: number;
  panose: number[];
  rhythm: number;
  kernCyrl: boolean;
  kernLatn: boolean;
  tnum: boolean;
}

export interface FontFlags {
  singleWeight: boolean;
  capsOnly: boolean;
  condensed: boolean;
}

export interface FontCard {
  slug: string;
  name: string;
  category: Category;
  designer?: string;
  license?: string;
  weights: number[];
  italic: boolean;
  variable: boolean;
  flags: FontFlags;
  metrics: FontMetrics;
  quality: Quality;
  coverage: Coverage;
  tags: string[];
  tone: Tone[];
  unicodeRanges: Record<string, string>;
  cssUrl?: string;
  fallbackCssUrl?: string;
  dateAdded?: string;
  popularity?: number;
}

export interface QueryParams {
  scenario: Scenario;
  tone: Tone;
  contrast: ContrastPreset;
  langFocus: LangFocus;
  fullCoverage: boolean;
}

export interface Match {
  rank: number;
  font: string;
  slug: string;
  score: number;
  tier: Tier;
  label_ru: string;
  label_en: string;
  curated: boolean;
  adaptation: boolean;
  reasons_ru: string[];
  reasons_en: string[];
  coverage: Coverage;
  quality: Quality;
  tier_plan: TierPlan;
  css: {
    import: string;
    display: string;
    bridge: string;
    subhead: string;
    body: string;
  };
}