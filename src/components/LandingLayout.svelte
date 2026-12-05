<script lang="ts">
  import SearchBox from "./SearchBox.svelte";
  import SearchBestButton from "./SearchBestButton.svelte";
  import Icon from "./Icon.svelte";
  import { appState, commitQuery, loadCatalog } from "../stores/app.svelte";
  import { t } from "../stores/locale.svelte";
  import { ENGINE_VERSION } from "$core/constants";

  const EXAMPLES = ["Playfair Display", "Inter", "Bebas Neue", "PT Serif"];
</script>

<section class="landing">
  <div class="landing__chip rise" style="animation-delay: 40ms">
    <span class="chip-dot" aria-hidden="true"></span>
    {t("app.tagline")}
  </div>

  <h1 class="landing__heading rise" style="animation-delay: 100ms">
    {t("landing.title_pre")} <em>{t("landing.title_accent")}</em>
  </h1>
  <p class="landing__hint rise" style="animation-delay: 160ms">{t("landing.hint")}</p>

  <div class="rise" style="animation-delay: 220ms; width: 100%; display: flex; justify-content: center;">
    <SearchBox />
  </div>

  <div class="rise" style="animation-delay: 280ms; width: 100%; display: flex; justify-content: center;">
    <SearchBestButton />
  </div>

  <div class="landing__examples rise" style="animation-delay: 340ms">
    <span class="examples-label">{t("landing.examples")}</span>
    {#each EXAMPLES as name (name)}
      <button
        class="example-chip"
        disabled={appState.catalogStatus !== "ready"}
        onclick={() => commitQuery(name)}
      >{name}</button>
    {/each}
  </div>

  <div class="landing__meta rise" style="animation-delay: 400ms">
    {#if appState.catalogStatus === "loading"}
      <Icon name="loader" size={13} />
      <span>{t("landing.loading")}</span>
    {:else if appState.catalogStatus === "error"}
      <Icon name="alert" size={13} />
      <span>{t("landing.error")}</span>
      <button class="retry" onclick={loadCatalog}>{t("landing.retry")}</button>
    {:else}
      <span>{t("landing.meta").replace("{n}", String(appState.catalog.length)).replace("{v}", ENGINE_VERSION)}</span>
    {/if}
  </div>
</section>

<style>
  .landing {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 20px;
    padding: 110px 16px 12vh;
    text-align: center;
  }
  .rise { animation: rise-in 0.55s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
  @keyframes rise-in {
    from { opacity: 0; transform: translateY(16px); }
    to { opacity: 1; transform: translateY(0); }
  }
  .landing__chip {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 7px 14px;
    border-radius: var(--r-pill);
    background: var(--glass);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    border: 1px solid var(--line);
    font: 600 11px/1 var(--font-mono);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .chip-dot {
    width: 6px; height: 6px;
    border-radius: 50%;
    background: var(--iris);
  }
  .landing__heading {
    font-family: var(--font-display);
    font-size: clamp(26px, 4.6vw, 42px);
    font-weight: 700;
    letter-spacing: -0.01em;
    line-height: 1.15;
    color: var(--ink);
    margin: 0;
    max-width: 720px;
  }
  .landing__heading em { font-style: normal; color: var(--iris); }
  .landing__hint {
    font: 400 15px/1.55 var(--font-ui);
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
  .examples-label { font: 500 12px/1 var(--font-ui); color: var(--muted); margin-right: 2px; }
  .example-chip {
    padding: 8px 14px;
    border-radius: var(--r-pill);
    border: 1px solid var(--line);
    background: var(--glass);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    font: 600 12px/1 var(--font-ui);
    color: var(--ink);
    cursor: pointer;
    transition: border-color 160ms ease, color 160ms ease, transform 160ms ease;
  }
  .example-chip:hover:not(:disabled) {
    border-color: color-mix(in srgb, var(--iris) 55%, var(--line));
    color: var(--iris);
  }
  .example-chip:active:not(:disabled) { transform: scale(0.96); }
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
    font: 600 11px/1 var(--font-mono);
    cursor: pointer;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
</style>