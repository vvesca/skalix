<script lang="ts">
  import fuzzysort from "fuzzysort";
  import type { FontCard, LangFocus } from "$core/types";
  import {
    appState, setQuery, commitQuery, submitAttempt,
    aliasLookup, getFont, randomize, setLangFocus, toLanding
  } from "../stores/app.svelte";
  import { t, tx } from "../stores/locale.svelte";
  import Icon from "./Icon.svelte";
  import { helpTip } from "../actions/helpTip";
  import { picker, openPicker } from "../lib/criteria.svelte";
  import { S, tune, run, clamp, SPRING } from "../lib/motion";

  let rootRef = $state<HTMLDivElement | null>(null);
  let shellRef = $state<HTMLDivElement | null>(null);
  let actionsRef = $state<HTMLDivElement | null>(null);
  let magRef = $state<HTMLButtonElement | null>(null);
  let barRef = $state<HTMLDivElement | null>(null);
  let inputRef = $state<HTMLInputElement | null>(null);
  let panelRef = $state<HTMLUListElement | null>(null);
  let plusBtnRef = $state<HTMLButtonElement | null>(null);
  let plusRef = $state<HTMLDivElement | null>(null);

  /* Results screen: the bar is always open, the arrow means "back",
     validation colours are OFF — green/red belong to the typing stage only. */
  let isResults = $derived(appState.layout === "results");

  let expanded = $state(appState.layout === "results");
  let showDropdown = $state(false);
  let plusOpen = $state(false);
  let suggestions = $state<FontCard[]>([]);
  let active = $state(-1);
  let blurTimer: number | undefined;

  let panelLeft = $state(0);
  let panelTop = $state(0);
  let panelWidth = $state(0);
  let panelHeight = $state(240);
  let plusLeft = $state(0);
  let plusTop = $state(0);

  /* Command button: W leads, H lands later, P is the press squash. */
  const W = S(180, SPRING.open[0], SPRING.open[1]);
  const H = S(48, SPRING.height[0], SPRING.height[1]);
  const P = S(1, SPRING.press[0], SPRING.press[1]);
  let collapsedW = 180;
  let collapsedH = 48;
  let openW = 820;
  let openH = 64;
  let inited = false;

  const anim = run([W, H, P], paint);

  function paint() {
    const el = barRef;
    if (el) {
      const span = Math.max(1, openW - collapsedW);
      const open = clamp((W.x - collapsedW) / span, 0, 1);
      const h = H.x;
      el.style.width = `${W.x}px`;
      el.style.height = `${h}px`;
      el.style.borderRadius = `${(h / 2) * (1 - open) + 20 * open}px`;
      el.style.transform = `translate(-50%, -50%) scale(${P.x})`;
    }
    if (magRef) magRef.style.transform = `scale(${P.x})`;
  }

  function measure() {
    const shell = shellRef;
    if (!shell) return;
    const r = shell.getBoundingClientRect();
    openW = Math.max(160, r.width);
    openH = r.height;
    if (!expanded && magRef) {
      const m = magRef.getBoundingClientRect();
      if (m.width > 0) { collapsedW = m.width; collapsedH = m.height; }
    }
  }

  $effect(() => {
    if (!shellRef || !barRef || !magRef) return;
    const isOpen = expanded;
    measure();
    if (!inited) {
      inited = true;
      W.x = W.t = isOpen ? openW : collapsedW;
      H.x = H.t = isOpen ? openH : collapsedH;
      paint();
    }
    if (isOpen) {
      tune(W, SPRING.open[0], SPRING.open[1]);
      tune(H, SPRING.height[0], SPRING.height[1]);
      W.t = openW; H.t = openH;
    } else {
      tune(W, SPRING.close[0] * 0.72, SPRING.close[1] * 0.66);
      tune(H, SPRING.close[0], SPRING.close[1]);
      W.t = collapsedW; H.t = collapsedH;
    }
    anim.wake();
  });

  $effect(() => {
    const onResize = () => {
      measure();
      W.t = expanded ? openW : collapsedW;
      H.t = expanded ? openH : collapsedH;
      anim.wake();
      if (plusOpen) measurePlus();
    };
    window.addEventListener("resize", onResize);
    return () => { window.removeEventListener("resize", onResize); anim.stop(); };
  });

  function press(down: boolean) {
    P.t = down ? 0.97 : 1;
    anim.wake();
  }

  const FOCUS: { value: LangFocus; label: string }[] = [
    { value: "ru", label: "RU" },
    { value: "en", label: "EN" },
    { value: "both", label: "RU+EN" }
  ];

  const CAT_KEY: Record<string, string> = {
    SERIF: "serif", SANS_SERIF: "sans", DISPLAY: "display",
    MONOSPACE: "mono", HANDWRITING: "handwriting"
  };

  /* Both floating layers live in <body>: the bar clips its content, and no
     ancestor may become a backdrop root and kill the blur. */
  function portal(node: HTMLElement) {
    document.body.appendChild(node);
    return { destroy() { node.remove(); } };
  }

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

  const PLUS_W = 236;
  function measurePlus() {
    const b = plusBtnRef;
    if (!b) return;
    const r = b.getBoundingClientRect();
    plusLeft = Math.round(Math.max(12, Math.min(r.right - PLUS_W, window.innerWidth - PLUS_W - 12)));
    plusTop = Math.round(r.bottom + 8);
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

  $effect(() => {
    if (!plusOpen) return;
    measurePlus();
    const update = () => measurePlus();
    window.addEventListener("scroll", update, true);
    return () => window.removeEventListener("scroll", update, true);
  });

  // Outside tap closes the floating layers, then folds an empty field back.
  $effect(() => {
    if (!showDropdown && !expanded && !plusOpen) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      const inRoot = rootRef?.contains(target);
      const inPanel = panelRef?.contains(target);
      const inPlus = plusRef?.contains(target);
      if (inPlus) return;
      if (plusOpen && !inRoot) plusOpen = false;
      if (inRoot || inPanel) return;
      showDropdown = false;
      if (expanded && !isResults && !appState.query.trim()) collapse();
    };
    window.addEventListener("pointerdown", onDown, true);
    return () => window.removeEventListener("pointerdown", onDown, true);
  });

  $effect(() => { if (picker.open) { showDropdown = false; plusOpen = false; } });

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
      if (plusOpen) {
        plusOpen = false;
        e.stopPropagation();
        return;
      }
      if (showDropdown) {
        showDropdown = false;
        e.stopPropagation();
        return;
      }
      // On the results screen Esc keeps its global meaning (back to landing).
      if (isResults) return;
      e.stopPropagation();
      collapse();
    }
  }

  function pick(f: FontCard) {
    commitQuery(f.name);
    showDropdown = false;
  }

  function expand() {
    expanded = true;
    inputRef?.focus();
    requestAnimationFrame(() => inputRef?.focus());
  }

  function collapse() {
    showDropdown = false;
    plusOpen = false;
    active = -1;
    inputRef?.blur();
    expanded = false;
    press(false);
  }

  function backOrCollapse() {
    if (isResults) {
      showDropdown = false;
      plusOpen = false;
      toLanding();
      return;
    }
    collapse();
  }

  function togglePlus() {
    plusOpen = !plusOpen;
    if (plusOpen) {
      showDropdown = false;
      measurePlus();
    }
  }

  function runRandom() {
    showDropdown = false;
    plusOpen = false;
    randomize();
  }

  function openCriteria() {
    showDropdown = false;
    plusOpen = false;
    const r = (actionsRef ?? rootRef)?.getBoundingClientRect();
    openPicker(r ? { x: r.left, y: r.top, w: r.width, h: r.height } : null);
  }

  $effect(() => () => { if (blurTimer) clearTimeout(blurTimer); });
