<script lang="ts">
  import type { Match } from "$core/types";
  import { appState, closeCompare, getFont, openArtboard } from "../stores/app.svelte";
  import { t, localeState } from "../stores/locale.svelte";
  import { buildComparison, type CompareInput, type XHeightResult } from "../lib/compare";
  import { ensureFontsForPlan } from "../lib/fallback-guard";
  import Icon from "./Icon.svelte";

  let closeRef = $state<HTMLButtonElement | null>(null);
  let widthDiffs = $state<(number | null)[]>([]);
  let xHeights = $state<(XHeightResult | null)[]>([]);
  let measureToken = 0;

  const systems = $derived(appState.saved);

  const groups = $derived.by(() => {
    const inputs: CompareInput[] = systems.map((m, i) => ({
      match: m,
      accent: getFont(m.tier_plan.display.slug),
      body: getFont(m.tier_plan.body.slug),
      widthDiff: widthDiffs[i] ?? null,
      xHeight: xHeights[i] ?? null
    }));
    return buildComparison(inputs, localeState.current);
  });

  $effect(() => {
    if (!appState.compareOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCompare();
    };
    window.addEventListener("keydown", onKey);
    queueMicrotask(() => closeRef?.focus());
    return () => window.removeEventListener("keydown", onKey);
  });

  // Browser measurements per pair (after the fonts load):
  //  1) real-word line-width divergence on RU / EN phrases;
  //  2) Δx-height — actualBoundingBoxAscent of "x" at 100px (metric spec).
  $effect(() => {
    if (!appState.compareOpen) return;
    const list = systems;
    const token = ++measureToken;
    widthDiffs = list.map(() => null);
    xHeights = list.map(() => null);
    (async () => {
      for (let i = 0; i < list.length; i++) {
        const m = list[i];
        const accent = getFont(m.tier_plan.display.slug);
        const body = getFont(m.tier_plan.body.slug);
        if (!accent || !body) continue;
        try {
          await ensureFontsForPlan(accent, body, m.tier_plan);
          await document.fonts.ready;
        } catch { /* measure with whatever is available */ }
        const d = measureDiff(m);
        const xh = measureXHeight(m);
        if (token !== measureToken) return;
        widthDiffs[i] = d;
        xHeights[i] = xh;
      }
    })();
  });

  function measureDiff(m: Match): number | null {
    const ctx = document.createElement("canvas").getContext("2d");
    if (!ctx) return null;
    const ruText = "Съешь же ещё этих мягких булок";
    const enText = "Typography keeps the rhythm";
    const diffs: number[] = [];
    for (const text of [ruText, enText]) {
      ctx.font = `${m.tier_plan.display.weight} 32px ${m.css.display}`;
      const wa = ctx.measureText(text).width;
      ctx.font = `400 32px ${m.css.body}`;
      const wb = ctx.measureText(text).width;
      if (wa > 0 && wb > 0) diffs.push(Math.abs(wa - wb) / Math.max(wa, wb));
    }
    if (!diffs.length) return null;
    return diffs.reduce((x, y) => x + y, 0) / diffs.length;
  }

  function measureXHeight(m: Match): XHeightResult | null {
    const ctx = document.createElement("canvas").getContext("2d");
    if (!ctx) return null;
    // Weights from the tier plan are already loaded by ensureFontsForPlan.
    ctx.font = `${m.tier_plan.display.weight} 100px ${m.css.display}`;
    const a = ctx.measureText("x").actualBoundingBoxAscent;
    ctx.font = `400 100px ${m.css.body}`;
    const b = ctx.measureText("x").actualBoundingBoxAscent;
    if (!(a > 0) || !(b > 0)) return null;
    const diff = (Math.abs(a - b) / Math.max(a, b)) * 100;
    return { a, b, diff };
  }
</script>

