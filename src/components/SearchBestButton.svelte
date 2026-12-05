<script lang="ts">
  import { appState, lockFont } from "../stores/app.svelte";
  import { t } from "$stores/locale.svelte";
  import Icon from "./Icon.svelte";
</script>

<button class="cta" disabled={appState.validation !== "valid"} onclick={lockFont}>
  <span>{t("search.cta")}</span>
  <Icon name="arrow-right" size={17} />
</button>

<style>
  .cta {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    width: 100%;
    max-width: 340px;
    padding: 15px 28px;
    border-radius: var(--r-md);
    border: 1px solid color-mix(in srgb, var(--iris) 60%, var(--line));
    background: var(--iris);
    color: #fff;
    font: 600 15px/1.2 var(--font-ui);
    cursor: pointer;
    transition: filter 160ms ease, transform 160ms ease, opacity 160ms ease;
  }
  .cta:hover:not(:disabled) { filter: brightness(1.08); }
  .cta:active:not(:disabled) { transform: scale(0.98); }
  .cta:disabled {
    background: var(--field);
    border-color: var(--line);
    color: var(--muted);
    cursor: not-allowed;
  }
</style>