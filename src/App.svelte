<script lang="ts">
  import Header from "./components/Header.svelte";
  import LandingLayout from "./components/LandingLayout.svelte";
  import ResultsLayout from "./components/ResultsLayout.svelte";
  import { appState } from "./stores/app.svelte";

  const state = appState;
</script>

<Header />

<main class:landing={state.layout === "landing"} class:results={state.layout === "results"}>
  {#if state.layout === "landing"}
    <LandingLayout />
  {:else}
    <ResultsLayout />
  {/if}
</main>