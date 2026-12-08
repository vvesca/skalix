<script lang="ts">
  import {
    appState, closeSaved, openArtboard, openCompare, removeSaved, clearSaved, pairKey, showToast
  } from "../stores/app.svelte";
  import { scaleState, openScale } from "../stores/scale.svelte";
  import { t, tx, localeState } from "../stores/locale.svelte";
  import { systemsToMarkdown } from "../lib/save-markdown";
  import { downloadMarkdown } from "../lib/download-md";
  import Icon from "./Icon.svelte";
  import { helpTip } from "../actions/helpTip";

  $effect(() => {
    if (!appState.savedOpen) return;
    const onKey = (e: KeyboardEvent) => {
      // Compare and the scale drawer own Esc first — the drawer stays beneath.
      if (e.key === "Escape" && !appState.compareOpen && !scaleState.open) closeSaved();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function downloadAll() {
    if (!appState.saved.length) return;
    downloadMarkdown(systemsToMarkdown(appState.saved, localeState.current), "skalix-systems");
    showToast(t("toast.downloaded_md"));
  }
</script>

{#if appState.savedOpen}
  <button class="scrim" onclick={closeSaved} aria-label={t("a11y.close")} tabindex="-1"></button>
  <div class="drawer glass-strong" role="dialog" aria-modal="true" aria-label={t("saved.title")}>
    <header class="drawer__header">
      <h2>{t("saved.title")}</h2>
      <span class="drawer__count">{appState.saved.length}</span>
      <button
        class="icon-btn"
        onclick={closeSaved}
        aria-label={t("a11y.close")}
        use:helpTip={{ title: t("tips.close.title"), body: t("tips.close.body"), delay: 1500 }}
      ><Icon name="x" size={16} /></button>
    </header>
    <div class="drawer__list">
      {#if appState.saved.length === 0}
        <div class="drawer__empty">
          <Icon name="bookmark" size={26} />
          <h3>{t("saved.empty")}</h3>
          <p>{t("saved.empty_hint")}</p>
        </div>
      {:else}
        {#each appState.saved as s, i (pairKey(s))}
          <article class="saved-item" style="animation-delay: {Math.min(i * 45, 270) + 160}ms">
            <div class="saved-item__info">
              <strong>{s.tier_plan.display.font} × {s.tier_plan.body.font}</strong>
              <span class="saved-item__meta">
                <span class="dot" class:perfect={s.tier === "perfect"}></span>
                {s.score} · {new Date(s.savedAt).toLocaleDateString(localeState.current)}
              </span>
            </div>
            <button
              class="icon-btn"
              onclick={() => openArtboard(s)}
              aria-label={t("a11y.open")}
              use:helpTip={{ title: t("tips.open.title"), body: t("tips.open.body"), delay: 1500 }}
            ><Icon name="expand" size={14} /></button>
            <button
              class="icon-btn"
              onclick={() => openScale(s)}
              aria-label={tx("Открыть калькулятор шкалы", "Open scale calculator")}
            ><Icon name="scale" size={14} /></button>
            <button
              class="icon-btn danger"
              onclick={() => removeSaved(pairKey(s))}
              aria-label={t("a11y.remove")}
              use:helpTip={{ title: t("tips.remove.title"), body: t("tips.remove.body"), delay: 1500 }}
            ><Icon name="trash" size={14} /></button>
          </article>
        {/each}
      {/if}
    </div>
    <footer class="drawer__footer">
      <button
        class="footer-btn accent"
        onclick={openCompare}
        disabled={appState.saved.length < 2}
        title={appState.saved.length < 2 ? t("compare.need_two") : undefined}
        aria-label={t("a11y.compare")}
        use:helpTip={{ title: t("tips.compare.title"), body: t("tips.compare.body"), delay: 1500 }}
      >
        <Icon name="columns" size={14} />{t("saved.compare")}
      </button>
      <button class="footer-btn" onclick={downloadAll} disabled={!appState.saved.length}>
        <Icon name="download" size={14} />{t("saved.download")}
      </button>
      <button class="footer-btn danger" onclick={clearSaved} disabled={!appState.saved.length}>
        <Icon name="trash" size={14} />{t("saved.clear")}
      </button>
    </footer>
  </div>
{/if}

<style>
  .scrim {
    position: fixed;
    inset: 0;
    z-index: 64;
    border: none;
    background: var(--scrim);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    cursor: default;
    animation: fade-in 260ms ease both;
  }
  @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
  /* The panel SLIDES IN from the right edge: it starts fully outside the
     viewport (100% of its own width + the 16px gutter) and settles in place.
     base.css deliberately leaves .drawer out of the generic "rise" re-skin,
     so this transform is never overwritten. */
  .drawer {
    position: fixed;
    top: 16px;
    right: 16px;
    bottom: 16px;
    z-index: 65;
    width: min(420px, calc(100vw - 32px));
    display: flex;
    flex-direction: column;
    border-radius: var(--r-lg);
    overflow: hidden;
    box-shadow: var(--shadow-ambient);
    animation: drawer-in 460ms var(--ms-dock-ease);
  }
  @keyframes drawer-in {
    from { transform: translateX(calc(100% + 24px)); opacity: 0; }
    to { transform: none; opacity: 1; }
  }
  .drawer__header {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 18px 18px 14px;
    border-bottom: 1px solid var(--line);
  }
  .drawer__header h2 { margin: 0; font: 500 16px/1.3 var(--font-ui); flex: 1; }
  .drawer__count {
    padding: 3px 9px;
    border-radius: var(--r-pill);
    background: color-mix(in srgb, var(--iris) 13%, transparent);
    color: var(--iris);
    font: 500 11px/1.4 var(--font-mono);
  }
  .drawer__list { flex: 1; overflow-y: auto; padding: 12px; }
  .drawer__empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    padding: 60px 20px;
    text-align: center;
    color: var(--muted);
  }
  .drawer__empty h3 { margin: 0; font: 500 15px/1.3 var(--font-ui); color: var(--ink); }
  .drawer__empty p { margin: 0; font: 300 13px/1.5 var(--font-ui); }
  .saved-item {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px;
    border-radius: var(--r-md);
    border: 1px solid var(--line);
    background: var(--field);
    margin-bottom: 8px;
    transition: border-color var(--t-fast) var(--ease-out);
  }
  .saved-item:hover { border-color: color-mix(in srgb, var(--iris) 35%, var(--line)); }
  .saved-item__info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
  .saved-item__info strong {
    font: 500 13px/1.35 var(--font-ui);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .saved-item__meta {
    display: flex;
    align-items: center;
    gap: 6px;
    font: 400 10px/1 var(--font-mono);
    color: var(--muted);
  }
  .dot { width: 6px; height: 6px; border-radius: 50%; background: var(--amber); }
  .dot.perfect { background: var(--mint); }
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
  .icon-btn.danger:hover { border-color: color-mix(in srgb, var(--rose) 55%, var(--line)); color: var(--rose); }
  .drawer__footer {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding: 14px 18px;
    border-top: 1px solid var(--line);
  }
  .footer-btn {
    flex: 1 1 auto;
    min-width: 96px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 11px 14px;
    border-radius: var(--r-sm);
    border: 1px solid var(--line);
    background: transparent;
    font: 500 12px/1 var(--font-ui);
    color: var(--ink);
    cursor: pointer;
    transition:
      border-color var(--t-fast) var(--ease-out),
      color var(--t-fast) var(--ease-out),
      background var(--t-fast) var(--ease-out),
      transform var(--t-fast) var(--ease-out);
  }
  .footer-btn:hover:not(:disabled) { border-color: color-mix(in srgb, var(--iris) 50%, var(--line)); color: var(--iris); }
  .footer-btn:active:not(:disabled) { transform: scale(0.98); }
  .footer-btn.accent {
    border-color: color-mix(in srgb, var(--iris) 45%, var(--line));
    color: var(--iris);
  }
  .footer-btn.accent:hover:not(:disabled) { background: color-mix(in srgb, var(--iris) 10%, transparent); }
  .footer-btn.danger:hover:not(:disabled) { border-color: color-mix(in srgb, var(--rose) 55%, var(--line)); color: var(--rose); }
  .footer-btn:disabled { opacity: 0.45; cursor: not-allowed; }
  @media (max-width: 480px) {
    .drawer { top: 12px; right: 12px; bottom: 12px; width: calc(100vw - 24px); }
    .saved-item { gap: 6px; padding: 10px; }
    .icon-btn { width: 30px; height: 30px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .drawer { animation: none; }
  }
</style>