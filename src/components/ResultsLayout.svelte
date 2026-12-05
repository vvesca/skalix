<script lang="ts">
  import type { Scenario, Tone, ContrastPreset } from "$core/types";
  import {
    appState, showMore, refresh, setRole, setScenario, setTone, setContrast, resetFilters
  } from "../stores/app.svelte";
  import { t } from "../stores/locale.svelte";
  import SearchBox from "./SearchBox.svelte";
  import SystemCard from "./SystemCard.svelte";
  import Icon from "./Icon.svelte";
  import { helpTip } from "../actions/helpTip";

  const SCENARIOS: Scenario[] = ["landing", "longread", "dashboard", "poster"];
  const TONES: Tone[] = ["any", "strict", "modern", "premium", "friendly", "technical"];
  const CONTRASTS: ContrastPreset[] = ["calm", "balanced", "contrasty"];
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
        <select value={appState.scenario} onchange={(e) => setScenario(e.currentTarget.value as Scenario)}>
          {#each SCENARIOS as s (s)}<option value={s}>{t(`scenario.${s}`)}</option>{/each}
        </select>
        <Icon name="chevron-down" size={13} class="select-chevron" />
      </span>
    </label>

    <label class="field">
      <span class="field__label">{t("toolbar.tone")}</span>
      <span class="select-wrap">
        <select value={appState.tone} onchange={(e) => setTone(e.currentTarget.value as Tone)}>
          {#each TONES as tone (tone)}<option value={tone}>{t(`tone.${tone}`)}</option>{/each}
        </select>
        <Icon name="chevron-down" size={13} class="select-chevron" />
      </span>
    </label>

    <label class="field">
      <span class="field__label">{t("toolbar.contrast")}</span>
      <span class="select-wrap">
        <select value={appState.contrast} onchange={(e) => setContrast(e.currentTarget.value as ContrastPreset)}>
          {#each CONTRASTS as c (c)}<option value={c}>{t(`contrast.${c}`)}</option>{/each}
        </select>
        <Icon name="chevron-down" size={13} class="select-chevron" />
      </span>
    </label>

    <button
      class="refresh-btn"
      onclick={refresh}
      disabled={appState.pool.length === 0}
      aria-label={t("a11y.refresh")}
      use:helpTip={{ title: t("tips.refresh.title"), body: t("tips.refresh.body"), delay: 3000 }}
    >
      <Icon name="refresh" size={16} />
    </button>
  </div>

  {#if appState.pool.length > 0}
    <div class="results__meta">
      {t("toolbar.shown").replace("{shown}", String(appState.matches.length)).replace("{total}", String(appState.pool.length))}
    </div>
    <div class="results__grid">
      {#each appState.matches as m, i (m.slug)}
        <SystemCard match={m} index={i} />
      {/each}
    </div>
    {#if appState.matches.length < appState.pool.length}
      <button class="more" onclick={showMore}>{t("search.showMore")}</button>
    {/if}
  {:else}
    <div class="empty glass">
      <Icon name="alert" size={26} />
      <h3>{t("results.empty_title")}</h3>
      <p>{t("results.empty_hint")}</p>
      <button class="empty-reset" onclick={resetFilters}>{t("results.empty_reset")}</button>
    </div>
  {/if}
</section>

<style>
  .results {
    width: min(820px, calc(100vw - 32px));
    margin: 0 auto;
    padding: 108px 0 90px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .rise { animation: rise-in 0.5s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
  @keyframes rise-in {
    from { opacity: 0; transform: translateY(14px); }
    to { opacity: 1; transform: translateY(0); }
  }
  .results__search { display: flex; justify-content: center; }

  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: 12px;
    padding: 12px 14px;
    border-radius: var(--r-md);
  }
  .field { display: flex; flex-direction: column; gap: 6px; }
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
    font: 700 11px/1 var(--font-ui);
    color: var(--muted);
    cursor: pointer;
    transition: background 160ms ease, color 160ms ease;
  }
  .segmented button.active { background: var(--ink); color: var(--bg); }

  .select-wrap { position: relative; display: inline-flex; }
  .select-wrap select {
    appearance: none;
    -webkit-appearance: none;
    padding: 8px 28px 8px 12px;
    border-radius: var(--r-sm);
    border: 1px solid var(--line);
    background: var(--field);
    font: 600 12px/1 var(--font-ui);
    color: var(--ink);
    cursor: pointer;
    transition: border-color 160ms ease;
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

  .refresh-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    margin-left: auto;
    border-radius: var(--r-sm);
    border: 1px solid var(--line);
    background: transparent;
    color: var(--ink);
    cursor: pointer;
    transition: border-color 160ms ease, color 160ms ease, transform 300ms ease;
  }
  .refresh-btn:hover:not(:disabled) {
    border-color: color-mix(in srgb, var(--iris) 50%, var(--line));
    color: var(--iris);
    transform: rotate(90deg);
  }
  .refresh-btn:disabled { opacity: 0.4; cursor: not-allowed; }

  .results__meta {
    font: 400 11px/1 var(--font-mono);
    letter-spacing: 0.04em;
    color: var(--muted);
    padding: 0 4px;
  }
  .results__grid { display: grid; grid-template-columns: 1fr; gap: 16px; }
  .more {
    display: block;
    margin: 8px auto 0;
    padding: 12px 26px;
    background: var(--glass);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    border: 1px solid var(--line);
    color: var(--ink);
    border-radius: var(--r-md);
    font: 600 13px/1 var(--font-ui);
    cursor: pointer;
    transition: border-color 160ms ease, color 160ms ease;
  }
  .more:hover { border-color: color-mix(in srgb, var(--iris) 50%, var(--line)); color: var(--iris); }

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
  .empty h3 { margin: 0; font: 600 17px/1.3 var(--font-ui); color: var(--ink); }
  .empty p { margin: 0; font: 400 13px/1.5 var(--font-ui); max-width: 380px; }
  .empty-reset {
    margin-top: 6px;
    padding: 10px 20px;
    border-radius: var(--r-sm);
    border: 1px solid color-mix(in srgb, var(--iris) 50%, var(--line));
    background: transparent;
    color: var(--iris);
    font: 600 13px/1 var(--font-ui);
    cursor: pointer;
    transition: background 160ms ease;
  }
  .empty-reset:hover { background: color-mix(in srgb, var(--iris) 10%, transparent); }
</style>