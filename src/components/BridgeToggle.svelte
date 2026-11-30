<script lang="ts">
  import type { TierPlan } from "$core/types";
  import { appState } from "$stores/app.svelte";
  export let plan: TierPlan;

  const hasAlt = !!plan.bridge.alt;
</script>

<div class="bridge">
  <button class:active={appState.bridgeVariant === "accent"} disabled={!hasAlt} onclick={() => (appState.bridgeVariant = "accent")}>
    Акцент
  </button>
  <button class:active={appState.bridgeVariant === "body"} disabled={!hasAlt} onclick={() => (appState.bridgeVariant = "body")}>
    Body
  </button>
</div>

<style>
  .bridge {
    display: inline-flex;
    gap: 2px;
    padding: 2px;
    border-radius: 8px;
    background: rgba(13, 18, 32, 0.04);
  }
  .bridge button {
    padding: 4px 10px;
    border-radius: 6px;
    border: none;
    background: transparent;
    font: 600 11px/1 "Manrope", sans-serif;
    color: var(--muted);
    cursor: pointer;
  }
  .bridge button.active { background: var(--iris); color: #fff; }
  .bridge button:disabled { opacity: 0.4; cursor: not-allowed; }
</style>