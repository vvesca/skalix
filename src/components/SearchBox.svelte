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
      if (showDropdown) {
        // Esc closes the autocomplete first — it must not navigate back.
        showDropdown = false;
        e.stopPropagation();
      }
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
        <Icon name="arrow-right" size={17} />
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
    width: min(820px, 100%);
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
    backdrop-filter: blur(12px) saturate(1.15);
    -webkit-backdrop-filter: blur(12px) saturate(1.15);
    border: 1px solid var(--line);
    border-bottom: none;
    border-radius: var(--r-lg) var(--r-lg) 0 0;
    padding: 0 18px;
    gap: 12px;
    transition: border-color var(--t-fast) var(--ease-out);
  }
  .search-main:focus-within { border-color: color-mix(in srgb, var(--iris) 45%, var(--line)); }
  :global(.search-icon) { color: var(--muted); }
  .search-main input {
    flex: 1;
    min-width: 0;
    border: none;
    background: transparent;
    font: 400 19px/1.4 var(--font-ui);
    color: var(--ink);
    outline: none;
  }
  .search-main input::placeholder { color: var(--muted); font-weight: 300; }
  .search-submit {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border-radius: var(--r-pill);
    background: var(--iris);
    color: #fff;
    border: none;
    cursor: pointer;
    flex-shrink: 0;
    transition: filter var(--t-fast) var(--ease-out), transform var(--t-fast) var(--ease-out);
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
    backdrop-filter: blur(10px) saturate(1.15);
    -webkit-backdrop-filter: blur(10px) saturate(1.15);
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
    font: 500 11px/1 var(--font-ui);
    letter-spacing: 0.03em;
    cursor: pointer;
    transition: background var(--t-fast) var(--ease-out), opacity var(--t-fast) var(--ease-out);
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
    animation: drop-in 260ms var(--ease-out) both;
  }
  @keyframes drop-in {
    from { opacity: 0; transform: translateY(-6px); }
    to { opacity: 1; transform: none; }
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
    font: 400 15px/1 var(--font-ui);
    cursor: pointer;
    border-radius: 10px;
    text-align: left;
    transition: background var(--t-fast) var(--ease-out);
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