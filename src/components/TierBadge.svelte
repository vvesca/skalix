<script lang="ts">
  import type { Snap } from "$core/types";
  export let slug: string;
  export let font: string;
  export let weight: number;
  export let snaps: Snap[] = [];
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
    gap: 6px;
    font: 500 11px/1 "Manrope", sans-serif;
    color: var(--muted);
  }
  .tier-badge__snap {
    padding: 2px 6px;
    border-radius: 6px;
    background: rgba(245, 158, 11, 0.15);
    color: #92400e;
  }
</style>