<script lang="ts">
  import { appState, toggleApiSettings } from "../stores/app.svelte";
  import { t } from "../stores/locale.svelte";
  import Icon from "./Icon.svelte";
  import LangSwitch from "./LangSwitch.svelte";
  import { helpTip } from "../actions/helpTip";
</script>

<!-- Bottom-left dock: SITE language switch (moved here from the header)
     + API settings. On phones visible ONLY on the landing page. -->
<div class="lang-dock" class:dock-hidden={appState.layout !== "landing"}>
  <div class="pill glass">
    <LangSwitch />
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
    .api-btn { width: 32px; height: 32px; }
    .sep { margin: 0 2px; }
  }
</style>