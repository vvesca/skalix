import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/glass.css";
import App from "./App.svelte";
import { mount } from "svelte";
import * as core from "$core/index";
import { loadCatalog } from "./stores/app.svelte";

// Привязываем ядро алгоритма к window, чтобы стор мог его использовать
(window as any).__core = core;

// Загружаем каталог шрифтов перед монтированием
loadCatalog().then(() => {
  mount(App, { target: document.getElementById("app")! });
});