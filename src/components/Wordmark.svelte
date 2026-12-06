<script lang="ts">
  import { toLanding } from "../stores/app.svelte";
  import { t } from "$stores/locale.svelte";
  import { helpTip } from "../actions/helpTip";
</script>

<button
  class="wordmark"
  aria-label={t("a11y.wordmark")}
  onclick={toLanding}
  use:helpTip={{ title: t("tips.wordmark.title"), body: t("tips.wordmark.body"), delay: 1500 }}
>
  SKALIX
</button>

<style>
  /* Same size on EVERY screen (18px). Vertical centring is owned by the
     header's 44px centre band, so the wordmark aligns with the icon pills. */
  .wordmark {
    background: transparent;
    border: none;
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 18px;
    line-height: 1;
    letter-spacing: 0.16em;
    color: var(--ink);
    cursor: pointer;
    padding: 6px 10px;
    border-radius: var(--r-pill);
    transition: color var(--t-fast) var(--ease-out);
  }
  .wordmark:hover { color: var(--iris); }
</style>