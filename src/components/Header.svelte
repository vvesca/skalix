<script lang="ts">
  import Wordmark from "./Wordmark.svelte";
  import LangSwitch from "./LangSwitch.svelte";
  import ThemeToggle from "./ThemeToggle.svelte";
  import Icon from "./Icon.svelte";
  import { appState, toggleSavedDrawer } from "../stores/app.svelte";
  import { t } from "$stores/locale.svelte";
  import { helpTip } from "../actions/helpTip";
</script>

<div class="floating-top">
  <div class="floating-top__left">
    <div class="pill glass">
      <ThemeToggle />
    </div>
  </div>

  <div class="floating-top__center">
    <div class="pill glass">
      <Wordmark />
    </div>
  </div>

  <div class="floating-top__right">
    <div class="pill glass">
      <LangSwitch />
      <span class="sep" aria-hidden="true"></span>
      <button
        class="saved-btn"
        onclick={toggleSavedDrawer}
        aria-label={t("a11y.saved")}
        aria-expanded={appState.savedOpen}
        use:helpTip={{ title: t("tips.saved.title"), body: t("tips.saved.body"), delay: 3000 }}
      >
        <Icon name="bookmark" size={17} filled={appState.saved.length > 0} />
        {#if appState.saved.length > 0}
          <span class="count">{appState.saved.length}</span>
        {/if}
      </button>
    </div>
  </div>
</div>

<style>
  .floating-top {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 76px;
    pointer-events: none;
    z-index: 50;
    animation: header-in 0.5s ease both;
  }
  @keyframes header-in {
    from { opacity: 0; transform: translateY(-10px); }
    to { opacity: 1; transform: translateY(0); }
  }
  .pill {
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 4px;
    border-radius: var(--r-pill);
    pointer-events: auto;
  }
  .floating-top__left { position: absolute; left: 20px; top: 16px; }
  /* Wordmark horizontally centred on the viewport (I14). */
  .floating-top__center { position: absolute; left: 50%; top: 16px; transform: translateX(-50%); }
  .floating-top__right { position: absolute; right: 20px; top: 16px; }
  .sep { width: 1px; height: 18px; background: var(--line-strong); margin: 0 4px; }
  .saved-btn {
    position: relative;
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
    transition: background 160ms ease, color 160ms ease;
  }
  .saved-btn:hover { background: var(--field); color: var(--iris); }
  .count {
    position: absolute;
    top: 2px;
    right: 0;
    min-width: 15px;
    height: 15px;
    padding: 0 4px;
    border-radius: var(--r-pill);
    background: var(--iris);
    color: #fff;
    font: 600 9px/15px var(--font-mono);
    text-align: center;
  }
  @media (max-width: 767px) {
    .floating-top__left { left: 12px; }
    .floating-top__right { right: 12px; }
  }
  @media (max-width: 420px) {
    .sep { margin: 0 2px; }
    .saved-btn { width: 32px; height: 32px; }
  }
</style>