<script lang="ts">
  import type { Match } from "$core/types";
  import { buildCssSnippet } from "$core/css";
  import { buildChecklist } from "$core/checklist";
  import { contrastRatio } from "$core/contrast";
  import { appState, buildShareUrl, showToast } from "../stores/app.svelte";
  import { openScale } from "../stores/scale.svelte";
  import { t, tx, localeState } from "../stores/locale.svelte";
  import { copyText } from "../lib/clipboard";
  import { exportSystemPng } from "../lib/export-png";
  import { systemsToMarkdown } from "../lib/save-markdown";
  import { themeColors } from "../lib/theme";
  import Icon from "./Icon.svelte";
  import { helpTip } from "../actions/helpTip";

  let { match }: { match: Match } = $props();
  let open = $state(false);
  let placed = $state(false);
  let busy = $state(false);
  let root = $state<HTMLDivElement | null>(null);
  let triggerRef = $state<HTMLButtonElement | null>(null);
  let listRef = $state<HTMLUListElement | null>(null);
  let mx = $state(0);
  let my = $state(0);
  let above = $state(false);

  const MENU_W = 196;

  /* The card owns a backdrop-filter, which makes it a BACKDROP ROOT: a menu
     inside it can only sample the card, never the page — that is why the old
     panel looked like a flat dark sheet. Teleported to <body>, the menu blurs
     the real page behind it, exactly like every other glass surface. */
  function portal(node: HTMLElement) {
    document.body.appendChild(node);
    return { destroy() { node.remove(); } };
  }

  function place() {
    const b = triggerRef;
    const list = listRef;
    if (!b || !list) return;
    const r = b.getBoundingClientRect();
    const h = list.offsetHeight || 240;
    const vv = window.visualViewport;
    const viewH = vv ? vv.offsetTop + vv.height : window.innerHeight;
    const below = viewH - r.bottom - 12;
    above = below < h && r.top - 12 > below;
    mx = Math.round(Math.max(12, Math.min(r.right - MENU_W, window.innerWidth - MENU_W - 12)));
    my = Math.round(above ? Math.max(12, r.top - 6 - h) : r.bottom + 6);
    placed = true;
  }

  $effect(() => {
    if (!open) { placed = false; return; }
    if (!listRef) return;
    place();
    const update = () => place();
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (root?.contains(target) || listRef?.contains(target)) return;
      open = false;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      open = false;
      triggerRef?.focus();
    };
    window.addEventListener("pointerdown", onDown, true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  });

  async function copyCss() {
    const ok = await copyText(buildCssSnippet(match));
    showToast(ok ? t("toast.copied_css") : t("toast.copy_failed"));
    open = false;
  }

  async function copyLink() {
    const ok = await copyText(buildShareUrl(match));
    showToast(ok ? t("toast.copied_link") : t("toast.copy_failed"));
    open = false;
  }

  async function copyPng() {
    if (busy) return;
    busy = true;
    open = false;
    try {
      const { fg, bg } = themeColors();
      const loc = localeState.current;
      const texts =
        loc === "ru"
          ? {
              h1: "Типографика", h2: "Система из четырёх уровней",
              h3: "Съешь же ещё этих мягких французских булок, да выпей чаю",
              h4: "Подзаголовок: ритм, контраст, иерархия",
              h5: "Мелкий заголовок для карточек и форм",
              h6: "Служебный уровень — метки и подписи",
              body: "Шрифт — это интерфейс чтения. Проверьте ё, ₽, № и цифры 0123456789 в реальном тексте."
            }
          : {
              h1: "Typography", h2: "A system of four tiers",
              h3: "The quick brown fox jumps over the lazy dog",
              h4: "Subheading: rhythm, contrast, hierarchy",
              h5: "Minor heading for cards and forms",
              h6: "Utility tier — labels and captions",
              body: "Type is the interface of reading. Test real copy with numerals 0123456789 and symbols & @ $."
            };
      const res = await exportSystemPng({
        match, texts, h1Size: 56, bodySize: 16, fg, bg, ratio: "desktop",
        bridge: { font: match.tier_plan.bridge.font, weight: match.tier_plan.bridge.weight, stack: match.css.bridge }
      });
      showToast(res === "copied" ? t("toast.copied_png") : t("toast.downloaded_png"));
    } catch {
      showToast(t("toast.copy_failed"));
    } finally {
      busy = false;
    }
  }

  async function copyChecklist() {
    const { fg, bg } = themeColors();
    const items = buildChecklist({
      plan: match.tier_plan,
      contrastRatio: contrastRatio(fg, bg),
      viewportsViewed: 0,
      hasCustomText: false,
      langFocus: appState.langFocus,
      toneSelected: appState.tone !== "any"
    });
    const loc = localeState.current;
    const text =
      "Skalix — checklist\n" +
      items.map((i) => `${i.ok ? "✓" : "○"} ${loc === "ru" ? i.label_ru : i.label_en}`).join("\n");
    const ok = await copyText(text);
    showToast(ok ? t("toast.copied_checklist") : t("toast.copy_failed"));
    open = false;
  }

  async function copyMarkdown() {
    const ok = await copyText(systemsToMarkdown([match], localeState.current));
    showToast(ok ? t("toast.copied_markdown") : t("toast.copy_failed"));
    open = false;
  }

  function showScale() {
    open = false;
    openScale(match);
  }
