<script lang="ts">
  import { localeState, setLocale } from "$stores/locale.svelte";
  import { t } from "$stores/locale.svelte";
</script>

<div class="lang-switch" role="group" aria-label={t("a11y.lang")}>
  <button
    class:active={localeState.current === "ru"}
    onclick={() => setLocale("ru")}
    aria-pressed={localeState.current === "ru"}
  >RU</button>
  <button
    class:active={localeState.current === "en"}
    onclick={() => setLocale("en")}
    aria-pressed={localeState.current === "en"}
  >EN</button>
</div>

<style>
  .lang-switch { display: flex; gap: 2px; }
  .lang-switch button {
    padding: 7px 10px;
    border-radius: var(--r-pill);
    border: none;
    background: transparent;
    font: 700 11px/1 var(--font-ui);
    letter-spacing: 0.04em;
    color: var(--muted);
    cursor: pointer;
    transition: background 160ms ease, color 160ms ease;
  }
  .lang-switch button:hover { color: var(--ink); }
  .lang-switch button.active { background: var(--ink); color: var(--bg); }
  @media (max-width: 420px) {
    .lang-switch button { padding: 6px 7px; font-size: 10px; }
  }
</style>