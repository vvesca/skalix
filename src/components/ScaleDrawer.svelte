<script lang="ts">
  import {
    buildScale, buildScaleCss, buildScaleTailwind, buildScaleJson, buildScaleMarkdown,
    SCALE_RATIOS, type ScaleRow
  } from "$core/scale";
  import { showToast, getFont } from "../stores/app.svelte";
  import { t, tx } from "../stores/locale.svelte";
  import { copyText } from "../lib/clipboard";
  import { downloadMarkdown } from "../lib/download-md";
  import { ensureFontsForPlan } from "../lib/fallback-guard";
  import {
    scaleState, closeScale, currentScaleInput, setScaleMode, setScaleBase, setScaleRatio
  } from "../stores/scale.svelte";
  import Icon from "./Icon.svelte";
  import { helpTip } from "../actions/helpTip";

  let panel = $state<HTMLDivElement | null>(null);

  const input = $derived(currentScaleInput());
  const rows = $derived.by<ScaleRow[]>(() => {
    const i = input;
    if (!i) return [];
    try {
      return buildScale(i);
    } catch {
      return [];
    }
  });

  const draft = $derived(scaleState.draft);
  const title = $derived(
    scaleState.match
      ? `${scaleState.match.tier_plan.display.font} × ${scaleState.match.tier_plan.body.font}`
      : ""
  );

  $effect(() => {
    if (!scaleState.open || !panel) return;
    const el = panel;
    const back = scaleState.source;
    el.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        closeScale();
        return;
      }
      if (e.key !== "Tab") return;
      const f = el.querySelectorAll<HTMLElement>(
        'button:not([disabled]), select, input, [href], [tabindex]:not([tabindex="-1"])'
      );
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      back?.focus?.();
    };
  });

  $effect(() => {
    const m = scaleState.match;
    if (!m) return;
    const a = getFont(m.tier_plan.display.slug);
    const b = getFont(m.tier_plan.body.slug);
    if (a && b) void ensureFontsForPlan(a, b, m.tier_plan);
  });

  function row(step: string): ScaleRow | undefined {
    return rows.find((r) => r.step === step);
  }

  async function copy(kind: "css" | "tw" | "json") {
    const i = input;
    if (!i) return;
    const text =
      kind === "css" ? buildScaleCss(i) : kind === "tw" ? buildScaleTailwind(i) : buildScaleJson(i);
    const ok = await copyText(text);
    showToast(ok ? tx("Скопировано", "Copied") : t("toast.copy_failed"));
  }

  function download() {
    const i = input;
    if (!i) return;
    const name = `skalix-scale-${i.families.display}-${i.families.body}`;
    downloadMarkdown(buildScaleMarkdown(i), name);
    showToast(t("toast.downloaded_md"));
  }

  /* Stepper arrows for Line-height and Tracking.
     - If the field is "auto", clicking an arrow first switches it to the
       numeric default (1.5 / 0) so the user sees a real number.
     - One click = one step (0.1), clamped to [min, max].
     - Writing back to scaleState.draft keeps the input in sync. */
  function stepField(field: 'lineHeight' | 'tracking', delta: number, min: number, max: number) {
    const cur = scaleState.draft[field];
    const numeric = (cur === "auto" || typeof cur !== "number")
      ? (field === "lineHeight" ? 1.5 : 0)
      : cur;
    const next = Math.min(max, Math.max(min, numeric + delta * 0.1));
    scaleState.draft[field] = Math.round(next * 1000) / 1000;
  }
</script>

