import { z } from "zod";
import { ENGINE_VERSION } from "$core/constants";
import type { LangFocus } from "$core/types";

const STORAGE_KEY = "skalix.api";

const settingsSchema = z.object({
  enabled: z.boolean(),
  token: z.string()
});

export interface ApiSettingsState {
  enabled: boolean;
  token: string;
}

export function loadApiSettings(): ApiSettingsState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { enabled: false, token: "" };
    const parsed = settingsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : { enabled: false, token: "" };
  } catch {
    return { enabled: false, token: "" };
  }
}

export function saveApiSettings(s: ApiSettingsState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ enabled: s.enabled, token: s.token }));
  } catch {
    /* storage full / private mode — non-fatal */
  }
}

/** Local agent identifier (no backend exists — the static API is public,
    read-only; the token labels the agent's config, it is not a secret). */
export function generateToken(): string {
  const bytes = new Uint8Array(24);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return "skx_" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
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
    the static Skalix API on its own. */
export function buildAgentConfig(s: ApiSettingsState, focus: LangFocus) {
  return {
    name: "skalix",
    engine_version: ENGINE_VERSION,
    access: s.enabled ? "read" : "disabled",
    token: s.token,
    base_url: apiBaseUrl(),
    lang_focus: focus,
    endpoints: {
      index: "index.json",
      pairs_both: "pairs/{slug}.json",
      pairs_ru: "pairs-ru/{slug}.json",
      pairs_en: "pairs-en/{slug}.json"
    },
    limits: { max_matches_per_response: 10 },
    notes: "Static read-only JSON API. GET requests only; no authentication server. The token is a local agent identifier."
  };
}