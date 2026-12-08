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
  let triggerRef = $state<HTMLButtonElement | null>(null);
  let menuRef = $state<HTMLDivElement | null>(null);

  let isResults = $derived(appState.layout === "results");

  let coarse = $state(matchMedia("(max-width: 767px)").matches);
  $effect(() => {
    const mq = matchMedia("(max-width: 767px)");
    const on = () => (coarse = mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  });

  let expanded = $state(appState.layout === "results");
  let showDropdown = $state(false);
  let plusOpen = $state(false);
  let suggestions = $state<FontCard[]>([]);
  let active = $state(-1);
  let blurTimer: number | undefined;

  /* VERDICT is resolved locally, on every keystroke, straight from the
     catalogue. Green is instant; red still waits for a pause or a failed
     Enter, so a half-typed name never flashes red (I17). */
  let verdict = $state<"idle" | "typing" | "valid" | "invalid">("idle");
  let found = $state<FontCard | null>(null);
  let editing = $state(false);
  let verdictTimer: number | undefined;
  let seeded = false;

  let showValidation = $derived(expanded && (!isResults || editing));
  let showSend = $derived(expanded && editing && verdict === "valid");

  let panelLeft = $state(0);
  let panelTop = $state(0);
  let panelWidth = $state(0);
  let panelHeight = $state(240);
  let menuLeft = $state(0);
  let menuTop = $state(0);

  /* SUGGESTION TAP GUARD
     The list used to commit on pointerdown, which on a phone fires the instant
     a finger lands — a scroll gesture picked a font before it could move, and
     preventDefault killed the scroll outright. Now touch keeps its native
     panning (no preventDefault, touch-action: pan-y) and a row is chosen only
     on pointerup that stayed put: under 10px of travel, under 700ms, and with
     the list's scrollTop unchanged. The browser's own pointercancel on scroll
     clears the guard as a second net. Mouse still prevents default on down so
     the input never loses focus mid-click. */
  let tapGuard: {
    id: number; x: number; y: number; t: number; scroll: number; moved: boolean;
  } | null = null;

  const TAP_SLOP = 10;
  const TAP_MS = 700;

  function suggestDown(e: PointerEvent) {
    if (e.pointerType === "mouse") e.preventDefault();
    tapGuard = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      t: performance.now(),
      scroll: panelRef?.scrollTop ?? 0,
      moved: false
    };
  }

  function suggestMove(e: PointerEvent) {
    const g = tapGuard;
    if (!g || e.pointerId !== g.id) return;
    if (Math.abs(e.clientX - g.x) > TAP_SLOP || Math.abs(e.clientY - g.y) > TAP_SLOP) g.moved = true;
  }

  function suggestUp(e: PointerEvent, f: FontCard) {
    const g = tapGuard;
    tapGuard = null;
    if (!g || e.pointerId !== g.id || g.moved) return;
    if (performance.now() - g.t > TAP_MS) return;
    if ((panelRef?.scrollTop ?? 0) !== g.scroll) return;
    if (Math.abs(e.clientX - g.x) > TAP_SLOP || Math.abs(e.clientY - g.y) > TAP_SLOP) return;
    pick(f);
  }

  function suggestCancel() {
    tapGuard = null;
  }

  const W = S(180, SPRING.open[0], SPRING.open[1]);
  const H = S(48, SPRING.height[0], SPRING.height[1]);
  const P = S(1, SPRING.press[0], SPRING.press[1]);
  let collapsedW = 180;
  let collapsedH = 48;
  let openW = 820;
  let openH = 64;
  let inited = false;

  const anim = run([W, H, P], paint);

  const activeLang = $derived(FOCUS.find((f) => f.value === appState.langFocus)?.label ?? "RU");

  function resolveFont(q: string): FontCard | null {
    const s = q.trim();
    if (!s) return null;
    const alias = aliasLookup(s);
    if (alias) {
      const f = getFont(alias);
      if (f) return f;
    }
    const lower = s.toLowerCase();
    for (const f of appState.catalog) if (f.name.toLowerCase() === lower) return f;
    const best = fuzzysort.go(s, appState.catalog, { key: "name", limit: 1 })[0];
    return best && best.score > -30 ? best.obj : null;
  }

  function judge(value: string) {
    if (verdictTimer) { clearTimeout(verdictTimer); verdictTimer = undefined; }
    const q = value.trim();
    if (!q) {
      found = null;
      verdict = "idle";
      return;
    }
    const f = resolveFont(q);
    found = f;
    if (f) {
      verdict = "valid";
      return;
    }
    verdict = "typing";
    verdictTimer = window.setTimeout(() => {
      verdict = "invalid";
      verdictTimer = undefined;
    }, 2500);
  }

  function clearVerdict() {
    if (verdictTimer) { clearTimeout(verdictTimer); verdictTimer = undefined; }
    verdict = "idle";
    found = null;
    editing = false;
  }

  /* Seed once, so a query carried over from the results screen already reads
     as found when the bar is opened on the landing page. */
  $effect(() => {
    if (seeded || appState.catalogStatus !== "ready") return;
    seeded = true;
    const q = appState.query;
    if (!q.trim()) return;
    const f = resolveFont(q);
    found = f;
    verdict = f ? "valid" : "idle";
  });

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

  /* offsetWidth / offsetHeight ignore the entrance transform, so the bar never
     freezes at a scaled-down width. */
  function measure() {
    const shell = shellRef;
    if (!shell) return;
    openW = Math.max(160, shell.offsetWidth);
    openH = shell.offsetHeight || 64;
    if (!expanded && magRef) {
      const w = magRef.offsetWidth;
      const h = magRef.offsetHeight;
      if (w > 0) { collapsedW = w; collapsedH = h; }
    }
  }

  function retarget() {
    measure();
    W.t = expanded ? openW : collapsedW;
    H.t = expanded ? openH : collapsedH;
    anim.wake();
  }

  $effect(() => {
    if (!shellRef || !barRef || !magRef) return;
    const isOpen = expanded;
    const isCoarse = coarse;
    void isCoarse;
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
      retarget();
      if (plusOpen) measureMenu();
    };
    window.addEventListener("resize", onResize);
    void document.fonts?.ready.then(onResize);
    return () => { window.removeEventListener("resize", onResize); anim.stop(); };
  });

  $effect(() => { if (showSend) plusOpen = false; });

  function press(down: boolean) {
    P.t = down ? 0.97 : 1;
    anim.wake();
  }

  const FOCUS: { value: LangFocus; label: string }[] = [
    { value: "ru", label: "RU" },
    { value: "en", label: "EN" },
    { value: "both", label: "RU+EN" }
  ];

  function langName(v: LangFocus): string {
    return v === "ru" ? tx("Кириллица", "Cyrillic") : v === "en" ? tx("Латиница", "Latin") : tx("Оба языка", "Both languages");
  }

  const CAT_KEY: Record<string, string> = {
    SERIF: "serif", SANS_SERIF: "sans", DISPLAY: "display",
    MONOSPACE: "mono", HANDWRITING: "handwriting"
  };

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

  function measureMenu() {
    const b = triggerRef;
    if (!b) return;
    const w = coarse ? 236 : 176;
    const r = b.getBoundingClientRect();
    menuLeft = Math.round(Math.max(12, Math.min(r.right - w, window.innerWidth - w - 12)));
    menuTop = Math.round(r.bottom + 8);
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
    measureMenu();
    const update = () => measureMenu();
    window.addEventListener("scroll", update, true);
    return () => window.removeEventListener("scroll", update, true);
  });

  $effect(() => {
    if (!showDropdown && !expanded && !plusOpen) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      const inRoot = rootRef?.contains(target);
      const inPanel = panelRef?.contains(target);
      const inMenu = menuRef?.contains(target);
      if (inMenu) return;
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
    editing = true;
    judge(value);
    active = -1;
    const q = value.trim();
    if (!q) {
      suggestions = [];
      showDropdown = false;
      return;
    }
    const res = fuzzysort.go(q, appState.catalog, { key: "name" }).map((r) => r.obj);
    if (found && !res.some((x) => x.slug === found!.slug)) res.unshift(found);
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
      if (showDropdown && active >= 0) {
        pick(suggestions[active]);
      } else if (found) {
        submitTyped();
      } else {
        if (verdictTimer) { clearTimeout(verdictTimer); verdictTimer = undefined; }
        verdict = "invalid";
        submitAttempt();
      }
      showDropdown = false;
    } else if (e.key === "Escape") {
      if (plusOpen) { plusOpen = false; e.stopPropagation(); return; }
      if (showDropdown) { showDropdown = false; e.stopPropagation(); return; }
      if (isResults) return;
      e.stopPropagation();
      collapse();
    }
  }

  function pick(f: FontCard) {
    clearVerdict();
    commitQuery(f.name);
    showDropdown = false;
  }

  function submitTyped() {
    const f = found ?? resolveFont(appState.query);
    if (!f) return;
    clearVerdict();
    plusOpen = false;
    showDropdown = false;
    commitQuery(f.name);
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

  function toggleMenu() {
    plusOpen = !plusOpen;
    if (plusOpen) {
      showDropdown = false;
      measureMenu();
    }
  }

  function chooseLang(v: LangFocus) {
    setLangFocus(v);
    plusOpen = false;
  }

  function runRandom() {
    showDropdown = false;
    plusOpen = false;
    clearVerdict();
    randomize();
  }

  function openCriteria() {
    showDropdown = false;
    plusOpen = false;
    const r = (actionsRef ?? rootRef)?.getBoundingClientRect();
    openPicker(r ? { x: r.left, y: r.top, w: r.width, h: r.height } : null);
  }

  $effect(() => () => {
    if (blurTimer) clearTimeout(blurTimer);
    if (verdictTimer) clearTimeout(verdictTimer);
  });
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

    <div
      id="skalix-search-bar"
      class="search-main"
      class:valid={showValidation && verdict === "valid"}
      class:invalid={showValidation && verdict === "invalid"}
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
            if (to && (rootRef?.contains(to) || panelRef?.contains(to) || menuRef?.contains(to))) return;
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
          aria-invalid={showValidation && verdict === "invalid"}
        />
        {#if showValidation && verdict === "typing"}
          <span class="search-state"><Icon name="loader" size={16} /></span>
        {/if}

        {#if coarse}
          {#if showSend}
            <button
              class="send-btn"
              onclick={submitTyped}
              tabindex={expanded ? 0 : -1}
              aria-label={tx("Подобрать стек для этого шрифта", "Build a stack for this font")}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 12h16" />
                <path d="m13 6 6 6-6 6" />
              </svg>
            </button>
          {:else}
            <button
              bind:this={triggerRef}
              class="plus-btn"
              class:open={plusOpen}
              onclick={toggleMenu}
              tabindex={expanded ? 0 : -1}
              aria-haspopup="menu"
              aria-expanded={plusOpen}
              aria-label={tx("Настройки подбора", "Matching options")}
            ><Icon name="plus" size={20} /></button>
          {/if}
        {:else}
          <button
            bind:this={triggerRef}
            class="lang-chip"
            class:open={plusOpen}
            onclick={toggleMenu}
            tabindex={expanded ? 0 : -1}
            aria-haspopup="menu"
            aria-expanded={plusOpen}
            aria-label="{t('a11y.focus')}: {activeLang}"
          >{activeLang}</button>
          {#if showSend}
            <button
              class="send-btn"
              onclick={submitTyped}
              tabindex={expanded ? 0 : -1}
              aria-label={tx("Подобрать стек для этого шрифта", "Build a stack for this font")}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 12h16" />
                <path d="m13 6 6 6-6 6" />
              </svg>
            </button>
          {:else}
            <button
              class="bar-random"
              onclick={runRandom}
              tabindex={expanded ? 0 : -1}
              disabled={appState.catalogStatus !== "ready"}
              aria-label={t("a11y.random")}
              use:helpTip={{ title: t("tips.random.title"), body: t("tips.random.body"), delay: 1500 }}
            ><Icon name="shuffle" size={18} /></button>
          {/if}
        {/if}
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
            onpointerdown={suggestDown}
            onpointermove={suggestMove}
            onpointerup={(e) => suggestUp(e, s)}
            onpointercancel={suggestCancel}
            onkeydown={(e) => {
              if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(s); }
            }}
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
    bind:this={menuRef}
    use:portal
    class="plus-menu glass-strong"
    class:open={plusOpen}
    class:compact={!coarse}
    role="menu"
    aria-hidden={!plusOpen}
    aria-label={tx("Настройки подбора", "Matching options")}
    style="left: {menuLeft}px; top: {menuTop}px"
  >
    {#if plusOpen}
      {#if coarse}
        <span class="plus-menu__label">{tx("Язык подбора", "Matching language")}</span>
        <div class="segmented" role="group" aria-label={t("a11y.focus")}>
          {#each FOCUS as f (f.value)}
            <button
              class:active={appState.langFocus === f.value}
              onclick={() => chooseLang(f.value)}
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
      {:else}
        <span class="plus-menu__label">{tx("Язык подбора", "Matching language")}</span>
        {#each FOCUS.filter((f) => f.value !== appState.langFocus) as f (f.value)}
          <button class="lang-item" role="menuitemradio" aria-checked="false" onclick={() => chooseLang(f.value)}>
            <span class="lang-item__tag">{f.label}</span>
            <span class="lang-item__name">{langName(f.value)}</span>
          </button>
        {/each}
      {/if}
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
  .plus-btn,
  .bar-random {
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
  .back-btn:hover, .plus-btn:hover, .bar-random:hover:not(:disabled) { background: var(--field); color: var(--iris); }
  .back-btn:active, .plus-btn:active, .bar-random:active:not(:disabled) { transform: scale(0.94); }
  .bar-random:disabled { opacity: 0.45; cursor: not-allowed; }
  /* Send: a bare arrow pointing straight right, in the brand accent. */
  .send-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 38px;
    height: 38px;
    padding: 0;
    flex-shrink: 0;
    border: none;
    border-radius: 0;
    background: transparent;
    color: var(--iris);
    cursor: pointer;
    transition: transform var(--t-fast) var(--ease-out), filter var(--t-fast) var(--ease-out);
  }
  .send-btn:hover { filter: brightness(1.18); transform: translateX(2px); }
  .send-btn:active { transform: translateX(2px) scale(0.92); }
  .plus-btn.open { background: var(--field); color: var(--iris); }
  .plus-btn :global(.icon) { transition: transform var(--t-fast) var(--ease-out); }
  .plus-btn.open :global(.icon) { transform: rotate(45deg); }
  .lang-chip {
    flex-shrink: 0;
    padding: 7px 11px;
    border-radius: var(--r-pill);
    border: 1px solid var(--line);
    background: transparent;
    color: var(--ink);
    font: 700 10px/1 var(--font-ui);
    letter-spacing: 0.04em;
    cursor: pointer;
    transition:
      background var(--t-fast) var(--ease-out),
      color var(--t-fast) var(--ease-out),
      border-color var(--t-fast) var(--ease-out);
  }
  .lang-chip:hover { border-color: color-mix(in srgb, var(--iris) 50%, var(--line)); color: var(--iris); }
  .lang-chip.open { background: var(--ink); border-color: var(--ink); color: var(--bg); }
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
    /* Vertical panning belongs to the list; a tap is resolved on pointerup. */
    touch-action: pan-y;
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
    /* The row must not swallow the vertical drag either. */
    touch-action: pan-y;
    -webkit-user-select: none;
    user-select: none;
    transition: background var(--t-fast) var(--ease-out);
  }
  .search-suggest button:hover,
  .search-suggest button.active { background: color-mix(in srgb, var(--iris) 14%, transparent); }
  .font-name { min-width: 0; overflow-wrap: anywhere; }
  .font-category {
    font: 500 10px/1 var(--font-mono);
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--muted);
    flex-shrink: 0;
  }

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
  .plus-menu.compact { width: 176px; padding: 8px; gap: 4px; }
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
  .plus-menu.compact .plus-menu__label { padding: 4px 6px 2px; }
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
    background: color-mix(in srgb, var(--iris) 14%, transparent);
    color: var(--iris);
  }
  .plus-menu__item:disabled { opacity: 0.45; cursor: not-allowed; }
  .lang-item {
    display: flex;
    align-items: center;
    gap: 9px;
    width: 100%;
    padding: 9px 10px;
    border-radius: 9px;
    border: none;
    background: transparent;
    color: var(--ink);
    cursor: pointer;
    text-align: left;
    transition: background var(--t-fast) var(--ease-out), color var(--t-fast) var(--ease-out);
  }
  .lang-item:hover { background: color-mix(in srgb, var(--iris) 14%, transparent); color: var(--iris); }
  .lang-item__tag {
    flex: 0 0 auto;
    min-width: 44px;
    padding: 4px 6px;
    border-radius: var(--r-pill);
    background: var(--field);
    border: 1px solid var(--line);
    font: 700 9px/1 var(--font-ui);
    letter-spacing: 0.04em;
    text-align: center;
  }
  .lang-item__name { font: 400 12px/1.2 var(--font-ui); }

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
  /* Phone: the three collapsed-row controls are 1px larger (44 → 45). */
  @media (max-width: 767px) {
    .search-shell { height: 58px; }
    .bar-inner { padding: 0 8px; gap: 6px; }
    .bar-inner input { font-size: 17px; }
    .back-btn, .plus-btn, .bar-random, .send-btn { width: 34px; height: 34px; }
    .action-icon { width: 45px; height: 45px; }
    .action-search { width: 45px; padding: 0; }
    .action-label { display: none; }
    .action-submit { height: 45px; padding: 0 16.5px; font-size: 12px; }
  }
  @media (max-width: 360px) {
    .search-actions { gap: 8px; }
    .action-submit { padding: 0 12.5px; font-size: 11px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .search-actions, .bar-inner, .search-suggest, .plus-menu { transition: none; }
    .search-actions, .bar-inner { filter: none; }
  }
</style>