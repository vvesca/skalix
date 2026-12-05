<script lang="ts">
  import SearchBox from "./SearchBox.svelte";
  import Icon from "./Icon.svelte";
  import { appState, commitQuery, loadCatalog } from "../stores/app.svelte";
  import { t } from "../stores/locale.svelte";

  const EXAMPLES = ["Playfair Display", "Inter", "Bebas Neue", "PT Serif"];
</script>

<section class="landing">
  <h1 class="landing__heading rise" style="animation-delay: 60ms">
    {t("landing.title_pre")} <em>{t("landing.title_accent")}</em>
  </h1>

  <p class="landing__hint rise" style="animation-delay: 140ms">{t("landing.hint")}</p>

  <div class="rise" style="animation-delay: 220ms; width: 100%; display: flex; justify-content: center;">
    <SearchBox />
  </div>

  <div class="landing__examples rise" style="animation-delay: 300ms">
    <span class="examples-label">{t("landing.examples")}</span>
    {#each EXAMPLES as name (name)}
      <button
        class="example-chip"
        disabled={appState.catalogStatus !== "ready"}
        onclick={() => commitQuery(name)}
      >{name}</button>
    {/each}
  </div>

  <div class="landing__meta rise" style="animation-delay: 360ms">
    {#if appState.catalogStatus === "loading"}
      <Icon name="loader" size={13} />
      <span>{t("landing.loading")}</span>
    {:else if appState.catalogStatus === "error"}
      <Icon name="alert" size={13} />
      <span>{t("landing.error")}</span>
      <button class="retry" onclick={loadCatalog}>{t("landing.retry")}</button>
    {/if}
  </div>
</section>

<style>
  .landing {
    position: relative;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 22px;
    padding: 110px 16px 12vh;
    text-align: center;
  }
  /* Smooth dimmed zone behind the central cluster (heading, search, examples).
     A background-coloured radial veil calms the running words under the content
     and melts away with no visible edge — dark veil on dark, white veil on light. */
  .landing::before {
    content: "";
    position: absolute;
    inset: 0;
    z-index: 0;
    pointer-events: none;
    background: radial-gradient(
      ellipse 62% 48% at 50% 47%,
      color-mix(in srgb, var(--bg) 88%, transparent) 0%,
      color-mix(in srgb, var(--bg) 66%, transparent) 36%,
      color-mix(in srgb, var(--bg) 30%, transparent) 60%,
      transparent 80%
    );
    animation: veil-in 900ms var(--ease-out) both;
  }
  @keyframes veil-in { from { opacity: 0; } to { opacity: 1; } }
  .landing > * { position: relative; z-index: 1; }
  .rise { animation: rise-in 650ms var(--ease-out) both; }
  @keyframes rise-in {
    from { opacity: 0; transform: translateY(14px); }
    to { opacity: 1; transform: none; }
  }
  .landing__heading {
    font-family: var(--font-display);
    font-size: clamp(28px, 5vw, 46px);
    font-weight: 300;
    letter-spacing: -0.005em;
    line-height: 1.2;
    color: var(--ink);
    margin: 0;
    max-width: 720px;
  }
  .landing__heading em { font-style: normal; color: inherit; font-weight: inherit; }
  .landing__hint {
    font: 300 15px/1.6 var(--font-ui);
    color: var(--muted);
    margin: 0;
    max-width: 520px;
  }
  .landing__examples {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }
  .examples-label { font: 400 12px/1 var(--font-ui); color: var(--muted); margin-right: 2px; }
  .example-chip {
    padding: 8px 14px;
    border-radius: var(--r-pill);
    border: 1px solid var(--line);
    background: var(--glass);
    backdrop-filter: blur(10px) saturate(1.15);
    -webkit-backdrop-filter: blur(10px) saturate(1.15);
    font: 500 12px/1 var(--font-ui);
    color: var(--ink);
    cursor: pointer;
    transition:
      border-color var(--t-fast) var(--ease-out),
      color var(--t-fast) var(--ease-out),
      transform var(--t-fast) var(--ease-out);
  }
  .example-chip:hover:not(:disabled) {
    border-color: color-mix(in srgb, var(--iris) 55%, var(--line));
    color: var(--iris);
  }
  .example-chip:active:not(:disabled) { transform: scale(0.97); }
  .example-chip:disabled { opacity: 0.5; cursor: not-allowed; }
  .landing__meta {
    display: flex;
    align-items: center;
    gap: 8px;
    font: 400 11px/1 var(--font-mono);
    letter-spacing: 0.04em;
    color: var(--muted);
    min-height: 20px;
  }
  .retry {
    border: none;
    background: transparent;
    color: var(--iris);
    font: 500 11px/1 var(--font-mono);
    cursor: pointer;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
</style>