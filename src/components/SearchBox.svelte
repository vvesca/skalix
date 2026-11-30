<script lang="ts">
  import { appState, setQuery } from "../stores/app.svelte";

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
    border: 1px solid rgba(255, 255, 255, 0.1);
    padding: 0 20px;
    gap: 16px;
    box-shadow: 0 12px 40px rgba(0, 0, 0, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.1);
    backdrop-filter: blur(16px) saturate(1.4);
    transition: border-color 0.2s, box-shadow 0.2s;
  }
  .search:focus-within {
    border-color: var(--iris);
    box-shadow: 0 12px 40px rgba(110, 86, 207, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.1);
  }
  .search__icon { font-size: 20px; opacity: 0.5; }
  .search input {
    flex: 1;
    border: none;
    background: transparent;
    font: 500 20px/1.4 "Manrope", sans-serif;
    color: var(--ink);
    outline: none;
  }
  .search input::placeholder { color: var(--muted); }
  .search__indicator {
    min-width: 28px;
    height: 28px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
    font-weight: 700;
    color: #fff;
    transition: all 0.2s;
  }
  .search__indicator.valid { background: #10B981; }
  .search__indicator.invalid { background: #F43F5E; }
  .search.locked { 
    height: 52px; 
    border-radius: 12px;
    padding: 0 16px;
  }
  .search.locked input { font-size: 16px; }
</style>