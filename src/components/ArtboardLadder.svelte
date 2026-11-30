<script lang="ts">
  import type { TierPlan } from "$core/types";
  import { appState } from "$stores/app.svelte";
  import TierBadge from "./TierBadge.svelte";
  import BridgeToggle from "./BridgeToggle.svelte";

  let { plan }: { plan: TierPlan } = $props();

  const ru = "Съешь же ещё этих мягких французских булок, да выпей чаю";
  const en = "The quick brown fox jumps over the lazy dog";

  function close() {
    appState.artboardOpen = false;
  }
</script>

<section class="artboard" aria-label="Full ladder preview">
  <header class="artboard__bar">
    <button class="artboard__close" onclick={close} aria-label="Close">✕</button>
    <span>Full ladder preview</span>
  </header>

  <div class="ladder">
    <div class="ladder__row">
      <span class="ladder__label">H1 · {plan.display.font}</span>
      <p style="font-family: '{plan.display.font}', serif; font-weight: {plan.display.weight}; font-size: 56px; line-height: 1.1; margin: 0;">
        {ru}
      </p>
      <TierBadge slug={plan.display.slug} font={plan.display.font} weight={plan.display.weight} snaps={plan.display.snaps} />
    </div>

    <div class="ladder__row">
      <span class="ladder__label">H3 · bridge</span>
      <p style="font-family: '{plan.bridge.font}', serif; font-weight: {plan.bridge.weight}; font-size: 24px; line-height: 1.2; margin: 0;">
        {en}
      </p>
      <BridgeToggle plan={plan} />
    </div>

    <div class="ladder__row">
      <span class="ladder__label">H4 · {plan.subhead.font}</span>
      <p style="font-family: '{plan.subhead.font}', sans-serif; font-weight: {plan.subhead.weight}; font-size: 20px; line-height: 1.3; margin: 0;">
        {ru}
      </p>
      <TierBadge slug={plan.subhead.slug} font={plan.subhead.font} weight={plan.subhead.weight} snaps={plan.subhead.snaps} />
    </div>

    <div class="ladder__row">
      <span class="ladder__label">Body · {plan.body.font}</span>
      <p style="font-family: '{plan.body.font}', sans-serif; font-weight: 400; font-size: 16px; line-height: 1.55; margin: 0;">
        {en}
      </p>
    </div>
  </div>
</section>

<style>
  .artboard {
    position: fixed;
    inset: 0;
    z-index: 60;
    background: var(--bg);
    overflow-y: auto;
  }
  .artboard__bar {
    position: sticky;
    top: 0;
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 12px 16px;
    background: var(--glass);
    backdrop-filter: blur(16px);
    border-bottom: 1px solid rgba(13, 18, 32, 0.06);
  }
  .artboard__close {
    width: 36px;
    height: 36px;
    border-radius: 8px;
    border: none;
    background: transparent;
    font-size: 16px;
    cursor: pointer;
  }
  .ladder {
    max-width: 860px;
    margin: 32px auto;
    padding: 0 24px;
    display: flex;
    flex-direction: column;
    gap: 32px;
  }
  .ladder__row {
    display: grid;
    gap: 8px;
  }
  .ladder__label {
    font: 600 11px/1 "Manrope", sans-serif;
    color: var(--muted);
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }
</style>