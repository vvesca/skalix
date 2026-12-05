import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/glass.css";
import App from "./App.svelte";
import { mount } from "svelte";
import { loadCatalog } from "./stores/app.svelte";
import { localeState } from "./stores/locale.svelte";

// Theme must be applied BEFORE mount to avoid a flash of the wrong theme.
const THEME_KEY = "skalix.theme";
const media = window.matchMedia("(prefers-color-scheme: dark)");

function applyTheme(theme: "light" | "dark") {
  document.documentElement.dataset.theme = theme;
}

function storedTheme(): "light" | "dark" | null {
  const v = localStorage.getItem(THEME_KEY);
  return v === "light" || v === "dark" ? v : null;
}

applyTheme(storedTheme() ?? (media.matches ? "dark" : "light"));

// Follow the system preference only while the user has not chosen explicitly.
media.addEventListener("change", (e) => {
  if (!storedTheme()) applyTheme(e.matches ? "dark" : "light");
});

document.documentElement.lang = localeState.current;

mount(App, { target: document.getElementById("app")! });

// Font catalogue loads in the background; UI is interactive instantly.
loadCatalog();