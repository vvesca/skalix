import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/glass.css";
import App from "./App.svelte";
import { mount } from "svelte";
import { loadCatalog, appState } from "./stores/app.svelte";
import { localeState } from "./stores/locale.svelte";
import { applyTheme, applyThemeSmooth, type Theme } from "./lib/theme";

// Theme must be applied BEFORE mount to avoid a flash of the wrong theme.
const THEME_KEY = "skalix.theme";
const media = window.matchMedia("(prefers-color-scheme: dark)");

function storedTheme(): Theme | null {
  const v = localStorage.getItem(THEME_KEY);
  return v === "light" || v === "dark" ? v : null;
}

applyTheme(storedTheme() ?? (media.matches ? "dark" : "light"));

// Follow the system preference only while the user has not chosen explicitly.
media.addEventListener("change", (e) => {
  if (!storedTheme()) applyThemeSmooth(e.matches ? "dark" : "light");
});

document.documentElement.lang = localeState.current;

mount(App, { target: document.getElementById("app")! });

// Browser Back / Forward mirrors the layout: landing ⇄ results.
// Overlays never survive a history navigation.
window.addEventListener("popstate", () => {
  const view = (history.state as { skalix?: string } | null)?.skalix;
  appState.artboard.open = false;
  appState.savedOpen = false;
  appState.compareOpen = false;
  appState.apiOpen = false;
  appState.layout = view === "results" && appState.locked ? "results" : "landing";
});

// Font catalogue loads in the background; UI is interactive instantly.
loadCatalog();