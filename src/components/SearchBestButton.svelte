<script lang="ts">
  import { appState, lockFont } from "$stores/app.svelte";
  import { helpTip } from "../actions/helpTip";
</script>

<div class="cta-row">
  <button
    class="cta"
    disabled={appState.validation !== "valid"}
    onclick={lockFont}
    use:helpTip={{
      title: "Подбор под этот шрифт",
      body: "Подберём остальные уровни: H1–H2, H3, H4–H6 и body-UI.",
      delay: 3000
    }}
  >
    Найти лучшие сочетания
  </button>
  <button class="cta-secondary" aria-label="Random stack">🎲</button>
</div>

<style>
  .cta-row {
    display: flex;
    gap: 12px;
    justify-content: center;
    align-items: center;
  }
  .cta {
    padding: 14px 24px;
    border-radius: 14px;
    border: none;
    background: linear-gradient(135deg, var(--iris), var(--violet));
    color: #fff;
    font: 600 15px/1.2 "Manrope", sans-serif;
    cursor: pointer;
    transition: opacity 160ms ease;
  }
  .cta:disabled { opacity: 0.4; cursor: not-allowed; }
  .cta-secondary {
    width: 52px;
    height: 52px;
    border-radius: 14px;
    background: var(--surface);
    border: 1px solid rgba(13, 18, 32, 0.08);
    cursor: pointer;
    font-size: 20px;
  }
</style>