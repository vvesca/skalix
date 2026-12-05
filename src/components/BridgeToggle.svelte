<script lang="ts">
  import type { BridgeVariant, TierPlan } from "$core/types";
  import { t } from "$stores/locale.svelte";

  let {
    plan,
    value,
    onchange
  }: { plan: TierPlan; value: BridgeVariant; onchange: (v: BridgeVariant) => void } = $props();

  const hasAlt = $derived(!!plan.bridge.alt);
</script>

<div class="bridge" role="group" aria-label="H3 bridge">
  <button
    class:active={value === "accent"}
    disabled={!hasAlt}
    onclick={() => onchange("accent")}
    aria-pressed={value === "accent"}
  >{t("roles.accent")}</button>
  <button
    class:active={value === "body"}
    disabled={!hasAlt}
    onclick={() => onchange("body")}
    aria-pressed={value === "body"}
  >{t("roles.text")}</button>
</div>

<style>
  .bridge {
    display: inline-flex;
    gap: 2px;
    padding: 2px;
    border-radius: var(--r-pill);
    background: var(--field);
    border: 1px solid var(--line);
  }
  .bridge button {
    padding: 5px 11px;
    border-radius: var(--r-pill);
    border: none;
    background: transparent;
    font: 500 10px/1 var(--font-ui);
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--muted);
    cursor: pointer;
    transition: background var(--t-fast) var(--ease-out), color var(--t-fast) var(--ease-out);
  }
  .bridge button.active { background: var(--ink); color: var(--bg); }
  .bridge button:disabled { opacity: 0.4; cursor: not-allowed; }
</style>