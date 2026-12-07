<script lang="ts">
  import type { Scenario, Tone, ContrastPreset, Role } from "$core/types";
  import { appState } from "../stores/app.svelte";
  import { t, tx } from "../stores/locale.svelte";
  import SearchBox from "./SearchBox.svelte";
  import SystemCard from "./SystemCard.svelte";
  import Icon from "./Icon.svelte";
  import { helpTip } from "../actions/helpTip";
  import {
    results, recomputeResults, showMoreResults, rotateResults, resetResultFilters
  } from "../lib/matching.svelte";

  const SCENARIOS: Scenario[] = ["landing", "longread", "dashboard", "poster"];
  const TONES: Tone[] = ["any", "strict", "modern", "premium", "friendly", "technical"];
  const CONTRASTS: ContrastPreset[] = ["calm", "balanced", "contrasty"];

  let matches = $derived(results.pool.slice(0, results.visible));
  let loading = $derived(appState.catalogStatus !== "ready");

  /* Single source of truth: any change of the locked font, of a filter, of the
     language focus or of the rotation seed rebuilds the pool. Debounced by one
     frame-batch so the background catalogue upgrade (24 cards at a time) does
     not trigger hundreds of rebuilds. */
  $effect(() => {
    const locked = appState.locked;
    const status = appState.catalogStatus;
    const role = appState.role;
    const scenario = appState.scenario;
    const tone = appState.tone;
    const contrast = appState.contrast;
    const focus = appState.langFocus;
    const seed = results.seed;
    void locked; void status; void role; void scenario; void tone; void contrast; void focus; void seed;
    const id = window.setTimeout(() => recomputeResults(), 40);
    return () => window.clearTimeout(id);
  });

  function setRole(r: Role) {
    appState.role = r;
  }
  function setScenario(v: string) {
    appState.scenario = v as Scenario;
  }
  function setTone(v: string) {
    appState.tone = v as Tone;
  }
  function setContrast(v: string) {
    appState.contrast = v as ContrastPreset;
  }
</script>

