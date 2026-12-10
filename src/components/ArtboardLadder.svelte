<script lang="ts">
  import { untrack } from "svelte";
  import type { BridgeVariant } from "$core/types";
  import { buildHierarchy } from "$core/hierarchy";
  import { contrastRatio, wcagBadge } from "$core/contrast";
  import { buildCssSnippet } from "$core/css";
  import {
    appState, closeArtboard, getFont, showToast, buildShareUrl
  } from "../stores/app.svelte";
  import { t, tx, localeState } from "../stores/locale.svelte";
  import { ensureFontsForPlan, type FontStatus } from "../lib/fallback-guard";
  import { copyText } from "../lib/clipboard";
  import { exportSystemPng } from "../lib/export-png";
  import { themeColors } from "../lib/theme";
  import Icon from "./Icon.svelte";
  import TierBadge from "./TierBadge.svelte";
  import BridgeToggle from "./BridgeToggle.svelte";
  import { helpTip } from "../actions/helpTip";

  const PRESETS = {
    ru: {
      h1: "Типографика",
      h2: "Система из четырёх уровней",
      h3: "Съешь же ещё этих мягких французских булок, да выпей чаю",
      h4: "Подзаголовок: ритм, контраст, иерархия",
      h5: "Мелкий заголовок для карточек и форм",
      h6: "Служебный уровень — метки и подписи",
      body: "Шрифт — это интерфейс чтения. Проверьте ё, ₽, № и цифры 0123456789 в реальном тексте: абзац должен дышать, а строка — держать ритм на любой ширине макета."
    },
    en: {
      h1: "Typography",
      h2: "A system of four tiers",
      h3: "The quick brown fox jumps over the lazy dog",
      h4: "Subheading: rhythm, contrast, hierarchy",
      h5: "Minor heading for cards and forms",
      h6: "Utility tier — labels and captions",
      body: "Type is the interface of reading. Test real copy with numerals 0123456789, symbols & @ $ and punctuation: paragraphs should breathe and lines should keep their rhythm at any measure."
    }
  } as const;

  type SampleLang = "ru" | "en" | "custom";

  let lang = $state<SampleLang>("ru");
  let customText = $state("");
  let h1Size = $state(56);
  let bodySize = $state(16);
  let fg = $state("#0D1220");
  let bg = $state("#F5F7FA");
  let viewport = $state<"desktop" | "mobile">("desktop");
  let bridgeVariant = $state<BridgeVariant>("accent");
  let fontState = $state<FontStatus | "loading">("loading");
  let closeRef = $state<HTMLButtonElement | null>(null);
  let loadToken = 0;

  /* Detect coarse screen (phone/tablet) to set default viewport. */
  let coarse = $state(window.innerWidth <= 767);
  $effect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const on = () => (coarse = mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  });

  const m = $derived(appState.artboard.match);
  const open = $derived(appState.artboard.open);
  const plan = $derived(m?.tier_plan ?? null);

  $effect(() => {
    const match = appState.artboard.match;
    if (!match || !appState.artboard.open) return;
    const colors = themeColors();
    fg = colors.fg;
    bg = colors.bg;
    bridgeVariant = match.tier_plan.bridge.variant;
    lang = untrack(() => localeState.current);
    /* Default viewport depends on screen size: mobile on phone, desktop on PC. */
    viewport = coarse ? "mobile" : "desktop";
    const token = ++loadToken;
    fontState = "loading";
    const accent = getFont(match.tier_plan.display.slug);
    const body = getFont(match.tier_plan.body.slug);
    if (accent && body) {
      ensureFontsForPlan(accent, body, match.tier_plan).then((r) => {
        if (token === loadToken) fontState = r.status;
      });
    } else {
      fontState = "error";
    }
    queueMicrotask(() => closeRef?.focus());
  });

  $effect(() => {
    if (!appState.artboard.open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeArtboard();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const bridgeWeight = $derived.by(() => {
    if (!plan) return 600;
    return bridgeVariant === plan.bridge.variant
      ? plan.bridge.weight
      : (plan.bridge.alt?.weight ?? plan.bridge.weight);
  });

  const bridgeFont = $derived.by(() => {
    if (!plan) return "";
    return bridgeVariant === "accent" ? plan.display.font : plan.body.font;
  });

  const bridgeStack = $derived.by(() => {
    if (!m) return "";
    return bridgeVariant === "accent" ? m.css.display : m.css.body;
  });

  const hierarchy = $derived.by(() => {
    if (!plan) return [];
    return buildHierarchy(
      h1Size,
      bodySize,
      { display: plan.display.weight, bridge: bridgeWeight, subhead: plan.subhead.weight, body: 400 },
      viewport
    );
  });

  const ratio = $derived(contrastRatio(fg, bg));
  const badge = $derived(wcagBadge(ratio));

  function textFor(level: string): string {
    const uiLang = localeState.current;
    if (lang === "custom") {
      return customText.trim() || PRESETS[uiLang][level as keyof (typeof PRESETS)["ru"]];
    }
    return PRESETS[lang][level as keyof (typeof PRESETS)["ru"]];
  }

  function stackFor(level: string): string {
    if (!m) return "";
    if (level === "h1" || level === "h2") return m.css.display;
    if (level === "h3") return bridgeStack;
    if (level === "body") return m.css.body;
    return m.css.subhead;
  }

  function fontFor(level: string): string {
    if (!plan) return "";
    if (level === "h1" || level === "h2") return plan.display.font;
    if (level === "h3") return bridgeFont;
    if (level === "body") return plan.body.font;
    return plan.subhead.font;
  }

  function snapsFor(level: string) {
    if (!plan) return [];
    if (level === "h1" || level === "h2") return plan.display.snaps;
    if (level === "h3") return bridgeVariant === plan.bridge.variant ? plan.bridge.snaps : [];
    if (level === "body") return [];
    return plan.subhead.snaps;
  }

  function resetColors() {
    const c = themeColors();
    fg = c.fg;
    bg = c.bg;
  }

  function currentTexts(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const s of hierarchy) out[s.level] = textFor(s.level);
    return out;
  }

  async function copyCss() {
    if (!m) return;
    const ok = await copyText(buildCssSnippet(m, { h1Size, bodySize, ratio: viewport }));
    showToast(ok ? t("toast.copied_css") : t("toast.copy_failed"));
  }

  async function copyLink() {
    if (!m) return;
    const ok = await copyText(buildShareUrl(m));
    showToast(ok ? t("toast.copied_link") : t("toast.copy_failed"));
  }

  let exporting = $state(false);
  async function exportPng() {
    if (!m || exporting) return;
    exporting = true;
    try {
      const res = await exportSystemPng({
        match: m, texts: currentTexts(), h1Size, bodySize, fg, bg, ratio: viewport,
        bridge: { font: bridgeFont, weight: bridgeWeight, stack: bridgeStack }
      });
      showToast(res === "copied" ? t("toast.copied_png") : t("toast.downloaded_png"));
    } catch {
      showToast(t("toast.copy_failed"));
    } finally {
      exporting = false;
    }
  }
</script>

{#if open && m && plan}
  <div class="artboard" role="dialog" aria-modal="true" aria-label="{t('artboard.title')}: {plan.display.font} × {plan.body.font}">

    <!-- FLOATING EDITOR PANEL. -->
    <div class="artboard__top-wrap">
      <div class="artboard__top glass-strong">
        <header class="artboard__bar">
          <button
            bind:this={closeRef}
            class="icon-btn"
            onclick={closeArtboard}
            aria-label={t("a11y.close")}
            use:helpTip={{ title: t("tips.close.title"), body: t("tips.close.body"), delay: 1500 }}
          ><Icon name="x" size={17} /></button>

          <div class="artboard__title">
            <strong>{plan.display.font} × {plan.body.font}</strong>
            <span class="score-chip" class:perfect={m.tier === "perfect"}>{m.score}</span>
          </div>

          <div class="artboard__actions">
            <button class="text-btn" onclick={copyCss}><Icon name="copy" size={14} />{t("artboard.css")}</button>
            <button class="text-btn" onclick={exportPng} disabled={exporting}>
              <Icon name={exporting ? "loader" : "image"} size={14} />{t("artboard.png")}
            </button>
            <button
              class="icon-btn"
              onclick={copyLink}
              aria-label={t("a11y.link")}
              use:helpTip={{ title: t("tips.link.title"), body: t("tips.link.body"), delay: 1500 }}
            ><Icon name="link" size={16} /></button>
          </div>
        </header>

        <div class="controls">
          <div class="segmented" role="group" aria-label="Sample language">
            <button class:active={lang === "ru"} onclick={() => (lang = "ru")}>{t("artboard.ru")}</button>
            <button class:active={lang === "en"} onclick={() => (lang = "en")}>{t("artboard.en")}</button>
            <button class:active={lang === "custom"} onclick={() => (lang = "custom")}>{t("artboard.custom")}</button>
          </div>

          {#if lang === "custom"}
            <input
              class="custom-input"
              type="text"
              bind:value={customText}
              placeholder={t("artboard.custom_placeholder")}
              aria-label={t("artboard.custom")}
            />
          {/if}

          <label class="range">
            <span>{tx("Размер", "Size")} <b>{h1Size}px</b></span>
            <input type="range" min="40" max="96" step="1" bind:value={h1Size} />
          </label>

          <label class="range">
            <span>{t("artboard.body")} <b>{bodySize}px</b></span>
            <input type="range" min="14" max="20" step="1" bind:value={bodySize} />
          </label>

          <label class="color">
            <span>{t("artboard.fg")}</span>
            <input type="color" bind:value={fg} aria-label={t("artboard.fg")} />
          </label>

          <label class="color">
            <span>{t("artboard.bg")}</span>
            <input type="color" bind:value={bg} aria-label={t("artboard.bg")} />
          </label>

          <span class="contrast-pill" class:ok={badge !== "fail"} class:bad={badge === "fail"} title={t("artboard.contrast")}>
            {ratio.toFixed(2)} · {badge === "fail" ? "FAIL" : badge}
          </span>

          <button
            class="icon-btn"
            onclick={resetColors}
            aria-label={t("a11y.reset_colors")}
            use:helpTip={{ title: t("tips.reset_colors.title"), body: t("tips.reset_colors.body"), delay: 1500 }}
          ><Icon name="refresh" size={15} /></button>

          <div class="segmented" role="group" aria-label="Viewport">
            <button class:active={viewport === "desktop"} onclick={() => (viewport = "desktop")}>{t("artboard.desktop")}</button>
            <button class:active={viewport === "mobile"} onclick={() => (viewport = "mobile")}>{t("artboard.mobile")}</button>
          </div>
        </div>
      </div>
    </div>

    <div class="artboard__scroll">
      {#if fontState === "loading"}
        <p class="font-note"><Icon name="loader" size={13} />{t("artboard.loading")}</p>
      {:else if fontState !== "verified"}
        <p class="font-note warn"><Icon name="alert" size={13} />{t("artboard.fallback")}</p>
      {/if}

      <!-- Specimen width depends on viewport state:
           - desktop: same width as the floating editor panel (min(1100px, 100vw - 24px))
           - mobile: smartphone format (390px on desktop, calc(100vw - 32px) on phone)
           - desktop on phone: 16:9 horizontal monitor format -->
      <div
        class="specimen"
        class:specimen--desktop={viewport === 'desktop'}
        class:specimen--mobile={viewport === 'mobile'}
        style="background: {bg}; color: {fg};"
      >
        {#each hierarchy as step (step.level)}
          <div class="ladder__row">
            <div class="ladder__meta">
              <TierBadge font={fontFor(step.level)} weight={step.weight} snaps={snapsFor(step.level)} />
              <span class="ladder__size">{Math.round(step.size * 10) / 10}px</span>
              {#if step.level === "h3" && plan.bridge.alt}
                <BridgeToggle {plan} value={bridgeVariant} onchange={(v) => (bridgeVariant = v)} />
              {/if}
            </div>
            <p style="font-family: {stackFor(step.level)}; font-weight: {step.weight}; font-size: {step.size}px; line-height: {step.lineHeight}; letter-spacing: {step.tracking}em;">
              {textFor(step.level)}
            </p>
          </div>
        {/each}
      </div>
    </div>
  </div>
{/if}

<style>
  .artboard {
    position: fixed;
    inset: 0;
    z-index: 70;
    background: var(--scrim);
    backdrop-filter: blur(28px) saturate(1.15);
    -webkit-backdrop-filter: blur(28px) saturate(1.15);
    display: flex;
    flex-direction: column;
    animation: art-in 320ms var(--ease-out) both;
  }
  @keyframes art-in { from { opacity: 0; } to { opacity: 1; } }

  /* FLOATING EDITOR PANEL — desktop. */
  .artboard__top-wrap {
    position: fixed;
    top: 12px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 71;
    width: min(1100px, calc(100vw - 24px));
    pointer-events: none;
  }
  .artboard__top {
    pointer-events: auto;
    border-radius: var(--r-lg);
    border: 1px solid var(--line);
    box-shadow: var(--shadow-ambient);
    overflow: hidden;
  }
  .artboard__bar {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 16px 8px;
  }
  .artboard__title {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    flex: 1;
    font: 500 15px/1.3 var(--font-ui);
  }
  .artboard__title strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; }
  .score-chip {
    padding: 3px 9px;
    border-radius: var(--r-pill);
    background: color-mix(in srgb, var(--amber) 16%, transparent);
    color: var(--amber);
    font: 700 11px/1.4 var(--font-mono);
    flex-shrink: 0;
  }
  .score-chip.perfect { background: color-mix(in srgb, var(--mint) 15%, transparent); color: var(--mint); }
  .artboard__actions { display: flex; align-items: center; gap: 8px; }
  .icon-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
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
  .text-btn {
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
    transition:
      border-color var(--t-fast) var(--ease-out),
      color var(--t-fast) var(--ease-out),
      transform var(--t-fast) var(--ease-out);
  }
  .text-btn:hover:not(:disabled) { border-color: color-mix(in srgb, var(--iris) 50%, var(--line)); color: var(--iris); }
  .text-btn:active:not(:disabled) { transform: scale(0.97); }
  .text-btn:disabled { opacity: 0.5; cursor: not-allowed; }
  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
    padding: 8px 16px 12px;
    min-width: 0;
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
    padding: 6px 11px;
    border: none;
    border-radius: var(--r-pill);
    background: transparent;
    font: 500 10px/1 var(--font-ui);
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--muted);
    cursor: pointer;
    transition: background var(--t-fast) var(--ease-out), color var(--t-fast) var(--ease-out);
  }
  .segmented button.active { background: var(--ink); color: var(--bg); }
  .custom-input {
    flex: 1;
    min-width: 180px;
    max-width: 100%;
    padding: 8px 12px;
    border-radius: var(--r-sm);
    border: 1px solid var(--line);
    background: var(--field);
    font: 400 13px/1.3 var(--font-ui);
    color: var(--ink);
    outline: none;
    transition: border-color var(--t-fast) var(--ease-out);
  }
  .custom-input:focus { border-color: color-mix(in srgb, var(--iris) 50%, var(--line)); }
  .range { display: flex; flex-direction: column; gap: 4px; }
  .range span {
    font: 500 9px/1 var(--font-mono);
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .range b { color: var(--ink); font-weight: 500; }
  .range input {
    width: 130px;
    accent-color: var(--iris);
    cursor: pointer;
  }
  .color { display: flex; align-items: center; gap: 7px; }
  .color span {
    font: 500 9px/1 var(--font-mono);
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .color input {
    width: 30px;
    height: 30px;
    padding: 0;
    border: 1px solid var(--line);
    border-radius: var(--r-pill);
    background: transparent;
    cursor: pointer;
    overflow: hidden;
  }
  .color input::-webkit-color-swatch-wrapper { padding: 2px; }
  .color input::-webkit-color-swatch { border: none; border-radius: var(--r-pill); }
  .color input::-moz-color-swatch { border: none; border-radius: var(--r-pill); }
  .contrast-pill {
    padding: 6px 11px;
    border-radius: var(--r-pill);
    font: 500 11px/1 var(--font-mono);
  }
  .contrast-pill.ok { background: color-mix(in srgb, var(--mint) 15%, transparent); color: var(--mint); }
  .contrast-pill.bad { background: color-mix(in srgb, var(--rose) 15%, transparent); color: var(--rose); }

  .artboard__scroll {
    flex: 1;
    overflow-y: auto;
    padding: 200px 20px 90px;
  }
  .font-note {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    margin: 0 auto 16px;
    font: 400 11px/1 var(--font-mono);
    color: var(--muted);
    max-width: 1100px;
  }
  .font-note.warn { color: var(--amber); }

  /* Specimen: width depends on viewport state.
     All borders use var(--line) for consistent opacity. */
  .specimen {
    margin: 0 auto;
    min-width: 0;
    padding: clamp(22px, 4vw, 48px);
    border-radius: var(--r-lg);
    border: 1px solid var(--line);
    display: flex;
    flex-direction: column;
    gap: 30px;
    animation: specimen-in 520ms var(--ease-out) both;
    transition:
      max-width 420ms var(--ease-inout),
      aspect-ratio 420ms var(--ease-inout),
      background 300ms ease,
      color 300ms ease;
  }
  @keyframes specimen-in {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: none; }
  }

  /* Desktop viewport: same width as the floating editor panel. */
  .specimen--desktop {
    max-width: min(1100px, calc(100vw - 24px));
  }

  /* Mobile viewport: smartphone format. */
  .specimen--mobile {
    max-width: 390px;
  }

  .ladder__row { display: grid; gap: 8px; min-width: 0; }
  .ladder__meta { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; opacity: 0.9; min-width: 0; }
  .ladder__size { font: 400 10px/1 var(--font-mono); color: var(--muted); }
  .ladder__row p { margin: 0; min-width: 0; overflow-wrap: anywhere; }

  /* FLOATING EDITOR PANEL — phone. */
  @media (max-width: 767px) {
    .artboard__top-wrap {
      top: 8px;
      width: calc(100vw - 16px);
    }
    .artboard__bar {
      flex-wrap: wrap;
      padding: 10px 12px 6px;
      gap: 8px;
    }
    .controls {
      padding: 6px 12px 10px;
      gap: 8px;
    }
    .range input { width: 110px; }
    .artboard__scroll {
      padding: 220px 14px 80px;
    }

    /* On phone: desktop viewport becomes 16:9 horizontal monitor format. */
    .specimen--desktop {
      aspect-ratio: 16/9;
      max-width: 100%;
    }

    /* On phone: mobile viewport is full width minus margins. */
    .specimen--mobile {
      max-width: calc(100vw - 32px);
    }
  }
</style>