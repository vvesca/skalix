<script lang="ts">
  import BackgroundWords from "./components/BackgroundWords.svelte";
  import Header from "./components/Header.svelte";
  import LandingLayout from "./components/LandingLayout.svelte";
  import ResultsLayout from "./components/ResultsLayout.svelte";
  import ArtboardLadder from "./components/ArtboardLadder.svelte";
  import SavedDrawer from "./components/SavedDrawer.svelte";
  import Toast from "./components/Toast.svelte";
  import { appState } from "./stores/app.svelte";

  // Single owner of the body scroll lock (artboard + drawer never conflict).
  $effect(() => {
    const lock = appState.artboard.open || appState.savedOpen;
    document.body.style.overflow = lock ? "hidden" : "";
  });
</script>

<div class="app-container">
  <div class="aurora" aria-hidden="true">
    <span class="aurora__a"></span>
    <span class="aurora__b"></span>
  </div>
  <BackgroundWords />
  <Header />

  <main class="main-layout">
    {#if appState.layout === "landing"}
      <LandingLayout />
    {:else}
      <ResultsLayout />
    {/if}
  </main>

  <ArtboardLadder />
  <SavedDrawer />
  <Toast />
</div>

<style>
  .app-container { position: relative; min-height: 100vh; }
  .main-layout { position: relative; z-index: 10; }

  .aurora {
    position: fixed;
    inset: 0;
    z-index: 0;
    overflow: hidden;
    pointer-events: none;
  }
  .aurora span { position: absolute; border-radius: 50%; }
  .aurora__a {
    width: 70vmax;
    height: 70vmax;
    left: -22vmax;
    top: -26vmax;
    background: radial-gradient(closest-side, color-mix(in srgb, var(--iris) 12%, transparent), transparent 70%);
    animation: drift-a 46s ease-in-out infinite alternate;
  }
  .aurora__b {
    width: 60vmax;
    height: 60vmax;
    right: -18vmax;
    bottom: -22vmax;
    background: radial-gradient(closest-side, color-mix(in srgb, var(--azure) 10%, transparent), transparent 70%);
    animation: drift-b 52s ease-in-out infinite alternate;
  }
  @keyframes drift-a { to { transform: translate(9vmax, 7vmax); } }
  @keyframes drift-b { to { transform: translate(-8vmax, -6vmax); } }
  @media (prefers-reduced-motion: reduce) {
    .aurora span { animation: none; }
  }
</style>