{#if appState.compareOpen && systems.length >= 2}
  <button class="compare-scrim" onclick={closeCompare} aria-label={t("a11y.close")} tabindex="-1"></button>
  <div class="compare glass-strong" role="dialog" aria-modal="true" aria-label={t("compare.title")}>
    <header class="compare__header">
      <Icon name="columns" size={17} />
      <h2>{t("compare.title")}</h2>
      <span class="compare__count">{systems.length}</span>
      <button
        bind:this={closeRef}
        class="icon-btn"
        onclick={closeCompare}
        aria-label={t("a11y.close")}
      ><Icon name="x" size={16} /></button>
    </header>

    <div class="compare__scroll">
      <table class="compare__table">
        <thead>
          <tr>
            <th class="crit-col">{t("compare.criterion")}</th>
            {#each systems as s (s.tier_plan.display.slug + "__" + s.tier_plan.body.slug)}
              <th class="pair-col">
                <button class="pair-head" onclick={() => openArtboard(s)} title={t("compare.open")}>
                  <strong>{s.tier_plan.display.font} × {s.tier_plan.body.font}</strong>
                  <span class="pair-score" class:perfect={s.tier === "perfect"}>{s.score}</span>
                </button>
              </th>
            {/each}
          </tr>
        </thead>
        <tbody>
          {#each groups as g (g.id)}
            <tr class="group-row">
              <th colspan={systems.length + 1}>
                <span class="group-label">{g.title}</span>
              </th>
            </tr>
            {#each g.rows as row (row.id)}
              <tr>
                <th class="crit">{row.label}</th>
                {#each row.cells as cell, i (i)}
                  <td>
                    <span class="dot {cell.status}" aria-hidden="true"></span>
                    <span class="cell-value">{cell.value}</span>
                  </td>
                {/each}
              </tr>
            {/each}
          {/each}
        </tbody>
      </table>
    </div>

    <footer class="compare__foot">{t("compare.hint")}</footer>
  </div>
{/if}

<style>
  .compare-scrim {
    position: fixed;
    inset: 0;
    z-index: 66;
    border: none;
    background: var(--scrim);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    cursor: default;
    animation: cmp-fade 260ms ease both;
  }
  @keyframes cmp-fade { from { opacity: 0; } to { opacity: 1; } }
  /* Large centred window. */
  .compare {
    position: fixed;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    z-index: 68;
    width: min(1100px, calc(100vw - 48px));
    height: min(780px, calc(100vh - 48px));
    display: flex;
    flex-direction: column;
    border-radius: var(--r-lg);
    overflow: hidden;
    box-shadow: var(--shadow-ambient);
    animation: cmp-in 300ms var(--ease-out) both;
  }
  @keyframes cmp-in {
    from { opacity: 0; transform: translate(-50%, -48%) scale(0.98); }
    to { opacity: 1; transform: translate(-50%, -50%) scale(1); }
  }
  .compare__header {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 16px 18px 12px;
    border-bottom: 1px solid var(--line);
    color: var(--iris);
    flex-shrink: 0;
  }
  .compare__header h2 { margin: 0; flex: 1; font: 500 16px/1.3 var(--font-ui); color: var(--ink); }
  .compare__count {
    padding: 3px 9px;
    border-radius: var(--r-pill);
    background: color-mix(in srgb, var(--iris) 13%, transparent);
    color: var(--iris);
    font: 500 11px/1.4 var(--font-mono);
  }
  .icon-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border-radius: var(--r-sm);
    border: 1px solid var(--line);
    background: transparent;
    color: var(--ink);
    cursor: pointer;
    flex-shrink: 0;
    transition:
      border-color var(--t-fast) var(--ease-out),
      color var(--t-fast) var(--ease-out),
      transform var(--t-fast) var(--ease-out);
  }
  .icon-btn:hover { border-color: color-mix(in srgb, var(--iris) 50%, var(--line)); color: var(--iris); }
  .icon-btn:active { transform: scale(0.94); }
  .compare__scroll { flex: 1; overflow: auto; }
  .compare__table {
    border-collapse: separate;
    border-spacing: 0;
    width: max-content;
    min-width: 100%;
  }
  .compare__table th, .compare__table td {
    text-align: left;
    padding: 10px 12px;
    border-bottom: 1px solid var(--line);
    vertical-align: top;
  }
  .compare__table thead th {
    position: sticky;
    top: 0;
    z-index: 3;
    background: var(--glass-strong-solid);
    border-bottom: 1px solid var(--line-strong);
  }
  /* NO sticky first column: ALL columns scroll horizontally together. */
  .crit-col, .crit {
    min-width: 200px;
    max-width: 240px;
    font: 500 11px/1.4 var(--font-ui);
    color: var(--muted);
    border-right: 1px solid var(--line);
  }
  .compare__table thead .crit-col {
    font: 500 9px/1 var(--font-mono);
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .pair-col { min-width: 220px; max-width: 300px; }
  .pair-head {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    border: none;
    background: transparent;
    padding: 0;
    cursor: pointer;
    text-align: left;
    color: var(--ink);
  }
  .pair-head strong {
    flex: 1;
    min-width: 0;
    font: 500 12px/1.35 var(--font-ui);
    overflow-wrap: anywhere;
    transition: color var(--t-fast) var(--ease-out);
  }
  .pair-head:hover strong { color: var(--iris); }
  .pair-score {
    padding: 2px 8px;
    border-radius: var(--r-pill);
    background: color-mix(in srgb, var(--amber) 16%, transparent);
    color: var(--amber);
    font: 700 10px/1.4 var(--font-mono);
    flex-shrink: 0;
  }
  .pair-score.perfect { background: color-mix(in srgb, var(--mint) 15%, transparent); color: var(--mint); }
  .group-row th {
    padding: 12px;
    background: var(--field);
    border-bottom: 1px solid var(--line);
  }
  .group-label {
    display: inline-block;
    font: 500 10px/1 var(--font-mono);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--iris);
  }
  .compare__table td { min-width: 220px; max-width: 300px; }
  .dot {
    display: inline-block;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    margin-right: 8px;
    flex-shrink: 0;
    transform: translateY(-1px);
  }
  .dot.ok { background: var(--mint); }
  .dot.mid { background: var(--amber); }
  .dot.warn { background: var(--rose); }
  .dot.na { background: var(--muted); opacity: 0.5; }
  .cell-value { font: 400 12px/1.5 var(--font-ui); color: var(--ink); overflow-wrap: anywhere; }
  .compare__foot {
    flex-shrink: 0;
    padding: 12px 18px;
    border-top: 1px solid var(--line);
    font: 300 11px/1.5 var(--font-ui);
    color: var(--muted);
  }
  @media (max-width: 767px) {
    .compare {
      left: 12px;
      right: 12px;
      top: calc(12px + env(safe-area-inset-top, 0px));
      bottom: calc(12px + env(safe-area-inset-bottom, 0px));
      transform: none;
      width: auto;
      height: auto;
      animation: cmp-fade 240ms ease both;
    }
    .crit-col, .crit { min-width: 150px; max-width: 170px; }
    .pair-col, .compare__table td { min-width: 190px; }
  }
</style>