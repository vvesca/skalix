<script lang="ts">
  import type { Match } from "$core/types";
  import { appState } from "$stores/app.svelte";
  import CopyMenu from "./CopyMenu.svelte";

  // Исправление для Svelte 5 ($props вместо export let)
  let { match }: { match: Match } = $props();

  function openArtboard() {
    appState.currentPlan = match.tier_plan;
    appState.artboardOpen = true;
  }
</script>

<article class="card">
  <header class="card__header">
    <div class="card__title">
      <h3>{match.tier_plan.display.font} × {match.tier_plan.body.font}</h3>
      <span class="badge" class:perfect={match.tier === "perfect"} class:fair={match.tier === "fair"}>{match.label_en}</span>
    </div>
    <div class="card__score">{match.score}</div>
  </header>
  <ul class="card__reasons">
    {#each match.reasons_en.slice(0, 3) as reason}
      <li>{reason}</li>
    {/each}
  </ul>
  <footer class="card__actions">
    <button onclick={openArtboard}>Preview</button>
    <button>Compare</button>
    <CopyMenu {match} />
  </footer>
</article>

<style>
  .card {
    padding: 16px;
    border-radius: 16px;
    background: var(--surface);
    border: 1px solid rgba(13, 18, 32, 0.06);
    box-shadow: 0 4px 16px rgba(13, 18, 32, 0.04);
    transition: transform 160ms ease;
  }
  .card:hover { transform: translateY(-2px); }
  .card__header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
  }
  .card__title {
    display: flex;
    gap: 8px;
    align-items: center;
  }
  .card__title h3 {
    font-family: "Manrope", sans-serif;
    font-size: 16px;
    font-weight: 600;
    margin: 0;
  }
  .badge {
    padding: 2px 8px;
    border-radius: 999px;
    font: 600 11px/1 "Manrope", sans-serif;
  }
  .badge.perfect { background: rgba(16, 185, 129, 0.15); color: #047857; }
  .badge.fair { background: rgba(245, 158, 11, 0.15); color: #92400e; }
  .card__score {
    font: 700 18px/1 "Unbounded", sans-serif;
    color: var(--iris);
  }
  .card__reasons {
    margin: 0 0 12px 0;
    padding-left: 18px;
    font: 400 13px/1.5 "Manrope", sans-serif;
    color: var(--muted);
  }
  .card__actions {
    display: flex;
    gap: 8px;
  }
  .card__actions button {
    padding: 8px 12px;
    border-radius: 8px;
    border: 1px solid rgba(13, 18, 32, 0.08);
    background: transparent;
    font: 500 12px/1 "Manrope", sans-serif;
    color: var(--ink);
    cursor: pointer;
  }
</style>