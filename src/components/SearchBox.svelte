<script lang="ts">
  import fuzzysort from "fuzzysort";
  import { appState, setQuery, randomize } from "../stores/app.svelte";
  import { t } from "../stores/locale.svelte";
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
</script>

<div class="search-wrapper">
  <!-- Главная строка (Матовое стекло) -->
  <div class="search-main">
    <!-- Иконка поиска (SVG) -->
    <svg class="search-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="11" cy="11" r="8"></circle>
      <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
    </svg>

    <input
      bind:this={inputRef}
      type="text"
      value={appState.query}
      oninput={onInput}
      onblur={() => setTimeout(() => showDropdown = false, 150)}
      onfocus={() => { if (suggestions.length > 0) showDropdown = true; }}
      placeholder={t("search.placeholder")}
      autocomplete="off"
      spellcheck="false"
    />
    
    <span class="search__indicator" class:valid={appState.validation === "valid"} class:invalid={appState.validation === "invalid"}>
      {#if appState.validation === "valid"}✓{:else if appState.validation === "invalid"}✗{/if}
    </span>
  </div>

  <!-- Нижняя панель (Цвет #67676C) -->
  <div class="search-extensions">
    <button class="extension-btn" onclick={randomize}>
      <!-- Иконка кубика (SVG) -->
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
        <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor"></circle>
        <circle cx="15.5" cy="8.5" r="1.5" fill="currentColor"></circle>
        <circle cx="8.5" cy="15.5" r="1.5" fill="currentColor"></circle>
        <circle cx="15.5" cy="15.5" r="1.5" fill="currentColor"></circle>
        <circle cx="12" cy="12" r="1.5" fill="currentColor"></circle>
      </svg>
      <span>{t("search.random")}</span>
    </button>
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
    width: calc(100vw - 300px);
    max-width: 820px;
    margin: 0 auto;
    border-radius: 20px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
  }
  @media (max-width: 900px) { .search-wrapper { width: calc(100vw - 32px); } }

  /* Свечение */
  .search-wrapper::before {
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
  .search-wrapper:focus-within::before { opacity: 0.8; filter: blur(20px); }
  @keyframes glow {
    0% { background-position: 0% 50%; }
    50% { background-position: 100% 50%; }
    100% { background-position: 0% 50%; }
  }

  .search-main {
    display: flex;
    align-items: center;
    width: 100%;
    height: 64px;
    background: rgba(255, 255, 255, 0.4); /* Матовое стекло */
    backdrop-filter: blur(16px) saturate(1.5);
    -webkit-backdrop-filter: blur(16px) saturate(1.5);
    border: 1px solid rgba(255, 255, 255, 0.2);
    border-bottom: none;
    border-radius: 20px 20px 0 0;
    padding: 0 20px;
    gap: 12px;
    z-index: 2;
  }
  :global([data-theme="dark"]) .search-main {
    background: rgba(20, 26, 40, 0.6);
    border-color: rgba(255, 255, 255, 0.08);
  }

  .search-icon { color: var(--muted); }
  .search-main input {
    flex: 1;
    border: none;
    background: transparent;
    font: 500 20px/1.4 "Manrope", sans-serif;
    color: var(--ink);
    outline: none;
  }
  .search-main input::placeholder { color: var(--muted); }

  .search-extensions {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 100%;
    height: 40px;
    background: #67676C; /* Заданный цвет */
    border-radius: 0 0 20px 20px;
    z-index: 2;
  }

  .extension-btn {
    display: flex;
    align-items: center;
    gap: 8px;
    background: transparent;
    border: none;
    color: #fff;
    font: 500 14px "Manrope", sans-serif;
    cursor: pointer;
    padding: 6px 16px;
    border-radius: 8px;
    transition: background 0.2s;
  }
  .extension-btn:hover { background: rgba(0, 0, 0, 0.2); }

  .search__indicator {
    min-width: 24px; height: 24px; border-radius: 50%;
    display: inline-flex; align-items: center; justify-content: center;
    font-size: 13px; font-weight: 700; color: #fff;
  }
  .search__indicator.valid { background: #10B981; }
  .search__indicator.invalid { background: #F43F5E; }

  .autocomplete {
    position: absolute; top: calc(100% + 12px); left: 0; width: 100%;
    background: var(--surface); backdrop-filter: blur(20px);
    border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 16px;
    padding: 8px; list-style: none; margin: 0; z-index: 10;
    box-shadow: 0 16px 40px rgba(0, 0, 0, 0.4);
  }
  .autocomplete button {
    display: flex; justify-content: space-between; width: 100%;
    padding: 12px 16px; background: transparent; border: none;
    color: var(--ink); font: 500 16px/1 "Manrope", sans-serif;
    cursor: pointer; border-radius: 10px; text-align: left;
  }
  .autocomplete button:hover { background: rgba(110, 86, 207, 0.2); }
</style>