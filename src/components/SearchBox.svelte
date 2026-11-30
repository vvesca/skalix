<script lang="ts">
  import { appState, setQuery } from "$stores/app.svelte";

  let inputRef: HTMLInputElement | null = $state(null);

  $effect(() => {
    if (appState.layout === "landing") inputRef?.focus();
  });

  function onInput(e: Event) {
    const value = (e.target as HTMLInputElement).value;
    setQuery(value);
  }
</script>

<div class="search" class:locked={appState.layout === "results"}>
  <span class="search__icon" aria-hidden="true">🔍</span>
  <input
    bind:this={inputRef}
    type="text"
    value={appState.query}
    oninput={onInput}
    placeholder="Type a font name…"
    aria-label="Font name"
    autocomplete="off"
    spellcheck="false"
  />
  <span
    class="search__indicator"
    class:valid={appState.validation === "valid"}
    class:invalid={appState.validation === "invalid"}
    aria-live="polite"
    aria-label={appState.validation === "valid"
      ? "Font found"
      : appState.validation === "invalid"
        ? "Font not found"
        : ""}
  >
    {#if appState.validation === "valid"}✓{:else if appState.validation === "invalid"}✗{/if}
  </span>
</div>

<style>
  .search {
    position: relative;
    display: flex;
    align-items: center;
    width: 100%;
    height: 64px;
    background: var(--surface);
    border-radius: 20px;
    border: 1px solid rgba(13, 18, 32, 0.08);
    padding: 0 16px;
    gap: 12px;
    box-shadow: 0 8px 32px rgba(13, 18, 32, 0.08);
  }
  .search__icon { font-size: 18px; }
  .search input {
    flex: 1;
    border: none;
    background: transparent;
    font: 500 18px/1.4 "Manrope", sans-serif;
    color: var(--ink);
    outline: none;
  }
  .search__indicator {
    min-width: 24px;
    height: 24px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 13px;
    font-weight: 700;
    color: #fff;
  }
  .search__indicator.valid { background: #10B981; }
  .search__indicator.invalid { background: #F43F5E; }
  .search.locked { height: 48px; border-radius: 12px; }
</style>