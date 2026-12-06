<script lang="ts">
  import Wordmark from "./Wordmark.svelte";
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
    <Wordmark />
  </div>
  <div class="floating-top__right">
    <div class="pill glass">
      <button
        class="saved-btn"
        onclick={toggleSavedDrawer}
        aria-label={t("a11y.saved")}
        aria-expanded={appState.savedOpen}
        use:helpTip={{ title: t("tips.saved.title"), body: t("tips.saved.body"), delay: 1500 }}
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
    animation: header-in 600ms var(--ease-out) both;
  }
  @keyframes header-in {
    from { opacity: 0; transform: translateY(-8px); }
    to { opacity: 1; transform: none; }
  }
  /* Both pills: 4px padding + 36px button = 44px tall, top 16px. */
  .pill {
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 4px;
    border-radius: var(--r-pill);
    pointer-events: auto;
  }
  .floating-top__left { position: absolute; left: 20px; top: 16px; }
  /* Wordmark: same 44px band as the pills → its centre line matches the
     theme / saved icon centres EXACTLY, on desktop and on phones. */
  .floating-top__center {
    position: absolute;
    left: 50%;
    top: 16px;
    transform: translateX(-50%);
    height: 44px;
    display: flex;
    align-items: center;
    pointer-events: auto;
  }
  .floating-top__right { position: absolute; right: 20px; top: 16px; }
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
    transition: background var(--t-fast) var(--ease-out), color var(--t-fast) var(--ease-out);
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
    font: 500 9px/15px var(--font-mono);
    text-align: center;
  }
  @media (max-width: 767px) {
    .floating-top__left { left: 12px; }
    .floating-top__right { right: 12px; }
  }
</style>