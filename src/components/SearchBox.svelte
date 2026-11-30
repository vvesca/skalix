<script lang="ts">
  import fuzzysort from "fuzzysort";
  import { appState, setQuery, randomize } from "../stores/app.svelte";
  import type { FontCard } from "$core/types";

  let inputRef: HTMLInputElement | null = $state(null);
  let showDropdown = $state(false);
  let suggestions = $state<FontCard[]>([]);

  $effect(() => {
    if (appState.layout === "landing" && !appState.query) inputRef?.focus();
  });

  function onInput(e: Event) {
    const value = (e.target as HTMLInputElement).value;
    setQuery(value);
    
    if (value.length > 0) {
      const results = fuzzysort.go(value, appState.catalog, { key: "name" });
      suggestions = results.map(r => r.obj).slice(0, 5);
      showDropdown = suggestions.length > 0;
    } else {
      showDropdown = false;
    }
  }

  function selectSuggestion(name: string) {
    appState.query = name;
    setQuery(name);
    showDropdown = false;
    inputRef?.focus();
  }

  function handleBlur() {
    // Небольшая задержка, чтобы клик по элементу списка успел сработать
    setTimeout(() => {
      showDropdown = false;
    }, 150);
  }
</script>

<div class="search-wrapper">
  <div class="search" class:locked={appState.layout === "results"}>
    <button class="dice-btn" onclick={randomize} title="Random stack">🎲</button>
    
    <input
      bind:this={inputRef}
      type="text"
      value={appState.query}
      oninput={onInput}
      onblur={handleBlur}
      onfocus={() => { if (suggestions.length > 0) showDropdown = true; }}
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

    <!-- Иконка Сохранить появляется только если есть результаты -->
    {#if appState.layout === "results" && appState.matches.length > 0}
      <button class="save-btn" title="Save results">💾</button>
    {/if}
  </div>

  {#if showDropdown}
    <ul class="autocomplete">
      {#each suggestions as s}
        <li>
          <button onmousedown={() => selectSuggestion(s.name)}>
            <span class="font-name">{s.name}</span>
            <span class="font-category">{s.category.replace('_', ' ')}</span>
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .search-wrapper {
    position: relative;
    width: 100%;
    /* Оставляем 150px от краев на десктопе */
    width: calc(100vw - 300px);
    max-width: 820px;
    margin: 0 auto;
  }

  @media (max-width: 900px) {
    .search-wrapper {
      width: calc(100vw - 32px);
    }
  }

  .search {
    position: relative;
    display: flex;
    align-items: center;
    width: 100%;
    height: 64px;
    background: rgba(20, 26, 40, 0.8);
    border-radius: 20px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    padding: 0 16px;
    gap: 12px;
    z-index: 2;
  }

  /* Двойное анимированное свечение */
  .search::before {
    content: '';
    position: absolute;
    inset: -4px;
    z-index: -1;
    border-radius: 24px;
    background: linear-gradient(90deg, var(--iris), var(--azure), var(--violet), var(--iris));
    background-size: 300% 300%;
    animation: glow 4s linear infinite;
    filter: blur(16px);
    opacity: 0.5;
    transition: opacity 0.3s;
  }
  .search:focus-within::before {
    opacity: 0.8;
    filter: blur(20px);
  }

  @keyframes glow {
    0% { background-position: 0% 50%; }
    50% { background-position: 100% 50%; }
    100% { background-position: 0% 50%; }
  }

  .search input {
    flex: 1;
    border: none;
    background: transparent;
    font: 500 18px/1.4 "Manrope", sans-serif;
    color: var(--ink);
    outline: none;
  }
  .search input::placeholder { color: var(--muted); }
  
  .dice-btn, .save-btn {
    background: transparent;
    border: none;
    font-size: 20px;
    cursor: pointer;
    padding: 8px;
    border-radius: 10px;
    transition: background 0.2s;
  }
  .dice-btn:hover, .save-btn:hover { background: rgba(255, 255, 255, 0.1); }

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
    transition: all 0.2s;
  }
  .search__indicator.valid { background: #10B981; }
  .search__indicator.invalid { background: #F43F5E; }

  .search.locked {
    height: 56px;
  }

  /* Автокомплит */
  .autocomplete {
    position: absolute;
    top: calc(100% + 12px);
    left: 0;
    width: 100%;
    background: rgba(20, 26, 40, 0.95);
    backdrop-filter: blur(20px);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 16px;
    padding: 8px;
    list-style: none;
    margin: 0;
    z-index: 10;
    box-shadow: 0 16px 40px rgba(0, 0, 0, 0.4);
  }

  .autocomplete button {
    display: flex;
    justify-content: space-between;
    width: 100%;
    padding: 12px 16px;
    background: transparent;
    border: none;
    color: var(--ink);
    font: 500 16px/1 "Manrope", sans-serif;
    cursor: pointer;
    border-radius: 10px;
    text-align: left;
    transition: background 0.1s;
  }
  .autocomplete button:hover { background: rgba(110, 86, 207, 0.2); }
  .font-category { color: var(--muted); font-size: 13px; text-transform: capitalize; }
</style>