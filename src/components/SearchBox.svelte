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
    setTimeout(() => { showDropdown = false; }, 150);
  }
</script>

<div class="search-wrapper">
  <!-- Верхняя часть (Инпут) -->
  <div class="search-main">
    <span class="search__icon">🔍</span>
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
  </div>

  <!-- Нижняя часть (Кубик и Сохранение) - выглядит как продолжение блока -->
  <div class="search-extensions">
    <button class="extension-btn" onclick={randomize} title="Random stack">🎲</button>
    
    {#if appState.layout === "results" && appState.matches.length > 0}
      <div class="divider"></div>
      <button class="extension-btn" title="Save results">💾</button>
    {/if}
  </div>

  <!-- Автокомплит -->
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
    width: calc(100vw - 300px);
    max-width: 820px;
    margin: 0 auto;
    /* Свечение привязано к обертке */
  }

  @media (max-width: 900px) {
    .search-wrapper { width: calc(100vw - 32px); }
  }

  /* Свечение вокруг всего блока */
  .search-wrapper::before {
    content: '';
    position: absolute;
    inset: -4px;
    z-index: -1;
    border-radius: 26px;
    background: linear-gradient(90deg, var(--iris), var(--azure), var(--violet), var(--iris));
    background-size: 300% 300%;
    animation: glow 4s linear infinite;
    filter: blur(16px);
    opacity: 0.5;
    transition: opacity 0.3s;
  }
  .search-wrapper:focus-within::before {
    opacity: 0.8;
    filter: blur(20px);
  }
  @keyframes glow {
    0% { background-position: 0% 50%; }
    50% { background-position: 100% 50%; }
    100% { background-position: 0% 50%; }
  }

  /* Основная строка поиска */
  .search-main {
    display: flex;
    align-items: center;
    width: 100%;
    height: 64px;
    background: rgba(20, 26, 40, 0.85);
    backdrop-filter: blur(20px);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-bottom: none;
    border-radius: 20px 20px 0 0;
    padding: 0 20px;
    gap: 12px;
    position: relative;
    z-index: 2;
  }

  /* Нижняя панель с кубиком */
  .search-extensions {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 16px;
    width: 100%;
    height: 40px;
    background: rgba(15, 20, 30, 0.9);
    backdrop-filter: blur(20px);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-top: none;
    border-radius: 0 0 20px 20px;
    position: relative;
    z-index: 2;
  }

  .extension-btn {
    background: transparent;
    border: none;
    font-size: 18px;
    cursor: pointer;
    padding: 4px 12px;
    border-radius: 8px;
    transition: background 0.2s, transform 0.2s;
  }
  .extension-btn:hover {
    background: rgba(255, 255, 255, 0.1);
    transform: scale(1.1);
  }

  .divider {
    width: 1px;
    height: 16px;
    background: rgba(255, 255, 255, 0.1);
  }

  /* Инпут и иконки */
  .search__icon { font-size: 20px; opacity: 0.5; }
  .search-main input {
    flex: 1;
    border: none;
    background: transparent;
    font: 500 20px/1.4 "Manrope", sans-serif;
    color: var(--ink);
    outline: none;
  }
  .search-main input::placeholder { color: var(--muted); }
  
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
  }
  .autocomplete button:hover { background: rgba(110, 86, 207, 0.2); }
  .font-category { color: var(--muted); font-size: 13px; text-transform: capitalize; }
</style>