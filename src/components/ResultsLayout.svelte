<script lang="ts">
  import { appState, showMore, refresh } from "$stores/app.svelte";
  import SearchBox from "./SearchBox.svelte";
  import SystemCard from "./SystemCard.svelte";
  import ArtboardLadder from "./ArtboardLadder.svelte";
</script>

<section class="results">
  <aside class="results__left">
    <SearchBox />
    <div class="roles">
      <button class:active={appState.role === "accent"} onclick={() => (appState.role = "accent")}>
        Акцент
      </button>
      <button class:active={appState.role === "text"} onclick={() => (appState.role = "text")}>
        Текст
      </button>
    </div>
    <button class="change" onclick={() => (appState.layout = "landing")}>✕ Сменить шрифт</button>
  </aside>

  <section class="results__right">
    <div class="results__filters">
      <span>Язык подбора:</span>
      <button class:active={appState.langFocus === "ru"} onclick={() => (appState.langFocus = "ru")}>RU</button>
      <button class:active={appState.langFocus === "en"} onclick={() => (appState.langFocus = "en")}>EN</button>
      <button class:active={appState.langFocus === "both"} onclick={() => (appState.langFocus = "both")}>RU+EN</button>
      <button onclick={refresh} aria-label="Refresh">⟳</button>
    </div>

    <div class="results__grid">
      {#each appState.matches as m (m.slug)}
        <SystemCard match={m} />
      {/each}
    </div>

    <button class="more" onclick={showMore}>Показать ещё</button>
  </section>
</section>

{#if appState.currentPlan}
  <ArtboardLadder plan={appState.currentPlan} />
{/if}

<style>
  .results {
    padding-top: 96px;
    max-width: 1440px;
    margin: 0 auto;
    padding: 96px 24px 120px;
    display: grid;
    grid-template-columns: minmax(360px, 420px) 1fr;
    gap: 32px;
  }
  .results__left {
    position: sticky;
    top: 96px;
    height: fit-content;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .roles {
    display: flex;
    gap: 4px;
    padding: 4px;
    border-radius: 12px;
    background: rgba(13, 18, 32, 0.04);
  }
  .roles button {
    flex: 1;
    padding: 10px;
    border-radius: 8px;
    border: none;
    background: transparent;
    font: 600 13px/1 "Manrope", sans-serif;
    color: var(--muted);
    cursor: pointer;
  }
  .roles button.active {
    background: var(--surface);
    color: var(--ink);
    box-shadow: 0 2px 8px rgba(13, 18, 32, 0.06);
  }
  .change {
    background: transparent;
    border: none;
    color: var(--muted);
    cursor: pointer;
    text-align: left;
    font: 500 13px/1 "Manrope", sans-serif;
  }
  .results__filters {
    display: flex;
    gap: 8px;
    align-items: center;
    margin-bottom: 16px;
  }
  .results__filters button {
    padding: 6px 12px;
    border-radius: 8px;
    background: rgba(13, 18, 32, 0.04);
    border: none;
    font: 600 12px/1 "Manrope", sans-serif;
    color: var(--muted);
    cursor: pointer;
  }
  .results__filters button.active {
    background: var(--iris);
    color: #fff;
  }
  .results__grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 16px;
  }
  .more {
    margin-top: 16px;
    padding: 12px 20px;
    border-radius: 12px;
    border: 1px solid rgba(13, 18, 32, 0.08);
    background: var(--surface);
    font: 600 14px/1 "Manrope", sans-serif;
    color: var(--ink);
    cursor: pointer;
  }
  @media (max-width: 1199px) {
    .results {
      grid-template-columns: 1fr;
    }
    .results__left {
      position: static;
    }
  }
</style>