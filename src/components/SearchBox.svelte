<script lang="ts">
  import fuzzysort from "fuzzysort";
  import { appState, setQuery, randomize, lockFont } from "../stores/app.svelte";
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

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === "Enter" && appState.validation === "valid") {
      lockFont();
      showDropdown = false;
    }
  }

  function selectSuggestion(name: string) {
    appState.query = name;
    setQuery(name);
    showDropdown = false;
    lockFont();
  }
</script>

<div class="search-wrapper">
  <!-- Главная строка (Матовое стекло, standalone) -->
  <div class="search-main">
    <svg class="search-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="11" cy="11" r="8"></circle>
      <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
    </svg>

    <input
      bind:this={inputRef}
      type="text"
      value={appState.query}
      oninput={onInput}
      onkeydown={handleKeydown}
      onblur={() => setTimeout(() => showDropdown = false, 150)}
      onfocus={() => { if (suggestions.length > 0) showDropdown = true; }}
      placeholder={t("search.placeholder")}
      autocomplete="off"
      spellcheck="false"
    />
    
    {#if appState.validation === "valid" && appState.layout === "landing"}
      <button class="search-submit" onclick={lockFont} aria-label="Search">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="5" y1="12" x2="19" y2="12"></line>
          <polyline points="12 5 19 12 12 19"></polyline>
        </svg>
      </button>
    {:else}
      <span class="search__indicator" class:valid={appState.validation === "valid"} class:invalid={appState.validation === "invalid"}>
        {#if appState.validation === "valid"}✓{:else if appState.validation === "invalid"}✗{/if}
      </span>
    {/if}
  </div>

  <!-- Выезжающая панель (Цвета по запросу) -->
  <div class="search-extensions">
    <button class="extension-btn" onclick={randomize}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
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
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  @media (max-width: 900px) { .search-wrapper { width: calc(100vw - 32px); } }

  /* Свечение только вокруг основной строки */
  .search-main {
    position: relative;
    z-index: 10;
    display: flex;
    align-items: center;
    width: 100%;
    height: 64px;
    background: rgba(255, 255, 255, 0.6);
    backdrop-filter: blur(16px) saturate(1.5);
    -webkit-backdrop-filter: blur(16px) saturate(1.5);
    border: 1px solid rgba(255, 255, 255, 0.2);
    border-radius: 24px; /* Полностью скругленный */
    padding: 0 20px;
    gap: 12px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  }
  :global([data-theme="dark"]) .search-main {
    background: rgba(20, 26, 40, 0.7);
    border-color: rgba(255, 255, 255, 0.08);
  }

  .search-main::before {
    content: '';
    position: absolute;
    inset: -4px;
    z-index: -1;
    border-radius: 28px;
    background: linear-gradient(90deg, var(--iris), var(--azure), var(--violet), var(--iris));
    background-size: 300% 300%;
    animation: glow 4s linear infinite;
    filter: blur(16px);
    opacity: 0.5;
    transition: opacity 0.3s;
  }
  .search-main:focus-within::before { opacity: 0.8; filter: blur(20px); }
  @keyframes glow {
    0% { background-position: 0% 50%; }
    50% { background-position: 100% 50%; }
    100% { background-position: 0% 50%; }
  }

  .search-icon { color: var(--muted); flex-shrink: 0; }
  .search-main input {
    flex: 1;
    border: none;
    background: transparent;
    font: 500 20px/1.4 "Manrope", sans-serif;
    color: var(--ink);
    outline: none;
  }
  .search-main input::placeholder { color: var(--muted); }

  /* Кнопка поиска (стрелка) */
  .search-submit {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: var(--iris);
    color: #fff;
    border: none;
    cursor: pointer;
    transition: transform 0.2s;
  }
  .search-submit:hover { transform: scale(1.1); }

  .search__indicator {
    min-width: 24px; height: 24px; border-radius: 50%;
    display: inline-flex; align-items: center; justify-content: center;
    font-size: 13px; font-weight: 700; color: #fff; flex-shrink: 0;
  }
  .search__indicator.valid { background: #10B981; }
  .search__indicator.invalid { background: #F43F5E; }

  /* Выезжающая панель */
  .search-extensions {
    position: relative;
    z-index: 5; /* Ниже, чем у инпута */
    margin-top: -16px; /* Заезжает под инпут */
    padding-top: 24px; /* Опускает контент ниже перекрытия */
    padding-bottom: 8px;
    width: 80%; /* Уже, чем поисковик */
    display: flex;
    justify-content: center;
    border-radius: 0 0 16px 16px;
    
    /* Дефолт для светлой темы */
    background: #C1C4C8;
    color: #000;
  }

  :global([data-theme="dark"]) .search-extensions {
    background: #16171A;
    color: #fff;
  }

  .extension-btn {
    display: flex;
    align-items: center;
    gap: 8px;
    background: transparent;
    border: none;
    color: inherit;
    font: 500 14px "Manrope", sans-serif;
    cursor: pointer;
    padding: 6px 16px;
    border-radius: 8px;
    transition: background 0.2s;
  }
  .extension-btn:hover {
    background: rgba(0, 0, 0, 0.1);
  }
  :global([data-theme="dark"]) .extension-btn:hover {
    background: rgba(255, 255, 255, 0.1);
  }

  .autocomplete {
    position: absolute; top: 64px; left: 0; width: 100%;
    background: var(--surface); backdrop-filter: blur(20px);
    border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 16px;
    padding: 8px; list-style: none; margin: 12px 0 0 0; z-index: 10;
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