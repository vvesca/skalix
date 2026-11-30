<script lang="ts">
  import LandingLayout from "./components/LandingLayout.svelte";
  import ResultsLayout from "./components/ResultsLayout.svelte";
  import Wordmark from "./components/Wordmark.svelte";
  import LangSwitch from "./components/LangSwitch.svelte";
  import { appState } from "./stores/app.svelte";

  const state = appState;
</script>

<div class="app-container">
  <div class="aurora-bg"></div>
  
  <!-- Плавающие элементы вместо шапки -->
  <div class="floating-top">
    <div class="floating-top__center"><Wordmark /></div>
    <div class="floating-top__right"><LangSwitch /></div>
  </div>

  <main class:landing={state.layout === "landing"} class:results={state.layout === "results"}>
    {#if state.layout === "landing"}
      <LandingLayout />
    {:else}
      <ResultsLayout />
    {/if}
  </main>
</div>

<style>
  .app-container {
    position: relative;
    min-height: 100vh;
    overflow: hidden;
  }
  .aurora-bg {
    position: fixed;
    inset: 0;
    z-index: -1;
    background: var(--bg);
    background-image: 
      radial-gradient(ellipse at 20% 20%, rgba(110, 86, 207, 0.15) 0%, transparent 60%),
      radial-gradient(ellipse at 80% 40%, rgba(14, 165, 233, 0.12) 0%, transparent 60%),
      radial-gradient(ellipse at 50% 80%, rgba(34, 211, 238, 0.08) 0%, transparent 60%);
    animation: aurora 60s ease infinite alternate;
  }
  @keyframes aurora {
    0% { transform: scale(1) translate(0, 0); }
    100% { transform: scale(1.1) translate(-2%, 2%); }
  }
  
  .floating-top {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 80px;
    pointer-events: none;
    z-index: 40;
  }
  .floating-top__center {
    position: absolute;
    left: 50%;
    top: 24px;
    transform: translateX(-50%);
    pointer-events: auto;
  }
  .floating-top__right {
    position: absolute;
    right: 24px;
    top: 24px;
    pointer-events: auto;
  }

  main {
    padding-bottom: 80px;
  }
</style>