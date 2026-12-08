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
  /* Both header pills are 44px wide and sit the same distance from the edges,
     so the viewport centre IS the midpoint between the two icons. Two things
     used to break the symmetry of the word itself:
       1. letter-spacing adds a trailing gap AFTER the last glyph, so the text
          box is wider on the right and the visible word sat left of centre;
       2. Roboto's caps sit ~0.014em above the centre of the em box.
     Both are compensated in the padding below. On phones the word is nudged
     one extra pixel down, as requested. */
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
    padding-right: calc(10px - 0.16em);
    padding-top: calc(6px + 0.014em);
    padding-bottom: calc(6px - 0.014em);
    border-radius: var(--r-pill);
    transition: color var(--t-fast) var(--ease-out);
  }
  .wordmark:hover { color: var(--iris); }
  @media (max-width: 767px) {
    .wordmark {
      font-size: 26px;
      letter-spacing: 0.12em;
      padding-right: calc(10px - 0.12em);
      padding-top: calc(7px + 0.014em);
      padding-bottom: calc(5px - 0.014em);
    }
  }
  @media (max-width: 360px) {
    .wordmark {
      font-size: 22px;
      letter-spacing: 0.1em;
      padding-left: 6px;
      padding-right: calc(6px - 0.1em);
      padding-top: calc(7px + 0.014em);
      padding-bottom: calc(5px - 0.014em);
    }
  }
</style>