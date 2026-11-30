import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/glass.css";
import App from "./App.svelte";
import { mount } from "svelte";
import * as core from "$core/index";
import { loadCatalog } from "./stores/app.svelte";

(window as any).__core = core;

// Монтируем приложение СРАЗУ
mount(App, { target: document.getElementById("app")! });

// База шрифтов грузится в фоне
loadCatalog();