<script lang="ts">
  import type { LangFocus } from "$core/types";
  import { appState, setLangFocus, toggleApiSettings } from "../stores/app.svelte";
  import { t } from "../stores/locale.svelte";
  import Icon from "./Icon.svelte";
  import { helpTip } from "../actions/helpTip";

  const FOCUS: { value: LangFocus; label: string }[] = [
    { value: "ru", label: "RU" },
    { value: "en", label: "EN" },
    { value: "both", label: "RU+EN" }
  ];
</script>

<!-- Bottom-left dock: matching-language selector + API settings.
     On phones it is visible ONLY on the landing page (CSS below). -->
<div class="lang-dock" class:dock-hidden={appState.layout !== "landing"}>
  <div class="pill glass">
    <div class="focus-group" role="group" aria-label={t("a11y.focus")}>
      {#each FOCUS as f (f.value)}
        <button
          class:active={appState.langFocus === f.value}
          onclick={() => setLangFocus(f.value)}
          aria-pressed={appState.langFocus === f.value}
        >{f.label}</button>
      {/each}
    </div>
    <span class="sep" aria-hidden="true"></span>
    <button
      class="api-btn"
      class:open={appState.apiOpen}
      onclick={toggleApiSettings}
      aria-label={t("a11y.api")}
      aria-expanded={appState.apiOpen}
      use:helpTip={{ title: t("tips.api.title"), body: t("tips.api.body"), delay: 1500 }}
    ><Icon name="settings" size={17} /></button>
  </div>
</div>

<style>
  .lang-dock {
    position: fixed;
    left: 20px;
    bottom: calc(20px + env(safe-area-inset-bottom, 0px));
    z-index: 50;
    animation: dock-in 600ms var(--ease-out) both;
  }
  @keyframes dock-in {
    from { opacity: 0; transform: translateY(8px); }
    to { opacity: 1; transform: none; }
  }
  .pill {
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 4px;
    border-radius: var(--r-pill);
  }
  .focus-group { display: flex; gap: 2px; }
  .focus-group button {
    padding: 7px 10px;
    border: none;
    border-radius: var(--r-pill);
    background: transparent;
    font: 700 11px/1 var(--font-ui);
    letter-spacing: 0.04em;
    color: var(--muted);
    cursor: pointer;
    transition: background 160ms ease, color 160ms ease;
  }
  .focus-group button:hover { color: var(--ink); }
  .focus-group button.active { background: var(--ink); color: var(--bg); }
  .sep { width: 1px; height: 18px; background: var(--line-strong); margin: 0 4px; }
  .api-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border-radius: var(--r-pill);
    border: none;
    background: transparent;
    color: var(--ink);
    cursor: pointer;
    transition: background var(--t-fast) var(--ease-out), color var(--t-fast) var(--ease-out);
  }
  .api-btn:hover { background: var(--field); color: var(--iris); }
  .api-btn.open { background: var(--field); color: var(--iris); }
  @media (max-width: 767px) {
    .lang-dock {
      left: 12px;
      bottom: calc(12px + env(safe-area-inset-bottom, 0px));
    }
    /* Phone: the dock exists only on the landing screen. */
    .dock-hidden { display: none; }
    .focus-group button { padding: 6px 8px; font-size: 10px; }
    .api-btn { width: 32px; height: 32px; }
    .sep { margin: 0 2px; }
  }
</style>