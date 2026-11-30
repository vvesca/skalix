<script lang="ts">
  import { toLanding } from "$stores/app.svelte";
  import { helpTip } from "../actions/helpTip";
  import { localeState } from "$stores/locale.svelte";

  const content = $derived({
    title: localeState.current === "ru" ? "На главную" : "Home",
    body:
      localeState.current === "ru"
        ? "Вернуться к поиску шрифта. Фильтры и тексты сохранятся."
        : "Return to font search. Filters and texts are kept."
  });
</script>

<button
  class="wordmark"
  aria-label="Skalix — back to search"
  onclick={toLanding}
  use:helpTip={{ ...content, delay: 3000 }}
>
  Skalix
</button>

<style>
  .wordmark {
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    background: transparent;
    border: none;
    font-family: "Unbounded", "Manrope", sans-serif;
    font-weight: 700;
    font-size: 22px;
    letter-spacing: 0.02em;
    color: var(--ink);
    cursor: pointer;
    padding: 4px 8px;
    border-radius: 8px;
    transition: color 160ms ease;
  }
  .wordmark:hover { color: var(--iris); }
  .wordmark:focus-visible {
    outline: 2px solid var(--azure);
    outline-offset: 2px;
  }
  @media (max-width: 1199px) {
    .wordmark { font-size: 20px; }
  }
  @media (max-width: 767px) {
    .wordmark { font-size: 18px; }
  }
</style>