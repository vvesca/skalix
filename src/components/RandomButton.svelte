<script lang="ts">
  import { appState, randomize } from "../stores/app.svelte";
  import { t } from "$stores/locale.svelte";
  import Icon from "./Icon.svelte";
  import { helpTip } from "../actions/helpTip";
</script>

<button
  class="ext-random"
  onclick={randomize}
  disabled={appState.catalogStatus !== "ready"}
  aria-label={t("a11y.random")}
  use:helpTip={{ title: t("tips.random.title"), body: t("tips.random.body"), delay: 1500 }}
>
  <Icon name="dice" size={15} />
  <span>{t("search.random")}</span>
</button>

<style>
  .ext-random {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 31px;
    padding: 0 10px;
    margin-left: -6px;
    border: none;
    border-radius: 9px;
    background: transparent;
    color: inherit;
    font: 500 12px/1 var(--font-ui);
    cursor: pointer;
    transition:
      background var(--t-fast) var(--ease-out),
      opacity var(--t-fast) var(--ease-out),
      transform var(--t-fast) var(--ease-out);
  }
  .ext-random:hover:not(:disabled) { background: color-mix(in srgb, currentColor 10%, transparent); }
  .ext-random:active:not(:disabled) { transform: scale(0.97); }
  .ext-random:disabled { opacity: 0.45; cursor: not-allowed; }
  @media (max-width: 480px) {
    .ext-random span { display: none; }
    .ext-random { padding: 0 8px; }
  }
</style>