<script lang="ts">
  import type { Match } from "$core/types";
  import { ensureFontsForPlan, type FontStatus } from "../lib/fallback-guard";
  import { appState, getFont, openArtboard, toggleSave, isSaved } from "../stores/app.svelte";
  import { openScale } from "../stores/scale.svelte";
  import { t, tx, localeState } from "../stores/locale.svelte";
  import Icon from "./Icon.svelte";
  import CopyMenu from "./CopyMenu.svelte";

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

  let fontState = $state<FontStatus | "loading">("loading");
  let loadToken = 0;

  $effect(() => {
    const m = match;
    const accent = getFont(m.tier_plan.display.slug);
    const body = getFont(m.tier_plan.body.slug);
    const token = ++loadToken;
    fontState = "loading";
    if (!accent || !body) {
      fontState = "error";
      return;
    }
    ensureFontsForPlan(accent, body, m.tier_plan).then((r) => {
      if (token === loadToken) fontState = r.status;
    });
  });

  const RING = 2 * Math.PI * 19;
  const dash = $derived((RING * Math.min(100, Math.max(0, match.score))) / 100);
</script>

<article class="card" style="animation-delay: {Math.min(index * 60, 360)}ms">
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

  <div class="specimen">
    {#if fontState === "loading"}
      <span class="font-state"><Icon name="loader" size={12} /></span>
    {:else if fontState === "fallback"}
      <span class="font-state warn"><Icon name="alert" size={11} />{t("card.fallback")}</span>
    {:else if fontState === "error"}
      <span class="font-state bad"><Icon name="alert" size={11} />{t("card.font_error")}</span>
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
  }
  /* backdrop-filter creates a stacking context per card: lift the whole card
     while its export menu is open, so the menu is never covered by the next card. */
  .card:has(:global(.copy-menu__list)) { z-index: 45; }
  /* Last card: open the export menu upwards so it never runs off-screen. */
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
  /* flex-wrap: action buttons never overflow narrow phones. */
  .card__actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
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