<script lang="ts">
  import Icon from "./Icon.svelte";
  import { t } from "$stores/locale.svelte";
  import { helpTip } from "../actions/helpTip";
  import { applyThemeSmooth, type Theme } from "../lib/theme";

  let theme = $state<Theme>(
    document.documentElement.dataset.theme === "dark" ? "dark" : "light"
  );

  function toggle() {
    theme = theme === "light" ? "dark" : "light";
    applyThemeSmooth(theme);
    localStorage.setItem("skalix.theme", theme);
  }
</script>

<button
  class="theme-btn"
  onclick={toggle}
  aria-label={t("a11y.theme")}
  use:helpTip={{ title: t("tips.theme.title"), body: t("tips.theme.body"), delay: 1500 }}
>
  <Icon name={theme === "light" ? "sun" : "moon"} size={18} />
</button>

<style>
  .theme-btn {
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
    transition:
      background var(--t-fast) var(--ease-out),
      color var(--t-fast) var(--ease-out),
      transform var(--t-fast) var(--ease-out);
  }
  .theme-btn:hover { background: var(--field); color: var(--iris); }
  .theme-btn:active { transform: scale(0.94); }
</style>