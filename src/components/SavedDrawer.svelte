<script lang="ts">
  import {
    appState, closeSaved, openArtboard, removeSaved, clearSaved, pairKey, showToast
  } from "../stores/app.svelte";
  import { t, localeState } from "../stores/locale.svelte";
  import { systemsToMarkdown } from "../lib/save-markdown";
  import { downloadMarkdown } from "../lib/download-md";
  import Icon from "./Icon.svelte";
  import { helpTip } from "../actions/helpTip";

  $effect(() => {
    if (!appState.savedOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeSaved();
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
  <aside class="drawer glass-strong" role="dialog" aria-modal="true" aria-label={t("saved.title")}>
    <header class="drawer__header">
      <h2>{t("saved.title")}</h2>
      <span class="drawer__count">{appState.saved.length}</span>
      <button
        class="icon-btn"
        onclick={closeSaved}
        aria-label={t("a11y.close")}
        use:helpTip={{ title: t("tips.close.title"), body: t("tips.close.body"), delay: 3000 }}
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
        {#each appState.saved as s (pairKey(s))}
          <article class="saved-item">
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
              use:helpTip={{ title: t("tips.open.title"), body: t("tips.open.body"), delay: 3000 }}
            ><Icon name="expand" size={14} /></button>
            <button
              class="icon-btn danger"
              onclick={() => removeSaved(pairKey(s))}
              aria-label={t("a11y.remove")}
              use:helpTip={{ title: t("tips.remove.title"), body: t("tips.remove.body"), delay: 3000 }}
            ><Icon name="trash" size={14} /></button>
          </article>
        {/each}
      {/if}
    </div>

    <footer class="drawer__footer">
      <button class="footer-btn" onclick={downloadAll} disabled={!appState.saved.length}>
        <Icon name="download" size={14} />{t("saved.download")}
      </button>
      <button class="footer-btn danger" onclick={clearSaved} disabled={!appState.saved.length}>
        <Icon name="trash" size={14} />{t("saved.clear")}
      </button>
    </footer>
  </aside>
{/if}

<style>
  .scrim {
    position: fixed;
    inset: 0;
    z-index: 64;
    border: none;
    background: var(--scrim);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    cursor: default;
    animation: fade-in 180ms ease both;
  }
  @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
  .drawer {
    position: fixed;
    top: 0;
    right: 0;
    bottom: 0;
    z-index: 65;
    width: min(420px, 100vw);
    display: flex;
    flex-direction: column;
    border-top: none;
    border-bottom: none;
    border-right: none;
    box-shadow: var(--shadow-ambient);
    animation: drawer-in 260ms cubic-bezier(0.2, 0.7, 0.2, 1) both;
  }
  @keyframes drawer-in {
    from { transform: translateX(40px); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
  }
  .drawer__header {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 18px 18px 14px;
    border-bottom: 1px solid var(--line);
  }
  .drawer__header h2 { margin: 0; font: 600 16px/1.3 var(--font-ui); flex: 1; }
  .drawer__count {
    padding: 3px 9px;
    border-radius: var(--r-pill);
    background: color-mix(in srgb, var(--iris) 13%, transparent);
    color: var(--iris);
    font: 600 11px/1.4 var(--font-mono);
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
  .drawer__empty h3 { margin: 0; font: 600 15px/1.3 var(--font-ui); color: var(--ink); }
  .drawer__empty p { margin: 0; font: 400 13px/1.5 var(--font-ui); }

  .saved-item {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px;
    border-radius: var(--r-md);
    border: 1px solid var(--line);
    background: var(--field);
    margin-bottom: 8px;
    transition: border-color 160ms ease;
  }
  .saved-item:hover { border-color: color-mix(in srgb, var(--iris) 35%, var(--line)); }
  .saved-item__info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
  .saved-item__info strong {
    font: 600 13px/1.35 var(--font-ui);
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
    transition: border-color 160ms ease, color 160ms ease;
  }
  .icon-btn:hover { border-color: color-mix(in srgb, var(--iris) 50%, var(--line)); color: var(--iris); }
  .icon-btn.danger:hover { border-color: color-mix(in srgb, var(--rose) 55%, var(--line)); color: var(--rose); }

  .drawer__footer {
    display: flex;
    gap: 8px;
    padding: 14px 18px;
    border-top: 1px solid var(--line);
  }
  .footer-btn {
    flex: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 11px 14px;
    border-radius: var(--r-sm);
    border: 1px solid var(--line);
    background: transparent;
    font: 600 12px/1 var(--font-ui);
    color: var(--ink);
    cursor: pointer;
    transition: border-color 160ms ease, color 160ms ease;
  }
  .footer-btn:hover:not(:disabled) { border-color: color-mix(in srgb, var(--iris) 50%, var(--line)); color: var(--iris); }
  .footer-btn.danger:hover:not(:disabled) { border-color: color-mix(in srgb, var(--rose) 55%, var(--line)); color: var(--rose); }
  .footer-btn:disabled { opacity: 0.45; cursor: not-allowed; }
</style>