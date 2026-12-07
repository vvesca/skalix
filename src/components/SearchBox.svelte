<script lang="ts">
  import fuzzysort from "fuzzysort";
  import type { FontCard, LangFocus } from "$core/types";
  import {
    appState, setQuery, lockFont, commitQuery, submitAttempt,
    aliasLookup, getFont, randomize, setLangFocus
  } from "../stores/app.svelte";
  import { t, tx } from "../stores/locale.svelte";
  import Icon from "./Icon.svelte";
  import { helpTip } from "../actions/helpTip";
  import { picker, openPicker } from "../lib/criteria.svelte";

  let rootRef = $state<HTMLDivElement | null>(null);
  let actionsRef = $state<HTMLDivElement | null>(null);
  let barRef = $state<HTMLDivElement | null>(null);
  let inputRef = $state<HTMLInputElement | null>(null);
  let panelRef = $state<HTMLUListElement | null>(null);

  /* Collapsed = magnifier + shuffle + picker button in ONE row.
     Expanded = the full search bar with the "back" arrow on the left.
     Results screen starts expanded so the locked font stays visible. */
  let expanded = $state(appState.layout === "results");
  let showDropdown = $state(false);
  let suggestions = $state<FontCard[]>([]);
  let active = $state(-1);
  let blurTimer: number | undefined;

  /* Fixed geometry of the teleported suggestion panel. */
  let panelLeft = $state(0);
  let panelTop = $state(0);
  let panelWidth = $state(0);
  let panelHeight = $state(240);

  const FOCUS: { value: LangFocus; label: string }[] = [
    { value: "ru", label: "RU" },
    { value: "en", label: "EN" },
    { value: "both", label: "RU+EN" }
  ];

  const CAT_KEY: Record<string, string> = {
    SERIF: "serif", SANS_SERIF: "sans", DISPLAY: "display",
    MONOSPACE: "mono", HANDWRITING: "handwriting"
  };

  /* The list is teleported to <body>: no ancestor can become a "backdrop root"
     (opacity / filter / forwards-filled animation) and silently kill the blur. */
  function portal(node: HTMLElement) {
    document.body.appendChild(node);
    return {
      destroy() {
        node.remove();
      }
    };
  }

  /* Panel geometry: right under the bar, bottom edge EXACTLY at the level of
     the bottom-left dock. With the soft keyboard open the visual viewport
     is the harder limit. */
  function measurePanel() {
    const bar = barRef;
    if (!bar) return;
    const r = bar.getBoundingClientRect();
    if (r.width === 0) return;
    const vv = window.visualViewport;
    const viewBottom = vv ? vv.offsetTop + vv.height : window.innerHeight;
    const top = r.bottom + 10;
    let limit = viewBottom - 16;
    const dock = document.querySelector<HTMLElement>(".lang-dock");
    if (dock) {
      const dr = dock.getBoundingClientRect();
      if (dr.width > 0 && dr.height > 0) limit = Math.min(limit, dr.top - 10);
    }
    panelLeft = Math.round(r.left);
    panelTop = Math.round(top);
    panelWidth = Math.round(r.width);
    panelHeight = Math.max(96, Math.round(limit - top));
  }

  $effect(() => {
    if (!showDropdown) return;
    measurePanel();
    const update = () => measurePanel();
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    const vv = window.visualViewport;
    vv?.addEventListener("resize", update);
    vv?.addEventListener("scroll", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
      vv?.removeEventListener("resize", update);
      vv?.removeEventListener("scroll", update);
    };
  });

  // Outside tap closes the list — it is no longer a DOM child of the wrapper.
  $effect(() => {
    if (!showDropdown) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (rootRef?.contains(target)) return;
      if (panelRef?.contains(target)) return;
      showDropdown = false;
    };
    window.addEventListener("pointerdown", onDown, true);
    return () => window.removeEventListener("pointerdown", onDown, true);
  });

  // The criteria window owns the screen: no stray autocomplete behind it.
  $effect(() => {
    if (picker.open) showDropdown = false;
  });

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
    // WHOLE database: every matching font, no 6-item cap.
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
      else submitAttempt();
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

  function expand() {
    expanded = true;
    // Focus inside the click gesture — the soft keyboard opens on phones.
    inputRef?.focus();
    requestAnimationFrame(() => inputRef?.focus());
  }

  function collapse() {
    showDropdown = false;
    active = -1;
    inputRef?.blur();
    expanded = false;
  }

  function runRandom() {
    showDropdown = false;
    randomize();
  }

  /* The three buttons morph into the criteria window: we hand over the row
     rectangle so the window grows out of exactly this place. */
  function openCriteria() {
    showDropdown = false;
    const r = (actionsRef ?? rootRef)?.getBoundingClientRect();
    openPicker(r ? { x: r.left, y: r.top, w: r.width, h: r.height } : null);
  }

  $effect(() => () => { if (blurTimer) clearTimeout(blurTimer); });