{#if scaleState.open && input}
  <button class="scale-scrim" onclick={closeScale} tabindex="-1" aria-label={t("a11y.close")}></button>

  <div
    class="scale-panel glass-strong"
    bind:this={panel}
    tabindex="-1"
    role="dialog"
    aria-modal="true"
    aria-label="{tx('Шкала', 'Scale')} · {title}"
  >
    <header class="scale__top">
      <div class="scale__title">
        <h2>{tx("Шкала", "Scale")}</h2>
        <span>{title}</span>
      </div>
      <button
        class="icon-btn"
        onclick={closeScale}
        aria-label={t("a11y.close")}
        use:helpTip={{ title: t("tips.close.title"), body: t("tips.close.body"), delay: 1500 }}
      ><Icon name="x" size={16} /></button>
    </header>

    <div class="scale__body">
      <div class="ctrls">
        <label class="ctrl ctrl--wide">
          <span class="ctrl__label">{tx("Базовый кегль", "Base size")} · {draft.baseSize}px</span>
          <input
            type="range"
            min="12"
            max="24"
            step="1"
            value={draft.baseSize}
            oninput={(e) => setScaleBase(Number(e.currentTarget.value))}
            aria-label={tx("Базовый кегль", "Base size")}
          />
        </label>

        <label class="ctrl">
          <span class="ctrl__label">{tx("Коэффициент", "Ratio")}</span>
          <span class="select-wrap">
            <select
              value={draft.ratio}
              onchange={(e) => setScaleRatio(Number(e.currentTarget.value))}
              aria-label={tx("Коэффициент шкалы", "Scale ratio")}
            >
              {#each SCALE_RATIOS as r (r)}
                <option value={r} selected={draft.ratio === r}>{r.toFixed(3)}</option>
              {/each}
            </select>
            <Icon name="chevron-down" size={13} class="chev" />
          </span>
        </label>

        <div class="ctrl">
          <span class="ctrl__label">{tx("Режим", "Mode")}</span>
          <div class="segmented" role="group" aria-label={tx("Режим", "Mode")}>
            <button class:active={draft.mode === "desktop"} onclick={() => setScaleMode("desktop")} aria-pressed={draft.mode === "desktop"}>Desktop</button>
            <button class:active={draft.mode === "mobile"} onclick={() => setScaleMode("mobile")} aria-pressed={draft.mode === "mobile"}>Mobile</button>
          </div>
        </div>

        <div class="ctrl">
          <span class="ctrl__label">Line-height</span>
          <div class="pair">
            <button
              class="mini"
              class:on={draft.lineHeight === "auto"}
              onclick={() => (scaleState.draft.lineHeight = "auto")}
              aria-pressed={draft.lineHeight === "auto"}
            >auto</button>
            <div class="num-wrap">
              <button
                class="num-arrow"
                type="button"
                aria-label="Decrease line-height"
                onclick={() => stepField('lineHeight', -1, 0.8, 3.0)}
              ><Icon name="chevron-down" size={12} /></button>
              <input
                class="num"
                type="number"
                min="0.8"
                max="3.0"
                step="0.1"
                value={draft.lineHeight === "auto" ? 1.5 : draft.lineHeight}
                oninput={(e) => {
                  const v = Number(e.currentTarget.value);
                  scaleState.draft.lineHeight = Number.isFinite(v) ? v : "auto";
                }}
                aria-label={tx("Межстрочный интервал", "Line height")}
              />
              <button
                class="num-arrow"
                type="button"
                aria-label="Increase line-height"
                onclick={() => stepField('lineHeight', 1, 0.8, 3.0)}
              ><Icon name="chevron-down" size={12} class="up" /></button>
            </div>
          </div>
        </div>

        <div class="ctrl">
          <span class="ctrl__label">Tracking, em</span>
          <div class="pair">
            <button
              class="mini"
              class:on={draft.tracking === "auto"}
              onclick={() => (scaleState.draft.tracking = "auto")}
              aria-pressed={draft.tracking === "auto"}
            >auto</button>
            <div class="num-wrap">
              <button
                class="num-arrow"
                type="button"
                aria-label="Decrease tracking"
                onclick={() => stepField('tracking', -1, -0.1, 0.2)}
              ><Icon name="chevron-down" size={12} /></button>
              <input
                class="num"
                type="number"
                min="-0.1"
                max="0.2"
                step="0.005"
                value={draft.tracking === "auto" ? 0 : draft.tracking}
                oninput={(e) => {
                  const v = Number(e.currentTarget.value);
                  scaleState.draft.tracking = Number.isFinite(v) ? v : 0;
                }}
                aria-label={tx("Межбуквенный интервал", "Tracking")}
              />
              <button
                class="num-arrow"
                type="button"
                aria-label="Increase tracking"
                onclick={() => stepField('tracking', 1, -0.1, 0.2)}
              ><Icon name="chevron-down" size={12} class="up" /></button>
            </div>
          </div>
        </div>
      </div>

      {#if row("h1") && row("h3") && row("body")}
        <div class="preview">
          <p
            class="preview__h1"
            style="font-family: {row('h1')?.stack}; font-weight: {row('h1')?.weight}; font-size: {Math.min(row('h1')?.px ?? 32, 40)}px; line-height: {row('h1')?.lineHeight}; letter-spacing: {row('h1')?.tracking}em;"
          >{tx("Типографика", "Typography")}</p>
          <p
            class="preview__h3"
            style="font-family: {row('h3')?.stack}; font-weight: {row('h3')?.weight}; font-size: {Math.min(row('h3')?.px ?? 20, 22)}px; line-height: {row('h3')?.lineHeight}; letter-spacing: {row('h3')?.tracking}em;"
          >{tx("Съешь же ещё этих мягких французских булок", "The quick brown fox jumps over the lazy dog")}</p>
          <p
            class="preview__body"
            style="font-family: {row('body')?.stack}; font-weight: {row('body')?.weight}; font-size: {row('body')?.px}px; line-height: {row('body')?.lineHeight}; letter-spacing: {row('body')?.tracking}em;"
          >{tx("Да выпей чаю: ё, ₽, № — 0123456789", "Five boxing wizards jump quickly: & @ $ — 0123456789")}</p>
        </div>
      {/if}

      <div class="table-wrap">
        <table class="scale-table">
          <thead>
            <tr>
              <th>Step</th>
              <th>px</th>
              <th>rem</th>
              <th>{tx("Вес", "Weight")}</th>
              <th>lh</th>
              <th>em</th>
              <th>{tx("Шрифт", "Font")}</th>
            </tr>
          </thead>
          <tbody>
            {#each rows as r, i (r.step)}
              <tr class="scale-row" style="animation-delay: {i * 45 + 70}ms">
                <td class="step">{r.step}</td>
                <td class="num-cell">{r.px}</td>
                <td class="num-cell muted">{r.rem}</td>
                <td class="num-cell">
                  {r.weight}
                  {#if r.snaps.length}
                    <span class="snap">{r.snaps[0].requested}→{r.snaps[0].actual}</span>
                  {/if}
                </td>
                <td class="num-cell">{r.lineHeight}</td>
                <td class="num-cell muted">{r.tracking}</td>
                <td class="font-cell" class:muted={r.font === "body"}>{r.family}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>

    <footer class="scale__foot">
      <button class="foot-btn accent" onclick={() => copy("css")}>
        <Icon name="copy" size={14} />CSS
      </button>
      <button class="foot-btn" onclick={() => copy("tw")}>
        <Icon name="copy" size={14} />Tailwind
      </button>
      <button class="foot-btn" onclick={() => copy("json")}>
        <Icon name="copy" size={14} />JSON
      </button>
      <button class="foot-btn" onclick={download}>
        <Icon name="download" size={14} />.md
      </button>
    </footer>
  </div>
{/if}

<style>
  .scale-scrim {
    position: fixed;
    inset: 0;
    z-index: 74;
    border: none;
    padding: 0;
    background: var(--scrim);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    cursor: default;
    animation: scale-fade 260ms ease;
  }
  @keyframes scale-fade { from { opacity: 0; } to { opacity: 1; } }
  .scale-panel {
    position: fixed;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    z-index: 75;
    width: min(560px, calc(100vw - 32px));
    height: min(860px, calc(100vh - 48px));
    display: flex;
    flex-direction: column;
    border-radius: var(--r-lg);
    overflow: hidden;
    box-shadow: var(--shadow-ambient);
    outline: none;
    animation: scale-in 380ms var(--ms-dock-ease);
  }
  @keyframes scale-in {
    from { opacity: 0; transform: translate(-50%, -50%) scale(0.96); }
    to { opacity: 1; transform: translate(-50%, -50%) scale(1); }
  }
  .scale__top {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 18px 18px 14px;
    border-bottom: 1px solid var(--line);
    flex: 0 0 auto;
  }
  .scale__title { flex: 1 1 auto; min-width: 0; }
  .scale__title h2 { margin: 0; font: 500 16px/1.3 var(--font-ui); }
  .scale__title span {
    display: block;
    font: 400 11px/1.4 var(--font-mono);
    color: var(--muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .icon-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    flex: 0 0 auto;
    border-radius: var(--r-sm);
    border: 1px solid var(--line);
    background: transparent;
    color: var(--ink);
    cursor: pointer;
    transition: border-color var(--t-fast) var(--ease-out), color var(--t-fast) var(--ease-out), transform var(--t-fast) var(--ease-out);
  }
  .icon-btn:hover { border-color: color-mix(in srgb, var(--iris) 50%, var(--line)); color: var(--iris); }
  .icon-btn:active { transform: scale(0.94); }

  .scale__body { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 14px 18px 18px; }

  .ctrls { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 14px; }
  .ctrl { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
  .ctrl--wide { flex: 1 1 100%; }
  .ctrl__label {
    font: 500 9px/1 var(--font-mono);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .ctrl input[type="range"] { width: 100%; accent-color: var(--iris); }
  .select-wrap { position: relative; display: inline-flex; }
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
  }
  .select-wrap :global(.chev) {
    position: absolute;
    right: 9px;
    top: 50%;
    transform: translateY(-50%);
    pointer-events: none;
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
  .pair { display: inline-flex; align-items: center; gap: 6px; }
  .mini {
    padding: 7px 11px;
    border-radius: var(--r-pill);
    border: 1px solid var(--line);
    background: transparent;
    color: var(--muted);
    font: 500 11px/1 var(--font-ui);
    cursor: pointer;
    transition: background var(--t-fast) var(--ease-out), color var(--t-fast) var(--ease-out);
  }
  .mini.on { background: var(--ink); border-color: var(--ink); color: var(--bg); }

  /* FIX: stepper arrows — compact, background-free, step = 0.1.
     Native spinners are hidden; our own chevrons sit beside the field.
     The field is narrow (54px) so the whole stepper stays tidy. */
  .num-wrap {
    display: inline-flex;
    align-items: center;
    gap: 0;
    border-radius: var(--r-sm);
    border: 1px solid var(--line);
    background: var(--field);
    overflow: hidden;
  }
  .num {
    width: 54px;
    padding: 7px 4px;
    border: none;
    background: transparent;
    color: var(--ink);
    font: 400 12px/1 var(--font-ui);
    outline: none;
    text-align: center;
    -moz-appearance: textfield;
  }
  .num::-webkit-inner-spin-button,
  .num::-webkit-outer-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }
  .num:focus { background: color-mix(in srgb, var(--iris) 6%, transparent); }
  .num-arrow {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 28px;
    padding: 0;
    border: none;
    border-radius: 0;
    background: transparent;
    color: var(--muted);
    cursor: pointer;
    transition: background var(--t-fast) var(--ease-out), color var(--t-fast) var(--ease-out);
  }
  .num-arrow:hover { background: var(--glass); color: var(--iris); }
  .num-arrow:active { background: color-mix(in srgb, var(--iris) 12%, transparent); }
  .num-arrow :global(.up) { transform: rotate(180deg); }

  .preview {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 16px;
    border-radius: var(--r-md);
    background: var(--field);
    border: 1px solid var(--line);
    margin-bottom: 14px;
    overflow: hidden;
  }
  .preview p { margin: 0; color: var(--ink); overflow-wrap: anywhere; }
  .preview__body { color: var(--muted); }

  .table-wrap { overflow-x: auto; border-radius: var(--r-md); border: 1px solid var(--line); }
  .scale-table { width: 100%; border-collapse: collapse; font: 400 12px/1.4 var(--font-ui); }
  .scale-table th {
    text-align: left;
    padding: 9px 10px;
    background: var(--field);
    border-bottom: 1px solid var(--line);
    font: 500 9px/1 var(--font-mono);
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--muted);
    white-space: nowrap;
  }
  .scale-table td { padding: 9px 10px; border-bottom: 1px solid var(--line); white-space: nowrap; }
  .scale-table tr:last-child td { border-bottom: none; }
  .step { font: 500 12px/1 var(--font-mono); color: var(--iris); }
  .num-cell { font-variant-numeric: tabular-nums; }
  .muted { color: var(--muted); }
  .font-cell { max-width: 150px; overflow: hidden; text-overflow: ellipsis; }
  .snap {
    margin-left: 6px;
    padding: 2px 6px;
    border-radius: var(--r-pill);
    background: color-mix(in srgb, var(--amber) 16%, transparent);
    color: var(--amber);
    font: 500 9px/1.4 var(--font-mono);
  }

  .scale__foot {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding: 14px 18px;
    border-top: 1px solid var(--line);
    flex: 0 0 auto;
  }
  .foot-btn {
    flex: 1 1 auto;
    min-width: 84px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    padding: 11px 12px;
    border-radius: var(--r-sm);
    border: 1px solid var(--line);
    background: transparent;
    font: 500 12px/1 var(--font-ui);
    color: var(--ink);
    cursor: pointer;
    transition: border-color var(--t-fast) var(--ease-out), color var(--t-fast) var(--ease-out), background var(--t-fast) var(--ease-out), transform var(--t-fast) var(--ease-out);
  }
  .foot-btn:hover { border-color: color-mix(in srgb, var(--iris) 50%, var(--line)); color: var(--iris); }
  .foot-btn:active { transform: scale(0.98); }
  .foot-btn.accent { border-color: color-mix(in srgb, var(--iris) 45%, var(--line)); color: var(--iris); }
  .foot-btn.accent:hover { background: color-mix(in srgb, var(--iris) 10%, transparent); }

  @media (max-width: 767px) {
    .scale-panel {
      top: auto;
      left: 0;
      right: 0;
      bottom: 0;
      transform: none;
      width: 100%;
      height: auto;
      max-height: 85vh;
      border-radius: var(--r-lg) var(--r-lg) 0 0;
      animation: scale-up 320ms var(--ms-dock-ease);
    }
    @keyframes scale-up {
      from { opacity: 0; transform: translateY(24px); }
      to { opacity: 1; transform: none; }
    }
    .scale__top { padding: 14px 14px 12px; }
    .scale__body { padding: 12px 14px 16px; }
    .scale__foot { padding: 12px 14px calc(12px + env(safe-area-inset-bottom, 0px)); }
    .foot-btn { min-width: 72px; padding: 10px 8px; font-size: 11px; }
  }
</style>