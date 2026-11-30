import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/glass.css";
import App from "./App.svelte";
import { mount } from "svelte";
import { loadCatalog } from "./stores/app.svelte";

// Инициализация темы
const savedTheme = localStorage.getItem("skalix.theme");
if (savedTheme === "light" || savedTheme === "dark") {
  document.documentElement.dataset.theme = savedTheme;
} else {
  const isDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.dataset.theme = isDark ? "dark" : "light";
}

// Загружаем каталог и монтируем приложение
loadCatalog().then(() => {
  mount(App, { target: document.getElementById("app")! });
});