</script>

<div class="search-wrapper" bind:this={rootRef}>
  <div class="search-shell" class:expanded class:morphed={picker.open}>
    <!-- COLLAPSED: magnifier ("Build stack" on desktop/tablet) · shuffle ·
         criteria picker — one row, exactly on the place of the search bar. -->
    <div
      class="search-actions"
      bind:this={actionsRef}
      role="group"
      aria-label={t("a11y.search_actions")}
      aria-hidden={expanded}
    >
      <button
        class="action-icon action-search glass"
        onclick={expand}
        tabindex={expanded ? -1 : 0}
        aria-label={t("a11y.search_open")}
        aria-expanded={expanded}
        aria-controls="skalix-search-bar"
        use:helpTip={{ title: t("tips.search_open.title"), body: t("tips.search_open.body"), delay: 1500 }}
      >
        <Icon name="search" size={20} />
        <span class="action-label">{tx("Подобрать стек", "Build stack")}</span>
      </button>
      <button
        class="action-icon glass"
        onclick={runRandom}
        tabindex={expanded ? -1 : 0}
        disabled={appState.catalogStatus !== "ready"}
        aria-label={t("a11y.random")}
        use:helpTip={{ title: t("tips.random.title"), body: t("tips.random.body"), delay: 1500 }}
      ><Icon name="shuffle" size={20} /></button>
      <button
        class="action-submit glass"
        onclick={openCriteria}
        tabindex={expanded ? -1 : 0}
        disabled={appState.catalogStatus !== "ready"}
        use:helpTip={{ title: t("tips.search_submit.title"), body: t("tips.search_submit.body"), delay: 1500 }}
      >
        <Icon name="arrow-right" size={16} />
        <span>{t("search.submit")}</span>
      </button>
    </div>

    <!-- EXPANDED: one unified panel. Validation is shown by the BORDER colour
         only: found -> #063930; not found -> #5E1C20. -->
    <div
      id="skalix-search-bar"
      class="search-main"
      class:valid={appState.validation === "valid"}
      class:invalid={appState.validation === "invalid"}
      bind:this={barRef}
      aria-hidden={!expanded}
    >
      <button
        class="back-btn"
        onclick={collapse}
        tabindex={expanded ? 0 : -1}
        aria-label={t("a11y.search_collapse")}
        aria-expanded={expanded}
        aria-controls="skalix-search-bar"
        use:helpTip={{ title: t("tips.search_collapse.title"), body: t("tips.search_collapse.body"), delay: 1500 }}
      ><Icon name="arrow-left" size={20} /></button>
      <input
        bind:this={inputRef}
        type="text"
        value={appState.query}
        tabindex={expanded ? 0 : -1}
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
            tabindex={expanded ? 0 : -1}
            aria-pressed={appState.langFocus === f.value}
          >{f.label}</button>
        {/each}
      </div>
    </div>
  </div>
</div>

<!-- Teleport host: stays in the flow (display:contents), the panel itself is
     moved to <body> so its blur can never be clipped by a backdrop root. -->
