<script lang="ts">
  import fuzzysort from "fuzzysort";
  import type { FontCard, LangFocus } from "$core/types";
  import {
    appState, setQuery, lockFont, commitQuery, aliasLookup, getFont, setLangFocus
  } from "../stores/app.svelte";
  import { t } from "../stores/locale.svelte";
  import Icon from "./Icon.svelte";
  import RandomButton from "./RandomButton.svelte";

  let inputRef = $state<HTMLInputElement | null>(null);
  let showDropdown = $state(false);
  let suggestions = $state<FontCard[]>([]);
  let active = $state(-1);
  let blurTimer: number | undefined;

  $effect(() => {
    if (
      appState.layout === "landing" &&
      !appState.query &&
      matchMedia("(pointer: fine)").matches
    ) {
      inputRef?.focus();
    }
  });

  const CAT_KEY: Record<string, string> = {
    SERIF: "serif", SANS_SERIF: "sans", DISPLAY: "display",
    MONOSPACE: "mono", HANDWRITING: "handwriting"
  };

  function onInput(e: Event) {
    const value = (e.target as HTMLInputElement).value;
    setQuery(value);
    active = -1;
    const q = value.trim();
    if (!q) {
      suggestions = [];
      showDropdown = false;
      return;
    }
    const res = fuzzysort.go(q, appState.catalog, { key: "name", limit: 6 }).map((r) => r.obj);
    const aliasSlug = aliasLookup(q);
    if (aliasSlug) {
      const f = getFont(aliasSlug);
      if (f && !res.some((x) => x.slug === f.slug)) res.unshift(f);
    }
    suggestions = res.slice(0, 6);
    showDropdown = suggestions.length > 0;
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.key === "ArrowDown" && showDropdown) {
      e.preventDefault();
      active = (active + 1) % suggestions.length;
    } else if (e.key === "ArrowUp" && showDropdown) {
      e.preventDefault();
      active = (active - 1 + suggestions.length) % suggestions.length;
    } else if (e.key === "Enter") {
      if (showDropdown && active >= 0) commitQuery(suggestions[active].name);
      else if (appState.validation === "valid") lockFont();
      showDropdown = false;
    } else if (e.key === "Escape") {
      showDropdown = false;
    }
  }

  function pick(f: FontCard) {
    commitQuery(f.name);
    showDropdown = false;
  }

  const FOCUS: { value: LangFocus; label: string }[] = [
    { value: "ru", label: "RU" },
    { value: "en", label: "EN" },
    { value: "both", label: "RU+EN" }
  ];
</script>

