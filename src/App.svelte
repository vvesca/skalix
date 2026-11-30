<script lang="ts">
  import Header from "./components/Header.svelte";
  import LandingLayout from "./components/LandingLayout.svelte";
  import ResultsLayout from "./components/ResultsLayout.svelte";
  import { appState } from "./stores/app.svelte";

  const state = appState;
</script>

<div class="app-container">
  <div class="aurora-bg"></div>
  <Header />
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
      radial-gradient(ellipse at 20% 20%, rgba(110, 86, 207, 0.12) 0%, transparent 60%),
      radial-gradient(ellipse at 80% 40%, rgba(14, 165, 233, 0.10) 0%, transparent 60%),
      radial-gradient(ellipse at 50% 80%, rgba(34, 211, 238, 0.06) 0%, transparent 60%);
    animation: aurora 60s ease infinite alternate;
  }
  @keyframes aurora {
    0% { transform: scale(1) translate(0, 0); }
    100% { transform: scale(1.1) translate(-2%, 2%); }
  }
  main {
    padding-bottom: 80px;
  }
  main.landing {
    padding-top: 0;
  }
  main.results {
    padding-top: 0;
  }
</style>