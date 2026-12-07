<script lang="ts">
  import BackgroundWords from "./components/BackgroundWords.svelte";
  import Header from "./components/Header.svelte";
  import LandingLayout from "./components/LandingLayout.svelte";
  import ResultsLayout from "./components/ResultsLayout.svelte";
  import ArtboardLadder from "./components/ArtboardLadder.svelte";
  import SavedDrawer from "./components/SavedDrawer.svelte";
  import CompareWindow from "./components/CompareWindow.svelte";
  import CriteriaPicker from "./components/CriteriaPicker.svelte";
  import LangDock from "./components/LangDock.svelte";
  import ApiSettings from "./components/ApiSettings.svelte";
  import Toast from "./components/Toast.svelte";
  import { appState, toLanding } from "./stores/app.svelte";
  import { picker } from "./lib/criteria.svelte";
  import { initFocusPull } from "./lib/motion";

  // Every entrance animation in the app also pulls focus (blur -> sharp).
  $effect(() => initFocusPull());

  // Single owner of the body scroll lock (no overlay ever conflicts).
  $effect(() => {
    const lock =
      appState.artboard.open || appState.savedOpen || appState.compareOpen ||
      appState.apiOpen || picker.open;
    document.body.style.overflow = lock ? "hidden" : "";
  });

  // Esc on the results screen returns to the landing page.
  // Overlays (artboard, drawer, compare, export menu, API panel, criteria
  // picker, the open suggestion list) own Esc first.
  $effect(() => {
    if (appState.layout !== "results") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (appState.artboard.open || appState.savedOpen || appState.compareOpen || appState.apiOpen) return;
      if (picker.open) return;
      if (document.querySelector(".copy-menu__list")) return;
      if (document.querySelector(".search-suggest.open")) return;
      toLanding();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
</script>

<div class="app-container">
  <BackgroundWords />
  <Header />
  <main class="main-layout">
    {#if appState.layout === "landing"}
      <LandingLayout />
    {:else}
      <ResultsLayout />
    {/if}
  </main>
  <LangDock />
  <ArtboardLadder />
  <SavedDrawer />
  <CompareWindow />
  <CriteriaPicker />
  <ApiSettings />
  <Toast />
</div>

<style>
  /* Solid charcoal canvas (#131313) — no gradients, no aurora. */
  .app-container { position: relative; min-height: 100vh; background: var(--bg); }
  .main-layout { position: relative; z-index: 10; }
</style>