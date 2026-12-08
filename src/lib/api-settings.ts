import { z } from "zod";
import { ENGINE_VERSION } from "$core/constants";
import type { LangFocus } from "$core/types";

const STORAGE_KEY = "skalix.api";

/* The agent token is gone: the API is a set of public static JSON files, so
   there is nothing that could validate a token. Older stored objects that
   still carry `token` parse fine — zod strips the unknown key. */
const settingsSchema = z.object({
  enabled: z.boolean()
});

export interface ApiSettingsState {
  enabled: boolean;
}

export function loadApiSettings(): ApiSettingsState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { enabled: false };
    const parsed = settingsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? { enabled: parsed.data.enabled } : { enabled: false };
  } catch {
    return { enabled: false };
  }
}

export function saveApiSettings(s: ApiSettingsState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ enabled: s.enabled }));
  } catch {
    /* storage full / private mode — non-fatal */
  }
}

export function apiBaseUrl(): string {
  return `${location.origin}${import.meta.env.BASE_URL}data/api/v1/`;
}

export const API_ENDPOINTS = [
  "index.json",
  "pairs/{slug}.json",
  "pairs-ru/{slug}.json",
  "pairs-en/{slug}.json"
] as const;

/** JSON config the user hands to their AI agent so the agent can call
    the static Skalix API on its own. No credentials: the files are public. */
export function buildAgentConfig(s: ApiSettingsState, focus: LangFocus) {
  return {
    name: "skalix",
    engine_version: ENGINE_VERSION,
    access: s.enabled ? "read" : "disabled",
    base_url: apiBaseUrl(),
    lang_focus: focus,
    endpoints: {
      index: "index.json",
      pairs_both: "pairs/{slug}.json",
      pairs_ru: "pairs-ru/{slug}.json",
      pairs_en: "pairs-en/{slug}.json"
    },
    limits: { max_matches_per_response: 10 },
    notes: "Static read-only JSON API. GET requests only; public files, no authentication and no token required."
  };
}