</script>

<div class="search-wrapper" bind:this={rootRef}>
  <div class="search-shell" bind:this={shellRef} class:expanded class:morphed={picker.open}>
    <div
      class="search-actions"
      bind:this={actionsRef}
      role="group"
      aria-label={t("a11y.search_actions")}
      aria-hidden={expanded}
    >
      <button
        class="action-icon glass"
        onclick={runRandom}
        tabindex={expanded ? -1 : 0}
        disabled={appState.catalogStatus !== "ready"}
        aria-label={t("a11y.random")}
        use:helpTip={{ title: t("tips.random.title"), body: t("tips.random.body"), delay: 1500 }}
      ><Icon name="shuffle" size={20} /></button>
      <button
        bind:this={magRef}
        class="action-icon action-search glass"
        onclick={expand}
        onpointerdown={() => press(true)}
        onpointerup={() => press(false)}
        onpointerleave={() => press(false)}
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

    <!-- Validation outline lives ONLY on the typing stage (landing). -->
    <div
      id="skalix-search-bar"
      class="search-main"
      class:valid={!isResults && expanded && appState.validation === "valid"}
      class:invalid={!isResults && expanded && appState.validation === "invalid"}
      bind:this={barRef}
      aria-hidden={!expanded}
    >
      <div class="bar-inner">
        <button
          class="back-btn"
          onclick={backOrCollapse}
          tabindex={expanded ? 0 : -1}
          aria-label={isResults ? tx("Вернуться к поиску", "Back to search") : t("a11y.search_collapse")}
          aria-expanded={expanded}
          aria-controls="skalix-search-bar"
          use:helpTip={{
            title: isResults ? t("tips.wordmark.title") : t("tips.search_collapse.title"),
            body: isResults ? t("tips.wordmark.body") : t("tips.search_collapse.body"),
            delay: 1500
          }}
        ><Icon name="arrow-left" size={20} /></button>
        <input
          bind:this={inputRef}
          type="text"
          value={appState.query}
          tabindex={expanded ? 0 : -1}
          oninput={onInput}
          onkeydown={onKeydown}
          onblur={(e) => {
            const to = e.relatedTarget as Node | null;
            if (to && (rootRef?.contains(to) || plusRef?.contains(to))) return;
            blurTimer = window.setTimeout(() => {
              showDropdown = false;
              if (!isResults && !appState.query.trim() && !plusOpen) collapse();
            }, 130);
          }}
          onfocus={() => { clearTimeout(blurTimer); if (suggestions.length > 0 && appState.query) showDropdown = true; }}
          placeholder={t("search.placeholder")}
          autocomplete="off"
          spellcheck="false"
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls="font-listbox"
          aria-activedescendant={active >= 0 ? `font-opt-${active}` : undefined}
          aria-label={t("search.placeholder")}
          aria-invalid={!isResults && appState.validation === "invalid"}
        />
        {#if !isResults && appState.validation === "typing"}
          <span class="search-state"><Icon name="loader" size={16} /></span>
        {/if}
        <button
          bind:this={plusBtnRef}
          class="plus-btn"
          class:open={plusOpen}
          onclick={togglePlus}
          tabindex={expanded ? 0 : -1}
          aria-haspopup="menu"
          aria-expanded={plusOpen}
          aria-label={tx("Настройки подбора", "Matching options")}
        ><Icon name="plus" size={20} /></button>
      </div>
    </div>
  </div>
</div>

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

<div class="suggest-host">
  <div
    bind:this={plusRef}
    use:portal
    class="plus-menu glass-strong"
    class:open={plusOpen}
    role="menu"
    aria-hidden={!plusOpen}
    aria-label={tx("Настройки подбора", "Matching options")}
    style="left: {plusLeft}px; top: {plusTop}px"
  >
    {#if plusOpen}
      <span class="plus-menu__label">{tx("Язык подбора", "Matching language")}</span>
      <div class="segmented" role="group" aria-label={t("a11y.focus")}>
        {#each FOCUS as f (f.value)}
          <button
            class:active={appState.langFocus === f.value}
            onclick={() => setLangFocus(f.value)}
            aria-pressed={appState.langFocus === f.value}
          >{f.label}</button>
        {/each}
      </div>
      <button
        class="plus-menu__item"
        role="menuitem"
        onclick={runRandom}
        disabled={appState.catalogStatus !== "ready"}
      >
        <Icon name="shuffle" size={16} />
        <span>{t("search.random")}</span>
      </button>
    {/if}
  </div>
</div>

<style>
  .search-wrapper {
    position: relative;
    width: min(820px, 100%);
    margin: 0 auto;
  }
  .search-shell {
    position: relative;
    width: 100%;
    height: 64px;
    transition: opacity 260ms var(--ease-out), transform 420ms var(--ease-out);
  }
  .search-shell.morphed { opacity: 0; transform: scale(0.97); pointer-events: none; }

  .search-actions {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    transition:
      opacity var(--ms-swap) var(--ms-swap-ease),
      filter var(--ms-swap) var(--ms-swap-ease),
      transform 320ms var(--ms-dock-ease),
      visibility 0s;
  }
  .search-shell.expanded .search-actions {
    opacity: 0;
    filter: blur(4px);
    transform: scale(0.97);
    visibility: hidden;
    pointer-events: none;
    transition:
      opacity var(--ms-swap) var(--ms-swap-ease),
      filter var(--ms-swap) var(--ms-swap-ease),
      transform 320ms var(--ms-dock-ease),
      visibility 0s linear 180ms;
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
      background var(--t-fast) var(--ease-out);
  }
  .action-search { width: auto; padding: 0 20px; }
  .action-label { font: 500 13px/1 var(--font-ui); white-space: nowrap; }
  .action-icon:hover:not(:disabled) {
    border-color: color-mix(in srgb, var(--iris) 55%, var(--line));
    color: var(--iris);
  }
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

  .search-main {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 180px;
    height: 48px;
    transform: translate(-50%, -50%);
    overflow: hidden;
    background: var(--search-glass);
    backdrop-filter: blur(14px) saturate(1.15);
    -webkit-backdrop-filter: blur(14px) saturate(1.15);
    border: 1px solid var(--line);
    border-radius: var(--r-pill);
    opacity: 0;
    pointer-events: none;
    transition:
      border-color var(--t-fast) var(--ease-out),
      box-shadow var(--t-fast) var(--ease-out);
  }
  .search-shell.expanded .search-main { opacity: 1; pointer-events: auto; }
  .search-main.valid { border-color: #063930; box-shadow: 0 0 0 1px #063930; }
  .search-main.invalid { border-color: #5E1C20; box-shadow: 0 0 0 1px #5E1C20; }
  .bar-inner {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    height: 100%;
    padding: 0 10px;
    opacity: 0;
    filter: blur(4px);
    transition:
      opacity var(--ms-swap) var(--ms-swap-ease),
      filter var(--ms-swap) var(--ms-swap-ease);
  }
  .search-shell.expanded .bar-inner {
    opacity: 1;
    filter: none;
    transition:
      opacity var(--ms-swap) var(--ms-swap-ease) 60ms,
      filter var(--ms-swap) var(--ms-swap-ease) 60ms;
  }
  .back-btn,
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
  .back-btn:hover, .plus-btn:hover { background: var(--field); color: var(--iris); }
  .back-btn:active, .plus-btn:active { transform: scale(0.94); }
  .plus-btn.open { background: var(--field); color: var(--iris); }
  .plus-btn :global(.icon) { transition: transform var(--t-fast) var(--ease-out); }
  .plus-btn.open :global(.icon) { transform: rotate(45deg); }
  .bar-inner input {
    flex: 1;
    min-width: 0;
    border: none;
    background: transparent;
    font: 400 19px/1.4 var(--font-ui);
    color: var(--ink);
    outline: none;
  }
  .bar-inner input:focus,
  .bar-inner input:focus-visible { outline: none; }
  .bar-inner input::placeholder { color: var(--muted); font-weight: 300; }
  .search-state {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    color: var(--muted);
    flex-shrink: 0;
  }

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
    background: var(--surface);
    backdrop-filter: blur(20px) saturate(1.2);
    -webkit-backdrop-filter: blur(20px) saturate(1.2);
    box-shadow: var(--shadow-ambient);
    max-height: min(340px, var(--suggest-h, 340px));
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transform: translateY(-6px) scale(0.99);
    transform-origin: top center;
    transition:
      opacity var(--ms-swap) var(--ms-swap-ease),
      transform 280ms var(--ms-dock-ease),
      visibility 0s linear 280ms;
  }
  .search-suggest.open {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    transform: none;
    transition:
      opacity var(--ms-swap) var(--ms-swap-ease) 40ms,
      transform 320ms var(--ms-dock-ease),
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
  .search-suggest button.active { background: color-mix(in srgb, var(--iris) 12%, transparent); }
  .font-name { min-width: 0; overflow-wrap: anywhere; }
  .font-category {
    font: 500 10px/1 var(--font-mono);
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--muted);
    flex-shrink: 0;
  }

  /* "+" menu: language focus + random, teleported next to the bar. */
  .plus-menu {
    position: fixed;
    z-index: 56;
    width: 236px;
    padding: 12px;
    border-radius: var(--r-md);
    box-shadow: var(--shadow-ambient);
    display: flex;
    flex-direction: column;
    gap: 10px;
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transform: translateY(-6px) scale(0.98);
    transform-origin: top right;
    transition:
      opacity var(--ms-swap) var(--ms-swap-ease),
      transform 260ms var(--ms-dock-ease),
      visibility 0s linear 260ms;
  }
  .plus-menu.open {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    transform: none;
    transition:
      opacity var(--ms-swap) var(--ms-swap-ease),
      transform 280ms var(--ms-dock-ease),
      visibility 0s;
  }
  .plus-menu__label {
    font: 500 9px/1 var(--font-mono);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .segmented {
    display: flex;
    gap: 2px;
    padding: 2px;
    border-radius: var(--r-pill);
    background: var(--field);
    border: 1px solid var(--line);
  }
  .segmented button {
    flex: 1 1 auto;
    padding: 8px 6px;
    border: none;
    border-radius: var(--r-pill);
    background: transparent;
    font: 700 10px/1 var(--font-ui);
    letter-spacing: 0.04em;
    color: var(--muted);
    cursor: pointer;
    transition: background var(--t-fast) var(--ease-out), color var(--t-fast) var(--ease-out);
  }
  .segmented button:hover { color: var(--ink); }
  .segmented button.active { background: var(--ink); color: var(--bg); }
  .plus-menu__item {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 10px 12px;
    border-radius: 10px;
    border: none;
    background: transparent;
    color: var(--ink);
    font: 500 13px/1.2 var(--font-ui);
    text-align: left;
    cursor: pointer;
    transition: background var(--t-fast) var(--ease-out), color var(--t-fast) var(--ease-out);
  }
  .plus-menu__item:hover:not(:disabled) {
    background: color-mix(in srgb, var(--iris) 12%, transparent);
    color: var(--iris);
  }
  .plus-menu__item:disabled { opacity: 0.45; cursor: not-allowed; }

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
    .bar-inner { padding: 0 8px; gap: 6px; }
    .bar-inner input { font-size: 17px; }
    .back-btn, .plus-btn { width: 34px; height: 34px; }
    .action-icon { width: 44px; height: 44px; }
    .action-search { width: 44px; padding: 0; }
    .action-label { display: none; }
    .action-submit { height: 44px; padding: 0 16px; font-size: 12px; }
  }
  @media (max-width: 360px) {
    .search-actions { gap: 8px; }
    .action-submit { padding: 0 12px; font-size: 11px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .search-actions, .bar-inner, .search-suggest, .plus-menu { transition: none; }
    .search-actions, .bar-inner { filter: none; }
  }
</style>