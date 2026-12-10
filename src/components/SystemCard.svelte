<script lang="ts">
  import type { Match } from "$core/types";
  import { ensureFontsForPlan, type FontStatus } from "../lib/fallback-guard";
  import { appState, getFont, openArtboard, toggleSave, isSaved } from "../stores/app.svelte";
  import { openScale } from "../stores/scale.svelte";
  import { t, tx, localeState } from "../stores/locale.svelte";
  import Icon from "./Icon.svelte";
  import CopyMenu from "./CopyMenu.svelte";
  import { helpTip } from "../actions/helpTip";

  let { match, index = 0 }: { match: Match; index?: number } = $props();

  const displayReasons = $derived(localeState.current === "ru" ? match.reasons_ru : match.reasons_en);
  const saved = $derived(isSaved(match));
  const plan = $derived(match.tier_plan);

  const SAMPLES = {
    ru: {
      h1: "Типографика",
      h3: "Съешь же ещё этих мягких французских булок",
      h4: "Подзаголовок — ритм и иерархия",
      body: "Да выпей чаю: ё, ₽, № — 0123456789"
    },
    en: {
      h1: "Typography",
      h3: "The quick brown fox jumps over the lazy dog",
      h4: "Subheading — rhythm and hierarchy",
      body: "Five boxing wizards jump quickly: & @ $ — 0123456789"
    }
  } as const;
  const sample = $derived(SAMPLES[localeState.current]);

  type Phase = "loading" | "retrying" | "verified" | "fallback" | "error";
  let phase = $state<Phase>("loading");
  let attempts = $state(0);
  let loadToken = 0;
  let expanded = $state(false);

  const RING = 2 * Math.PI * 19;
  const dash = $derived((RING * Math.min(100, Math.max(0, match.score))) / 100);

  function startLoad() {
    const m = match;
    const accent = getFont(m.tier_plan.display.slug);
    const body = getFont(m.tier_plan.body.slug);
    const token = ++loadToken;
    phase = attempts === 0 ? "loading" : "retrying";
    expanded = false;
    if (!accent || !body) {
      phase = "error";
      return;
    }
    ensureFontsForPlan(accent, body, m.tier_plan).then((r) => {
      if (token !== loadToken) return;
      attempts = r.attempts;
      if (r.status === "verified") {
        phase = "verified";
        requestAnimationFrame(() => { expanded = true; });
      } else if (r.status === "fallback") {
        phase = "fallback";
        requestAnimationFrame(() => { expanded = true; });
      } else {
        phase = "error";
      }
    });
  }

  function retry() {
    attempts = 0;
    startLoad();
  }

  $effect(() => { startLoad(); });

  const collapsed = $derived(!expanded && (phase === "loading" || phase === "retrying" || phase === "error"));
</script>