<div class="suggest-host">
  <ul
    bind:this={panelRef}
    use:portal
    id="font-listbox"
    class="search-suggest"
    class:open={showDropdown}
    role="listbox"
    aria-hidden={!showDropdown}
    style="left: {panelLeft}px; top: {panelTop}px; width: {panelWidth}px; --suggest-h: {panelHeight}px"
  >
    {#if showDropdown}
      {#each suggestions as s, i (s.slug)}
        <li>
          <button
            id="font-opt-{i}"
            role="option"
            aria-selected={i === active}
            class:active={i === active}
            onpointerdown={(e) => { e.preventDefault(); pick(s); }}
          >
            <span class="font-name">{s.name}</span>
            <span class="font-category">{t(`categories.${CAT_KEY[s.category] ?? "sans"}`)}</span>
          </button>
        </li>
      {/each}
    {/if}
  </ul>
</div>

<style>
  .search-wrapper {
    position: relative;
    width: min(820px, 100%);
    margin: 0 auto;
  }
  /* The shell keeps the bar height in BOTH states — nothing jumps around. */
  .search-shell {
    position: relative;
    width: 100%;
    height: 64px;
    transition:
      opacity 320ms var(--ease-out),
      transform 460ms var(--ease-out),
      filter 420ms var(--ease-out);
  }
  /* The row dissolves into the criteria window. */
  .search-shell.morphed {
    opacity: 0;
    transform: scale(0.96);
    filter: blur(12px);
    pointer-events: none;
  }

  /* ---------- COLLAPSED: three buttons in one row ---------- */
  .search-actions {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    transition:
      opacity 260ms var(--ease-out),
      transform 420ms var(--ease-out),
      filter 380ms var(--ease-out),
      visibility 0s;
  }
  .search-shell.expanded .search-actions {
    opacity: 0;
    transform: scale(0.94);
    filter: blur(10px);
    visibility: hidden;
    pointer-events: none;
    transition:
      opacity 240ms var(--ease-out),
      transform 420ms var(--ease-out),
      filter 380ms var(--ease-out),
      visibility 0s linear 260ms;
  }
  .action-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 9px;
    width: 48px;
    height: 48px;
    flex-shrink: 0;
    border-radius: var(--r-pill);
    color: var(--ink);
    cursor: pointer;
    transition:
      border-color var(--t-fast) var(--ease-out),
      color var(--t-fast) var(--ease-out),
      transform var(--t-fast) var(--ease-out);
  }
  /* Desktop / tablet: the magnifier carries a label. Phone: icon only. */
  .action-search { width: auto; padding: 0 20px; }
  .action-label { font: 500 13px/1 var(--font-ui); white-space: nowrap; }
  .action-icon:hover:not(:disabled) {
    border-color: color-mix(in srgb, var(--iris) 55%, var(--line));
    color: var(--iris);
  }
  .action-icon:active:not(:disabled) { transform: scale(0.94); }
  .action-icon:disabled { opacity: 0.45; cursor: not-allowed; }
  .action-submit {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 48px;
    padding: 0 20px;
    border-radius: var(--r-pill);
    color: var(--ink);
    font: 500 13px/1 var(--font-ui);
    white-space: nowrap;
    cursor: pointer;
    transition:
      border-color var(--t-fast) var(--ease-out),
      color var(--t-fast) var(--ease-out),
      transform var(--t-fast) var(--ease-out);
  }
  .action-submit:hover:not(:disabled) {
    border-color: color-mix(in srgb, var(--iris) 55%, var(--line));
    color: var(--iris);
  }
  .action-submit:active:not(:disabled) { transform: scale(0.98); }
  .action-submit:disabled { opacity: 0.45; cursor: not-allowed; }

  /* ---------- EXPANDED: the bar resolves out of blur ---------- */
  .search-main {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0 10px;
    overflow: hidden;
    background: var(--search-glass);
    backdrop-filter: blur(14px) saturate(1.15);
    -webkit-backdrop-filter: blur(14px) saturate(1.15);
    border: 1px solid var(--line);
    border-radius: var(--r-lg);
    opacity: 0;
    transform: scale(0.9);
    filter: blur(12px);
    pointer-events: none;
    transition:
      opacity 280ms var(--ease-out),
      transform 460ms var(--ease-out),
      filter 420ms var(--ease-out),
      border-color var(--t-fast) var(--ease-out),
      box-shadow var(--t-fast) var(--ease-out);
  }
  .search-shell.expanded .search-main {
    opacity: 1;
    transform: none;
    filter: none;
    pointer-events: auto;
  }
  .search-main.valid { border-color: #063930; box-shadow: 0 0 0 1px #063930; }
  .search-main.invalid { border-color: #5E1C20; box-shadow: 0 0 0 1px #5E1C20; }
  /* "back" arrow sits EXACTLY where the old "+" used to be. */
  .back-btn {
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
  .back-btn:hover { background: var(--field); color: var(--iris); }
  .back-btn:active { transform: scale(0.94); }
  .search-main input {
    flex: 1;
    min-width: 0;
    border: none;
    background: transparent;
    font: 400 19px/1.4 var(--font-ui);
    color: var(--ink);
    outline: none;
  }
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

  /* ---------- SUGGESTIONS (teleported to <body>) ---------- */
  .suggest-host { display: contents; }
  .search-suggest {
    position: fixed;
    z-index: 55;
    margin: 0;
    padding: 6px;
    list-style: none;
    overflow-y: auto;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
    border-radius: var(--r-md);
    border: 1px solid var(--line);
    /* Real matte glass: translucent tint + strong blur, no flat darkening. */
    background: var(--surface);
    backdrop-filter: blur(20px) saturate(1.2);
    -webkit-backdrop-filter: blur(20px) saturate(1.2);
    box-shadow: var(--shadow-ambient);
    max-height: min(340px, var(--suggest-h, 340px));
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transform: translateY(-6px);
    filter: blur(8px);
    transition:
      opacity 220ms var(--ease-out),
      transform 300ms var(--ease-out),
      filter 340ms var(--ease-out),
      visibility 0s linear 300ms;
  }
  .search-suggest.open {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    transform: none;
    filter: none;
    transition:
      opacity 280ms var(--ease-out),
      transform 340ms var(--ease-out),
      filter 380ms var(--ease-out),
      visibility 0s;
  }
  .search-suggest button {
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
  .search-suggest button:hover,
  .search-suggest button.active {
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
  /* Phone: the list is EXACTLY as tall as the space down to the bottom-left
     dock — it never covers it and never stops short of it. */
  @media (pointer: coarse), (max-width: 767px) {
    .search-suggest {
      height: var(--suggest-h, 240px);
      max-height: var(--suggest-h, 240px);
      backdrop-filter: blur(24px) saturate(1.25);
      -webkit-backdrop-filter: blur(24px) saturate(1.25);
    }
  }
  @supports not ((backdrop-filter: blur(16px)) or (-webkit-backdrop-filter: blur(16px))) {
    .search-main { background: var(--glass-solid); }
    .search-suggest { background: var(--glass-strong-solid); }
  }
  @media (max-width: 767px) {
    .search-shell { height: 58px; }
    .search-main { padding: 0 8px; gap: 6px; }
    .search-main input { font-size: 17px; }
    .back-btn { width: 34px; height: 34px; }
    .action-icon { width: 44px; height: 44px; }
    /* Phone: the magnifier stays a pure icon. */
    .action-search { width: 44px; padding: 0; }
    .action-label { display: none; }
    .action-submit { height: 44px; padding: 0 16px; font-size: 12px; }
    .focus-group button { padding: 5px 7px; font-size: 9px; }
  }
  @media (max-width: 360px) {
    .search-actions { gap: 8px; }
    .action-submit { padding: 0 12px; font-size: 11px; }
  }
</style>