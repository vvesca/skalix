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
  let root = $state<HTMLDivElement | null>(null);
  let busy = $state(false);

  $effect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (root && !root.contains(e.target as Node)) open = false;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") open = false;
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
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

  {#if open}
    <ul class="copy-menu__list glass-strong" role="menu">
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
  .copy-menu__list {
    position: absolute;
    top: calc(100% + 6px);
    right: 0;
    z-index: 40;
    min-width: 190px;
    padding: 5px;
    margin: 0;
    list-style: none;
    border-radius: var(--r-md);
    box-shadow: var(--shadow-ambient);
    animation: menu-in 220ms var(--ease-out) both;
  }
  @keyframes menu-in {
    from { opacity: 0; transform: translateY(-4px); }
    to { opacity: 1; transform: none; }
  }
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
    transition: background var(--t-fast) var(--ease-out);
  }
  .copy-menu__list button:hover { background: color-mix(in srgb, var(--iris) 12%, transparent); }
</style>