<article class="card" class:collapsed style="animation-delay: {Math.min(index * 60, 360)}ms">
  <header class="card__header">
    <div class="card__title">
      <h3>{plan.display.font} × {plan.body.font}</h3>
      <span class="badge" class:perfect={match.tier === "perfect"} class:fair={match.tier === "fair"}>
        {localeState.current === "ru" ? match.label_ru : match.label_en}
      </span>
      {#if match.curated}
        <span class="curated"><Icon name="award" size={12} />{t("card.curated")}</span>
      {/if}
    </div>
    <div class="card__score" title="{match.score} / 100">
      <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
        <circle cx="22" cy="22" r="19" fill="none" stroke="var(--line)" stroke-width="3" />
        <circle
          cx="22" cy="22" r="19" fill="none"
          stroke={match.tier === "perfect" ? "var(--mint)" : "var(--amber)"}
          stroke-width="3" stroke-linecap="round"
          stroke-dasharray="{dash} {RING}"
          transform="rotate(-90 22 22)"
        />
      </svg>
      <span>{match.score}</span>
    </div>
  </header>

  {#if collapsed}
    <div class="card__collapsed">
      {#if phase === "loading" || phase === "retrying"}
        <div class="status status--loading">
          <Icon name="loader" size={14} />
          <span>
            {phase === "retrying"
              ? tx("Повторная загрузка… ({n}/3)", "Retrying… ({n}/3)").replace("{n}", String(attempts))
              : tx("Загружаем шрифт…", "Loading font…")}
          </span>
        </div>
      {:else if phase === "error"}
        <div class="status status--error">
          <Icon name="alert" size={14} />
          <span>{tx("Шрифт не загрузился", "Font failed to load")}</span>
          <button class="retry-btn" onclick={retry} aria-label={tx("Повторить загрузку", "Retry loading")}>
            <Icon name="refresh" size={13} />
            <span>{tx("Ещё раз", "Retry")}</span>
          </button>
        </div>
      {/if}
    </div>
  {:else}
    <div class="specimen" class:entering={expanded}>
      {#if phase === "fallback"}
        <span class="font-state warn"><Icon name="alert" size={11} />{t("card.fallback")}</span>
      {/if}

      <div class="specimen__row">
        <span class="specimen__label">H1 · {plan.display.weight}</span>
        <p style="font-family: {match.css.display}; font-weight: {plan.display.weight}; font-size: 30px; line-height: 1.12; letter-spacing: -0.01em;">{sample.h1}</p>
      </div>
      <div class="specimen__row">
        <span class="specimen__label">H3 · {plan.bridge.weight}</span>
        <p style="font-family: {match.css.bridge}; font-weight: {plan.bridge.weight}; font-size: 17px; line-height: 1.25;">{sample.h3}</p>
      </div>
      <div class="specimen__row">
        <span class="specimen__label">H4 · {plan.subhead.weight}</span>
        <p style="font-family: {match.css.subhead}; font-weight: {plan.subhead.weight}; font-size: 14px; line-height: 1.35;">{sample.h4}</p>
      </div>
      <div class="specimen__row">
        <span class="specimen__label">Body · 400</span>
        <p class="muted" style="font-family: {match.css.body}; font-weight: 400; font-size: 13.5px; line-height: 1.5;">{sample.body}</p>
      </div>
    </div>

    <ul class="card__reasons">
      {#each displayReasons.slice(0, 3) as reason (reason)}
        <li>{reason}</li>
      {/each}
    </ul>

    <footer class="card__actions">
      <button class="action" onclick={() => openArtboard(match)} aria-label={t("a11y.preview")}>
        <Icon name="expand" size={14} />{t("card.preview")}
      </button>
      <button
        class="action"
        onclick={() => openScale(match)}
        aria-label={tx("Открыть калькулятор шкалы", "Open scale calculator")}
      >
        <Icon name="scale" size={14} />{tx("Шкала", "Scale")}
      </button>
      <button
        class="action"
        class:saved
        onclick={() => toggleSave(match)}
        aria-pressed={saved}
        aria-label={t("a11y.save")}
      >
        <Icon name="bookmark" size={14} filled={saved} />{saved ? t("card.saved") : t("card.save")}
      </button>
      <div class="spacer"></div>
      <CopyMenu {match} />
    </footer>
  {/if}
</article>

<style>
  .card {
    position: relative;
    min-width: 0;
    max-width: 100%;
    padding: 18px;
    border-radius: var(--r-lg);
    background: var(--surface);
    backdrop-filter: blur(12px) saturate(1.15);
    -webkit-backdrop-filter: blur(12px) saturate(1.15);
    border: 1px solid var(--line);
    transition: border-color var(--t-med) var(--ease-out);
    animation: card-in 600ms var(--ease-out) both;
    overflow: hidden;
  }
  .card:has(:global(.copy-menu__list)) { z-index: 45; }
  .card:last-child :global(.copy-menu__list) {
    top: auto;
    bottom: calc(100% + 6px);
  }
  @keyframes card-in {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: none; }
  }
  .card:hover { border-color: color-mix(in srgb, var(--iris) 35%, var(--line)); }
  .card__header {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    margin-bottom: 14px;
    min-width: 0;
  }
  .card__title { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; min-width: 0; }
  .card__title h3 {
    font: 500 16px/1.3 var(--font-ui);
    margin: 0;
    color: var(--ink);
    overflow-wrap: break-word;
  }
  .badge {
    padding: 3px 9px;
    border-radius: var(--r-pill);
    font: 500 10px/1.4 var(--font-ui);
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }
  .badge.perfect { background: color-mix(in srgb, var(--mint) 15%, transparent); color: var(--mint); }
  .badge.fair { background: color-mix(in srgb, var(--amber) 16%, transparent); color: var(--amber); }
  .curated {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 9px;
    border-radius: var(--r-pill);
    background: color-mix(in srgb, var(--iris) 13%, transparent);
    color: var(--iris);
    font: 500 10px/1.4 var(--font-ui);
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }
  .card__score { position: relative; width: 44px; height: 44px; flex-shrink: 0; }
  .card__score circle { transition: stroke-dasharray 800ms var(--ease-out); }
  .card__score span {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    font: 700 13px/1 var(--font-display);
    color: var(--ink);
  }

  .card__collapsed {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 22px 16px;
    min-height: 60px;
  }
  .status {
    display: flex;
    align-items: center;
    gap: 8px;
    font: 400 12px/1.4 var(--font-ui);
    color: var(--muted);
  }
  .status--loading { color: var(--muted); }
  .status--loading :global(.icon) { animation: icon-spin 0.9s linear infinite; }
  .status--error { color: var(--rose); flex-wrap: wrap; justify-content: center; }
  @keyframes icon-spin { to { transform: rotate(360deg); } }
  .retry-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 7px 12px;
    border-radius: var(--r-pill);
    border: 1px solid color-mix(in srgb, var(--iris) 45%, var(--line));
    background: color-mix(in srgb, var(--iris) 10%, transparent);
    color: var(--iris);
    font: 500 11px/1 var(--font-ui);
    cursor: pointer;
    transition: background var(--t-fast) var(--ease-out), transform var(--t-fast) var(--ease-out);
  }
  .retry-btn:hover { background: color-mix(in srgb, var(--iris) 18%, transparent); }
  .retry-btn:active { transform: scale(0.96); }

  .specimen {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 18px;
    border-radius: var(--r-md);
    background: var(--field);
    border: 1px solid var(--line);
    margin-bottom: 14px;
    overflow: hidden;
    min-width: 0;
    opacity: 0;
    transform: translateY(6px);
    max-height: 0;
    transition:
      opacity 420ms var(--ease-out),
      transform 420ms var(--ease-out),
      max-height 420ms var(--ease-out),
      margin 420ms var(--ease-out),
      padding 420ms var(--ease-out);
  }
  .specimen.entering {
    opacity: 1;
    transform: none;
    max-height: 400px;
    margin-bottom: 14px;
    padding: 18px;
  }
  .font-state {
    position: absolute;
    top: 10px;
    right: 12px;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font: 500 9px/1 var(--font-mono);
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .font-state.warn { color: var(--amber); }
  .font-state.bad { color: var(--rose); }
  .specimen__row { display: grid; grid-template-columns: 72px minmax(0, 1fr); gap: 12px; align-items: baseline; }
  .specimen__label {
    font: 500 9px/1.6 var(--font-mono);
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .specimen__row p {
    margin: 0;
    color: var(--ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
  }
  .specimen__row p.muted { color: var(--muted); }
  .card__reasons {
    margin: 0 0 14px;
    padding: 0;
    list-style: none;
    font: 400 12.5px/1.6 var(--font-ui);
    color: var(--muted);
    opacity: 0;
    transform: translateY(6px);
    max-height: 0;
    overflow: hidden;
    transition:
      opacity 420ms var(--ease-out) 60ms,
      transform 420ms var(--ease-out) 60ms,
      max-height 420ms var(--ease-out) 60ms,
      margin 420ms var(--ease-out) 60ms;
  }
  .card.entering .card__reasons,
  .card:not(.collapsed) .card__reasons {
    opacity: 1;
    transform: none;
    max-height: 200px;
    margin-bottom: 14px;
  }
  .card__reasons li { padding-left: 16px; position: relative; }
  .card__reasons li::before {
    content: "";
    position: absolute;
    left: 0;
    top: 0.65em;
    width: 8px;
    height: 2px;
    border-radius: 2px;
    background: var(--iris);
  }
  .card__actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    opacity: 0;
    transform: translateY(6px);
    max-height: 0;
    overflow: hidden;
    transition:
      opacity 420ms var(--ease-out) 120ms,
      transform 420ms var(--ease-out) 120ms,
      max-height 420ms var(--ease-out) 120ms,
      margin 420ms var(--ease-out) 120ms;
  }
  .card.entering .card__actions,
  .card:not(.collapsed) .card__actions {
    opacity: 1;
    transform: none;
    max-height: 80px;
  }
  .spacer { flex: 1; }
  .action {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 8px 13px;
    border-radius: var(--r-sm);
    border: 1px solid var(--line);
    background: transparent;
    font: 500 12px/1 var(--font-ui);
    color: var(--ink);
    cursor: pointer;
    white-space: nowrap;
    transition:
      border-color var(--t-fast) var(--ease-out),
      color var(--t-fast) var(--ease-out),
      background var(--t-fast) var(--ease-out),
      transform var(--t-fast) var(--ease-out);
  }
  .action:hover {
    border-color: color-mix(in srgb, var(--iris) 50%, var(--line));
    color: var(--iris);
  }
  .action:active { transform: scale(0.97); }
  .action.saved {
    color: var(--iris);
    border-color: color-mix(in srgb, var(--iris) 45%, var(--line));
    background: color-mix(in srgb, var(--iris) 8%, transparent);
  }
  @media (max-width: 560px) {
    .specimen__row { grid-template-columns: minmax(0, 1fr); gap: 3px; }
    .specimen__row p { font-size: 85%; }
    .card__actions { gap: 6px; }
    .action { padding: 8px 10px; font-size: 11px; }
    .spacer { display: none; }
    .card__actions :global(.copy-menu) { margin-left: auto; }
  }
</style>