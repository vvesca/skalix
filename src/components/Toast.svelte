<script lang="ts">
  import { appState } from "../stores/app.svelte";
  import { t } from "../stores/locale.svelte";
  import Icon from "./Icon.svelte";

  $effect(() => {
    const toast = appState.toast;
    if (!toast) return;
    const ms = toast.undo ? 6000 : 3200;
    const id = window.setTimeout(() => {
      if (appState.toast?.id === toast.id) appState.toast = null;
    }, ms);
    return () => clearTimeout(id);
  });

  function undo() {
    const toast = appState.toast;
    appState.toast = null;
    toast?.undo?.();
  }
</script>

{#if appState.toast}
  {#key appState.toast.id}
    <div class="toast glass-strong" role="status" aria-live="polite">
      <Icon name="check" size={14} class="toast-icon" />
      <span>{appState.toast.message}</span>
      {#if appState.toast.undo}
        <button class="undo" onclick={undo}>{t("toast.undo")}</button>
      {/if}
    </div>
  {/key}
{/if}

<style>
  .toast {
    position: fixed;
    bottom: 24px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 90;
    display: flex;
    align-items: center;
    gap: 10px;
    max-width: calc(100vw - 32px);
    padding: 11px 16px;
    border-radius: var(--r-pill);
    font: 400 13px/1.3 var(--font-ui);
    color: var(--ink);
    box-shadow: var(--shadow-ambient);
    animation: toast-in 420ms var(--ease-out) both;
  }
  @keyframes toast-in {
    from { opacity: 0; transform: translate(-50%, 10px); }
    to { opacity: 1; transform: translate(-50%, 0); }
  }
  :global(.toast-icon) { color: var(--mint); }
  .undo {
    border: none;
    background: transparent;
    color: var(--iris);
    font: 500 12px/1 var(--font-ui);
    cursor: pointer;
    padding: 4px 6px;
    border-radius: 8px;
    text-decoration: underline;
    text-underline-offset: 3px;
    transition: background var(--t-fast) var(--ease-out);
  }
  .undo:hover { background: color-mix(in srgb, var(--iris) 10%, transparent); }
</style>