<script lang="ts">
  import { toLanding } from "../stores/app.svelte";
  import { t } from "$stores/locale.svelte";
  import { helpTip } from "../actions/helpTip";
</script>

<button
  class="wordmark"
  aria-label={t("a11y.wordmark")}
  onclick={toLanding}
  use:helpTip={{ title: t("tips.wordmark.title"), body: t("tips.wordmark.body"), delay: 3000 }}
>
  Skalix
</button>

<style>
  .wordmark {
    background: transparent;
    border: none;
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 19px;
    letter-spacing: 0.02em;
    color: var(--ink);
    cursor: pointer;
    padding: 6px 10px;
    border-radius: var(--r-pill);
    transition: color 160ms ease;
  }
  .wordmark:hover { color: var(--iris); }
  @media (max-width: 767px) { .wordmark { font-size: 17px; } }
  @media (max-width: 420px) { .wordmark { font-size: 15px; padding: 6px 6px; } }
</style>