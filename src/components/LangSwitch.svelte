<script lang="ts">
  import { localeState, setLocale } from "$stores/locale.svelte";
</script>

<div class="lang-switch" role="group" aria-label="Interface language">
  <button
    class:active={localeState.current === "ru"}
    onclick={() => setLocale("ru")}
    aria-pressed={localeState.current === "ru"}
  >
    RU
  </button>
  <button
    class:active={localeState.current === "en"}
    onclick={() => setLocale("en")}
    aria-pressed={localeState.current === "en"}
  >
    EN
  </button>
</div>

<style>
  .lang-switch {
    display: flex;
    gap: 2px;
    padding: 2px;
    border-radius: 10px;
    background: rgba(13, 18, 32, 0.04);
  }
  .lang-switch button {
    padding: 6px 10px;
    border-radius: 8px;
    border: none;
    background: transparent;
    font: 600 12px/1 "Manrope", sans-serif;
    color: var(--muted);
    cursor: pointer;
    min-height: 32px;
  }
  .lang-switch button.active {
    background: var(--iris);
    color: #fff;
  }
</style>