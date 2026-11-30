<script lang="ts">
  import { appState, lockFont } from "../stores/app.svelte";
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
    margin-top: 8px;
  }
  .cta {
    padding: 16px 32px;
    border-radius: 16px;
    border: none;
    background: linear-gradient(135deg, var(--iris), var(--violet));
    color: #fff;
    font: 600 16px/1.2 "Manrope", sans-serif;
    cursor: pointer;
    transition: all 0.2s;
    box-shadow: 0 4px 16px rgba(110, 86, 207, 0.3);
  }
  .cta:hover:not(:disabled) { 
    filter: brightness(1.1);
    transform: translateY(-1px);
  }
  .cta:disabled { 
    opacity: 0.5; 
    cursor: not-allowed; 
    background: var(--muted);
    box-shadow: none;
  }
  .cta-secondary {
    width: 56px;
    height: 56px;
    border-radius: 16px;
    background: var(--surface);
    border: 1px solid rgba(255, 255, 255, 0.1);
    cursor: pointer;
    font-size: 24px;
    backdrop-filter: blur(16px);
    transition: transform 0.2s;
  }
  .cta-secondary:hover { transform: scale(1.05); }
</style>