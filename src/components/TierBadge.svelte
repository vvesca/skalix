<script lang="ts">
  import type { Snap } from "$core/types";

  let { font, weight, snaps = [] }: { font: string; weight: number; snaps?: Snap[] } = $props();
</script>

<div class="tier-badge">
  <span>{font} · {weight}</span>
  {#if snaps.length > 0}
    <span class="tier-badge__snap" title="Nearest available weight">
      {snaps[0].requested} → {snaps[0].actual}
    </span>
  {/if}
</div>

<style>
  .tier-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font: 500 10px/1 var(--font-mono);
    letter-spacing: 0.04em;
    color: var(--muted);
    text-transform: uppercase;
  }
  .tier-badge__snap {
    padding: 3px 7px;
    border-radius: 6px;
    background: color-mix(in srgb, var(--amber) 16%, transparent);
    color: var(--amber);
  }
</style>