</script>

<div class="copy-menu" bind:this={root}>
  <button
    bind:this={triggerRef}
    class="copy-menu__trigger"
    aria-haspopup="menu"
    aria-expanded={open}
    aria-label={t("a11y.export")}
    onclick={() => (open = !open)}
    use:helpTip={{ title: t("tips.export.title"), body: t("tips.export.body"), delay: 1500 }}
  >
    <Icon name={busy ? "loader" : "copy"} size={15} />
    <Icon name="chevron-down" size={12} />
  </button>
</div>

<div class="copy-host">
  {#if open}
    <ul
      bind:this={listRef}
      use:portal
      class="copy-menu__list glass-strong"
      class:open={placed}
      class:above
      role="menu"
      aria-label={t("a11y.export")}
      style="left: {mx}px; top: {my}px"
    >
      <li role="none"><button role="menuitem" onclick={copyCss}><Icon name="copy" size={15} />{t("copy.css")}</button></li>
      <li role="none"><button role="menuitem" onclick={copyLink}><Icon name="link" size={15} />{t("copy.link")}</button></li>
      <li role="none"><button role="menuitem" onclick={copyPng}><Icon name="image" size={15} />{t("copy.png")}</button></li>
      <li role="none"><button role="menuitem" onclick={copyChecklist}><Icon name="checklist" size={15} />{t("copy.checklist")}</button></li>
      <li role="none"><button role="menuitem" onclick={copyMarkdown}><Icon name="file-text" size={15} />{t("copy.markdown")}</button></li>
      <li role="none">
        <button role="menuitem" onclick={showScale} aria-label={tx("Открыть калькулятор шкалы", "Open scale calculator")}>
          <Icon name="scale" size={15} />{tx("Шкала", "Scale")}
        </button>
      </li>
    </ul>
  {/if}
</div>

<style>
  .copy-menu { position: relative; }
  .copy-host { display: contents; }
  .copy-menu__trigger {
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 8px 11px;
    border-radius: var(--r-sm);
    border: 1px solid var(--line);
    background: transparent;
    color: var(--ink);
    cursor: pointer;
    transition:
      border-color var(--t-fast) var(--ease-out),
      color var(--t-fast) var(--ease-out),
      transform var(--t-fast) var(--ease-out);
  }
  .copy-menu__trigger:hover {
    border-color: color-mix(in srgb, var(--iris) 50%, var(--line));
    color: var(--iris);
  }
  .copy-menu__trigger:active { transform: scale(0.96); }
  /* Body-level frosted panel: real blur of the page, not a dark film. */
  .copy-menu__list {
    position: fixed;
    z-index: 57;
    width: 196px;
    padding: 5px;
    margin: 0;
    list-style: none;
    border-radius: var(--r-md);
    background: var(--surface);
    backdrop-filter: blur(22px) saturate(1.25);
    -webkit-backdrop-filter: blur(22px) saturate(1.25);
    border: 1px solid var(--line);
    box-shadow: var(--shadow-ambient);
    opacity: 0;
    transform: translateY(-5px) scale(0.98);
    transform-origin: top right;
    transition:
      opacity var(--ms-swap, 180ms) var(--ms-swap-ease, cubic-bezier(0.23, 1, 0.32, 1)),
      transform 260ms var(--ms-dock-ease, cubic-bezier(0.16, 1, 0.3, 1));
  }
  .copy-menu__list.above { transform-origin: bottom right; transform: translateY(5px) scale(0.98); }
  .copy-menu__list.open { opacity: 1; transform: none; }
  .copy-menu__list button {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    text-align: left;
    padding: 9px 11px;
    border-radius: 9px;
    border: none;
    background: transparent;
    color: var(--ink);
    font: 400 13px/1.3 var(--font-ui);
    cursor: pointer;
    transition: background var(--t-fast) var(--ease-out), color var(--t-fast) var(--ease-out);
  }
  .copy-menu__list button:hover {
    background: color-mix(in srgb, var(--iris) 14%, transparent);
    color: var(--iris);
  }
  @media (pointer: coarse), (max-width: 767px) {
    .copy-menu__list {
      backdrop-filter: blur(26px) saturate(1.3);
      -webkit-backdrop-filter: blur(26px) saturate(1.3);
    }
  }
  @supports not ((backdrop-filter: blur(16px)) or (-webkit-backdrop-filter: blur(16px))) {
    .copy-menu__list { background: var(--glass-strong-solid); }
  }
  @media (prefers-reduced-motion: reduce) {
    .copy-menu__list { transition: none; }
  }
</style>