<div class="search-wrapper">
  <div class="search-main">
    <Icon name="search" size={20} class="search-icon" />
    <input
      bind:this={inputRef}
      type="text"
      value={appState.query}
      oninput={onInput}
      onkeydown={onKeydown}
      onblur={() => { blurTimer = window.setTimeout(() => (showDropdown = false), 130); }}
      onfocus={() => { clearTimeout(blurTimer); if (suggestions.length > 0 && appState.query) showDropdown = true; }}
      placeholder={t("search.placeholder")}
      autocomplete="off"
      spellcheck="false"
      role="combobox"
      aria-expanded={showDropdown}
      aria-controls="font-listbox"
      aria-activedescendant={active >= 0 ? `font-opt-${active}` : undefined}
      aria-label={t("search.placeholder")}
    />
    {#if appState.validation === "valid"}
      <button class="search-submit" onclick={lockFont} aria-label={t("search.submit")}>
        <Icon name="arrow-right" size={16} />
      </button>
    {:else if appState.validation === "typing"}
      <span class="search-state"><Icon name="loader" size={16} /></span>
    {:else if appState.validation === "invalid"}
      <span class="search-state invalid" title={t("search.invalid")}><Icon name="x" size={16} /></span>
    {/if}
  </div>

  <div class="search-extensions">
    <RandomButton />
    <div class="focus-group" role="group" aria-label={t("a11y.focus")}>
      {#each FOCUS as f (f.value)}
        <button
          class:active={appState.langFocus === f.value}
          onclick={() => setLangFocus(f.value)}
          aria-pressed={appState.langFocus === f.value}
        >{f.label}</button>
      {/each}
    </div>
  </div>

  {#if showDropdown}
    <ul class="autocomplete glass-strong" id="font-listbox" role="listbox">
      {#each suggestions as s, i (s.slug)}
        <li>
          <button
            id="font-opt-{i}"
            role="option"
            aria-selected={i === active}
            class:active={i === active}
            onmousedown={(e) => { e.preventDefault(); pick(s); }}
          >
            <span class="font-name">{s.name}</span>
            <span class="font-category">{t(`categories.${CAT_KEY[s.category] ?? "sans"}`)}</span>
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .search-wrapper {
    position: relative;
    width: min(820px, calc(100vw - 32px));
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    align-items: stretch;
  }
  .search-main {
    position: relative;
    z-index: 10;
    display: flex;
    align-items: center;
    width: 100%;
    height: 64px;
    background: var(--search-glass);
    backdrop-filter: blur(22px) saturate(1.3);
    -webkit-backdrop-filter: blur(22px) saturate(1.3);
    border: 1px solid var(--line);
    border-bottom: none;
    border-radius: var(--r-lg) var(--r-lg) 0 0;
    padding: 0 18px;
    gap: 12px;
    transition: border-color 160ms ease;
  }
  .search-main:focus-within { border-color: color-mix(in srgb, var(--iris) 45%, var(--line)); }
  :global(.search-icon) { color: var(--muted); }
  .search-main input {
    flex: 1;
    min-width: 0;
    border: none;
    background: transparent;
    font: 500 19px/1.4 var(--font-ui);
    color: var(--ink);
    outline: none;
  }
  .search-main input::placeholder { color: var(--muted); }
  .search-submit {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    border-radius: var(--r-pill);
    background: var(--iris);
    color: #fff;
    border: none;
    cursor: pointer;
    flex-shrink: 0;
    transition: filter 160ms ease, transform 160ms ease;
  }
  .search-submit:hover { filter: brightness(1.1); }
  .search-submit:active { transform: scale(0.92); }
  .search-state {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    color: var(--muted);
    flex-shrink: 0;
  }
  .search-state.invalid { color: var(--rose); }

  .search-extensions {
    position: relative;
    z-index: 5;
    height: 39px;
    width: 100%;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0 12px 0 18px;
    border-radius: 0 0 var(--r-lg) var(--r-lg);
    background: var(--ext-panel);
    color: var(--ext-ink);
    border: 1px solid var(--line);
    border-top: none;
  }
  .focus-group { display: flex; gap: 2px; }
  .focus-group button {
    padding: 5px 9px;
    border: none;
    border-radius: 8px;
    background: transparent;
    color: inherit;
    opacity: 0.65;
    font: 700 11px/1 var(--font-ui);
    letter-spacing: 0.03em;
    cursor: pointer;
    transition: background 160ms ease, opacity 160ms ease;
  }
  .focus-group button:hover { opacity: 1; }
  .focus-group button.active {
    background: var(--ink);
    color: var(--bg);
    opacity: 1;
  }

  .autocomplete {
    position: absolute;
    top: calc(100% + 10px);
    left: 0;
    width: 100%;
    border-radius: var(--r-md);
    padding: 6px;
    list-style: none;
    margin: 0;
    z-index: 30;
    box-shadow: var(--shadow-ambient);
    animation: drop-in 160ms ease both;
  }
  @keyframes drop-in {
    from { opacity: 0; transform: translateY(-6px); }
    to { opacity: 1; transform: translateY(0); }
  }
  .autocomplete button {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    width: 100%;
    padding: 11px 14px;
    background: transparent;
    border: none;
    color: var(--ink);
    font: 500 15px/1 var(--font-ui);
    cursor: pointer;
    border-radius: 10px;
    text-align: left;
    transition: background 120ms ease;
  }
  .autocomplete button:hover, .autocomplete button.active {
    background: color-mix(in srgb, var(--iris) 12%, transparent);
  }
  .font-category {
    font: 500 10px/1 var(--font-mono);
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--muted);
    flex-shrink: 0;
  }
  @media (max-width: 600px) {
    .search-main { height: 58px; }
    .search-main input { font-size: 17px; }
  }
</style>