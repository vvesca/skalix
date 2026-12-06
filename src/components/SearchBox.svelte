<script lang="ts">
  import fuzzysort from "fuzzysort";
  import type { FontCard, LangFocus } from "$core/types";
  import {
    appState, setQuery, lockFont, commitQuery, submitAttempt,
    aliasLookup, getFont, randomize, setLangFocus
  } from "../stores/app.svelte";
  import { t } from "../stores/locale.svelte";
  import Icon from "./Icon.svelte";
  import { helpTip } from "../actions/helpTip";

  let inputRef = $state<HTMLInputElement | null>(null);
  let rootRef = $state<HTMLDivElement | null>(null);
  let showDropdown = $state(false);
  let plusOpen = $state(false);
  let suggestions = $state<FontCard[]>([]);
  let active = $state(-1);
  let blurTimer: number | undefined;

  const FOCUS: { value: LangFocus; label: string }[] = [
    { value: "ru", label: "RU" },
    { value: "en", label: "EN" },
    { value: "both", label: "RU+EN" }
  ];

  $effect(() => {
    if (
      appState.layout === "landing" &&
      !appState.query &&
      matchMedia("(pointer: fine)").matches
    ) {
      inputRef?.focus();
    }
  });

  // "+" mini menu: close on outside click / Esc (Esc is owned here first).
  $effect(() => {
    if (!plusOpen) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef && !rootRef.contains(e.target as Node)) plusOpen = false;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") plusOpen = false;
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  });

  const CAT_KEY: Record<string, string> = {
    SERIF: "serif", SANS_SERIF: "sans", DISPLAY: "display",
    MONOSPACE: "mono", HANDWRITING: "handwriting"
  };

  function onInput(e: Event) {
    plusOpen = false;
    const value = (e.target as HTMLInputElement).value;
    setQuery(value);
    active = -1;
    const q = value.trim();
    if (!q) {
      suggestions = [];
      showDropdown = false;
      return;
    }
    // WHOLE database: every matching font, no 6-item cap.
    // The dropdown keeps its look and simply scrolls when the list is long.
    const res = fuzzysort.go(q, appState.catalog, { key: "name" }).map((r) => r.obj);
    const aliasSlug = aliasLookup(q);
    if (aliasSlug) {
      const f = getFont(aliasSlug);
      if (f && !res.some((x) => x.slug === f.slug)) res.unshift(f);
    }
    suggestions = res;
    showDropdown = suggestions.length > 0;
  }

  function scrollActiveIntoView() {
    queueMicrotask(() => {
      document.getElementById(`font-opt-${active}`)?.scrollIntoView({ block: "nearest" });
    });
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.key === "ArrowDown" && showDropdown) {
      e.preventDefault();
      active = (active + 1) % suggestions.length;
      scrollActiveIntoView();
    } else if (e.key === "ArrowUp" && showDropdown) {
      e.preventDefault();
      active = (active - 1 + suggestions.length) % suggestions.length;
      scrollActiveIntoView();
    } else if (e.key === "Enter") {
      if (showDropdown && active >= 0) commitQuery(suggestions[active].name);
      else submitAttempt(); // failed Enter → red border immediately
      showDropdown = false;
      plusOpen = false;
    } else if (e.key === "Escape") {
      if (plusOpen) {
        plusOpen = false;
        e.stopPropagation();
      } else if (showDropdown) {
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

  function togglePlus() {
    plusOpen = !plusOpen;
    if (plusOpen) showDropdown = false;
  }

  function runRandom() {
    plusOpen = false;
    randomize();
  }

  function runSubmit() {
    plusOpen = false;
    lockFont();
  }
</script>

<div class="search-wrapper" bind:this={rootRef}>
  <div
    class="search-main"
    class:valid={appState.validation === "valid"}
    class:invalid={appState.validation === "invalid"}
  >
    <button
      class="plus-btn"
      class:open={plusOpen}
      onclick={togglePlus}
      aria-haspopup="menu"
      aria-expanded={plusOpen}
      aria-label={t("a11y.search_more")}
      use:helpTip={{ title: t("tips.search_more.title"), body: t("tips.search_more.body"), delay: 1500 }}
    ><Icon name="plus" size={20} /></button>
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
      aria-invalid={appState.validation === "invalid"}
    />
    {#if appState.validation === "typing"}
      <span class="search-state"><Icon name="loader" size={16} /></span>
    {/if}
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

  {#if plusOpen}
    <ul class="search-plus__list glass-strong" role="menu" aria-label={t("a11y.search_more")}>
      <li role="none">
        <button role="menuitem" onclick={runRandom} disabled={appState.catalogStatus !== "ready"}>
          <Icon name="dice" size={15} />{t("search.random")}
        </button>
      </li>
      <li role="none">
        <button role="menuitem" onclick={runSubmit} disabled={appState.validation !== "valid"}>
          <Icon name="arrow-right" size={15} />{t("search.submit")}
        </button>
      </li>
    </ul>
  {/if}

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
  }
  /* ONE unified panel. Validation is shown by the BORDER COLOUR only:
     found → #063930; not found → #5E1C20 (after 2.5 s idle or failed Enter). */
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
    border-radius: var(--r-lg);
    padding: 0 10px 0 10px;
    gap: 8px;
    transition:
      border-color var(--t-fast) var(--ease-out),
      box-shadow var(--t-fast) var(--ease-out);
  }
  .search-main.valid { border-color: #063930; box-shadow: 0 0 0 1px #063930; }
  .search-main.invalid { border-color: #5E1C20; box-shadow: 0 0 0 1px #5E1C20; }
  .plus-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 38px;
    height: 38px;
    border-radius: var(--r-pill);
    border: none;
    background: transparent;
    color: var(--muted);
    cursor: pointer;
    flex-shrink: 0;
    transition:
      background var(--t-fast) var(--ease-out),
      color var(--t-fast) var(--ease-out),
      transform var(--t-fast) var(--ease-out);
  }
  .plus-btn:hover { background: var(--field); color: var(--iris); }
  .plus-btn:active { transform: scale(0.94); }
  .plus-btn.open { background: var(--field); color: var(--iris); }
  .plus-btn :global(.icon) { transition: transform var(--t-fast) var(--ease-out); }
  .plus-btn.open :global(.icon) { transform: rotate(45deg); }
  .search-main input {
    flex: 1;
    min-width: 0;
    border: none;
    background: transparent;
    font: 400 19px/1.4 var(--font-ui);
    color: var(--ink);
    outline: none;
  }
  /* No purple outline on focus — the panel stays visually quiet. */
  .search-main input:focus,
  .search-main input:focus-visible { outline: none; }
  .search-main input::placeholder { color: var(--muted); font-weight: 300; }
  .search-state {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    color: var(--muted);
    flex-shrink: 0;
  }
  /* Matching-language focus: INSIDE the bar, right edge, vertically centred. */
  .focus-group {
    display: flex;
    align-items: center;
    gap: 2px;
    flex-shrink: 0;
  }
  .focus-group button {
    padding: 6px 9px;
    border: none;
    border-radius: var(--r-pill);
    background: transparent;
    font: 700 10px/1 var(--font-ui);
    letter-spacing: 0.04em;
    color: var(--muted);
    cursor: pointer;
    transition: background 160ms ease, color 160ms ease;
  }
  .focus-group button:hover { color: var(--ink); }
  .focus-group button.active { background: var(--ink); color: var(--bg); }
  .search-plus__list {
    position: absolute;
    top: calc(100% + 8px);
    left: 0;
    z-index: 35;
    min-width: 250px;
    max-width: 100%;
    padding: 5px;
    margin: 0;
    list-style: none;
    border-radius: var(--r-md);
    box-shadow: var(--shadow-ambient);
    animation: plus-in 220ms var(--ease-out) both;
  }
  @keyframes plus-in {
    from { opacity: 0; transform: translateY(-4px); }
    to { opacity: 1; transform: none; }
  }
  .search-plus__list button {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    text-align: left;
    padding: 10px 12px;
    border-radius: 9px;
    border: none;
    background: transparent;
    color: var(--ink);
    font: 400 13px/1.3 var(--font-ui);
    cursor: pointer;
    transition: background var(--t-fast) var(--ease-out);
  }
  .search-plus__list button:hover:not(:disabled) { background: color-mix(in srgb, var(--iris) 12%, transparent); }
  .search-plus__list button:disabled { opacity: 0.45; cursor: not-allowed; }
  /* Same look as before — now scrollable when the full-DB list is long. */
  .autocomplete {
    position: absolute;
    top: calc(100% + 10px);
    left: 0;
    width: 100%;
    max-height: min(340px, 52vh);
    overflow-y: auto;
    overscroll-behavior: contain;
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
  .font-name { min-width: 0; overflow-wrap: anywhere; }
  .font-category {
    font: 500 10px/1 var(--font-mono);
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--muted);
    flex-shrink: 0;
  }
  @media (max-width: 600px) {
    .search-main { height: 58px; padding: 0 8px; gap: 6px; }
    .search-main input { font-size: 17px; }
    .plus-btn { width: 34px; height: 34px; }
    .focus-group button { padding: 5px 7px; font-size: 9px; }
  }
</style>