<section class="results">
  <div class="results__search rise" style="animation-delay: 40ms">
    <SearchBox />
  </div>

  <div class="toolbar glass rise" style="animation-delay: 100ms">
    <div class="field">
      <span class="field__label">{t("toolbar.role")}</span>
      <div class="segmented" role="group" aria-label={t("toolbar.role")}>
        <button class:active={appState.role === "accent"} onclick={() => setRole("accent")} aria-pressed={appState.role === "accent"}>{t("roles.accent")}</button>
        <button class:active={appState.role === "text"} onclick={() => setRole("text")} aria-pressed={appState.role === "text"}>{t("roles.text")}</button>
      </div>
    </div>
    <label class="field">
      <span class="field__label">{t("toolbar.scenario")}</span>
      <span class="select-wrap">
        <select value={appState.scenario} onchange={(e) => setScenario(e.currentTarget.value)}>
          {#each SCENARIOS as s (s)}<option value={s} selected={appState.scenario === s}>{t(`scenario.${s}`)}</option>{/each}
        </select>
        <Icon name="chevron-down" size={13} class="select-chevron" />
      </span>
    </label>
    <label class="field">
      <span class="field__label">{t("toolbar.tone")}</span>
      <span class="select-wrap">
        <select value={appState.tone} onchange={(e) => setTone(e.currentTarget.value)}>
          {#each TONES as tone (tone)}<option value={tone} selected={appState.tone === tone}>{t(`tone.${tone}`)}</option>{/each}
        </select>
        <Icon name="chevron-down" size={13} class="select-chevron" />
      </span>
    </label>
    <label class="field">
      <span class="field__label">{t("toolbar.contrast")}</span>
      <span class="select-wrap">
        <select value={appState.contrast} onchange={(e) => setContrast(e.currentTarget.value)}>
          {#each CONTRASTS as c (c)}<option value={c} selected={appState.contrast === c}>{t(`contrast.${c}`)}</option>{/each}
        </select>
        <Icon name="chevron-down" size={13} class="select-chevron" />
      </span>
    </label>
    <button
      class="refresh-btn"
      onclick={rotateResults}
      disabled={results.pool.length === 0}
      aria-label={t("a11y.refresh")}
      use:helpTip={{ title: t("tips.refresh.title"), body: t("tips.refresh.body"), delay: 1500 }}
    >
      <Icon name="refresh" size={17} />
    </button>
  </div>

  {#if results.relaxed}
    <div class="relaxed">
      <Icon name="alert" size={14} />
      <span>
        {results.relaxed === "tone"
          ? tx("Строгих пар по тону нет — тон применён как приоритет.", "No strict tone pairs — tone applied as a priority.")
          : results.relaxed === "contrast"
            ? tx("Строгих пар по контрасту нет — контраст применён как приоритет.", "No strict contrast pairs — contrast applied as a priority.")
            : tx("Строгих пар по тону и контрасту нет — они применены как приоритет.", "No strict tone / contrast pairs — both applied as a priority.")}
      </span>
    </div>
  {/if}

  {#if results.pool.length > 0}
    <div class="results__meta">
      {t("toolbar.shown").replace("{shown}", String(matches.length)).replace("{total}", String(results.pool.length))}
    </div>
    <div class="results__grid">
      {#each matches as m, i (m.slug)}
        <SystemCard match={m} index={i} />
      {/each}
    </div>
    {#if matches.length < results.pool.length}
      <button class="more" onclick={showMoreResults}>{t("search.showMore")}</button>
    {/if}
  {:else if loading}
    <div class="empty glass">
      <Icon name="loader" size={26} />
      <h3>{t("landing.loading")}</h3>
    </div>
  {:else}
    <div class="empty glass">
      <Icon name="alert" size={26} />
      <h3>{t("results.empty_title")}</h3>
      <p>{t("results.empty_hint")}</p>
      <button class="empty-reset" onclick={resetResultFilters}>{t("results.empty_reset")}</button>
    </div>
  {/if}
</section>

<style>
  .results {
    /* 100% (not 100vw) — never wider than the actual layout viewport. */
    width: min(820px, calc(100% - 32px));
    margin: 0 auto;
    padding: 108px 0 90px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .results > * { flex: 0 0 auto; }
  .rise { animation: rise-in 520ms var(--ease-out); }
  @keyframes rise-in {
    from { opacity: 0; transform: translateY(12px); }
    to { opacity: 1; transform: none; }
  }
  /* Lift the search above the toolbar so the autocomplete always wins. */
  .results__search {
    display: flex;
    justify-content: center;
    min-width: 0;
    position: relative;
    z-index: 30;
  }
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: 12px;
    padding: 12px 14px;
    border-radius: var(--r-md);
    min-width: 0;
  }
  .field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
  .field__label {
    font: 500 9px/1 var(--font-mono);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .segmented {
    display: inline-flex;
    gap: 2px;
    padding: 2px;
    border-radius: var(--r-pill);
    background: var(--field);
    border: 1px solid var(--line);
  }
  .segmented button {
    padding: 7px 13px;
    border: none;
    border-radius: var(--r-pill);
    background: transparent;
    font: 500 11px/1 var(--font-ui);
    color: var(--muted);
    cursor: pointer;
    transition: background var(--t-fast) var(--ease-out), color var(--t-fast) var(--ease-out);
  }
  .segmented button.active { background: var(--ink); color: var(--bg); }
  .select-wrap { position: relative; display: inline-flex; min-width: 0; }
  .select-wrap select {
    appearance: none;
    -webkit-appearance: none;
    padding: 8px 28px 8px 12px;
    border-radius: var(--r-sm);
    border: 1px solid var(--line);
    background: var(--field);
    font: 500 12px/1 var(--font-ui);
    color: var(--ink);
    cursor: pointer;
    max-width: 100%;
    transition: border-color var(--t-fast) var(--ease-out);
  }
  .select-wrap select:hover { border-color: color-mix(in srgb, var(--iris) 45%, var(--line)); }
  :global(.select-chevron) {
    position: absolute;
    right: 9px;
    top: 50%;
    transform: translateY(-50%);
    pointer-events: none;
    color: var(--muted);
  }
  /* Icon-only refresh: no frame, no background — just the arrow, perfectly centred. */
  .refresh-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    padding: 0;
    margin-left: auto;
    border: none;
    border-radius: var(--r-pill);
    background: transparent;
    color: var(--muted);
    cursor: pointer;
    transition: color var(--t-fast) var(--ease-out);
  }
  .refresh-btn :global(.icon) { transition: transform 500ms var(--ease-out); }
  .refresh-btn:hover:not(:disabled) { color: var(--iris); }
  .refresh-btn:hover:not(:disabled) :global(.icon) { transform: rotate(90deg); }
  .refresh-btn:active:not(:disabled) :global(.icon) { transform: rotate(180deg); }
  .refresh-btn:disabled { opacity: 0.4; cursor: not-allowed; }
  .relaxed {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 9px 13px;
    border-radius: var(--r-sm);
    border: 1px solid color-mix(in srgb, var(--amber) 34%, var(--line));
    background: color-mix(in srgb, var(--amber) 10%, transparent);
    color: var(--amber);
    font: 400 11px/1.4 var(--font-ui);
    animation: rise-in 340ms var(--ease-out);
  }
  .results__meta {
    font: 400 11px/1 var(--font-mono);
    letter-spacing: 0.04em;
    color: var(--muted);
    padding: 0 4px;
  }
  /* minmax(0,1fr) — cards can never force the track wider than the screen. */
  .results__grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; }
  .more {
    display: block;
    margin: 8px auto 0;
    padding: 12px 26px;
    background: var(--glass);
    backdrop-filter: blur(12px) saturate(1.15);
    -webkit-backdrop-filter: blur(12px) saturate(1.15);
    border: 1px solid var(--line);
    color: var(--ink);
    border-radius: var(--r-md);
    font: 500 13px/1 var(--font-ui);
    cursor: pointer;
    transition: border-color var(--t-fast) var(--ease-out), color var(--t-fast) var(--ease-out), transform var(--t-fast) var(--ease-out);
  }
  .more:hover { border-color: color-mix(in srgb, var(--iris) 50%, var(--line)); color: var(--iris); }
  .more:active { transform: scale(0.98); }
  .empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    padding: 48px 24px;
    border-radius: var(--r-lg);
    text-align: center;
    color: var(--muted);
  }
  .empty h3 { margin: 0; font: 500 17px/1.3 var(--font-ui); color: var(--ink); }
  .empty p { margin: 0; font: 300 13px/1.5 var(--font-ui); max-width: 380px; }
  .empty-reset {
    margin-top: 6px;
    padding: 10px 20px;
    border-radius: var(--r-sm);
    border: 1px solid color-mix(in srgb, var(--iris) 50%, var(--line));
    background: transparent;
    color: var(--iris);
    font: 500 13px/1 var(--font-ui);
    cursor: pointer;
    transition: background var(--t-fast) var(--ease-out);
  }
  .empty-reset:hover { background: color-mix(in srgb, var(--iris) 10%, transparent); }
  @media (max-width: 767px) {
    .results { padding: 92px 0 80px; gap: 14px; }
    .toolbar { gap: 10px; padding: 11px 12px; }
    .refresh-btn { margin-left: 0; }
  }
</style>