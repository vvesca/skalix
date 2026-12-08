<script lang="ts">
  import SearchBox from "./SearchBox.svelte";
  import Icon from "./Icon.svelte";
  import { appState, commitQuery, loadCatalog } from "../stores/app.svelte";
  import { t, tx } from "../stores/locale.svelte";

  /* Five chips out of a fixed, always-available pool. Shuffled once per visit
     to the landing page — the row never reshuffles while you look at it. */
  const POOL = [
    "Alegreya", "Vollkorn", "IBM Plex Sans", "Lora", "Spectral",
    "Roboto", "Montserrat", "Rubik", "Oswald", "PT Sans",
    "Open Sans", "Merriweather", "Noto Sans"
  ];

  function pickFive(): string[] {
    const a = [...POOL];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a.slice(0, 5);
  }

  const examples = pickFive();
</script>

<section class="landing">
  <h1 class="landing__heading rise" style="animation-delay: 60ms">
    {tx("Шрифтовые системы", "Typographic systems")}
  </h1>
  <p class="landing__hint rise" style="animation-delay: 140ms">
    {tx(
      "Сервис собирает шрифтовую систему для ru-en макетов, акцент, подзаголовок и основной текст. Комбинацию можно подобрать к заданному шрифту или взять случайную, сузить фильтрами по роли, сценарию, тону и контрасту, сравнить варианты по метрикам и разнице x-height, сохранить и выгрузить в CSS, PNG, чек-лист или Markdown. Есть API для ваших агентов.",
      "The service builds a type system for RU–EN layouts: accent, subheading and body text. Match a combination to a font you pick or take a random one, narrow it down by role, scenario, tone and contrast, compare candidates by metrics and x-height difference, save them and export to CSS, PNG, checklist or Markdown. There is an API for your agents."
    )}
  </p>
  <div class="rise search-rise" style="animation-delay: 220ms; width: 100%; display: flex; justify-content: center;">
    <SearchBox />
  </div>
  <div class="landing__examples rise" style="animation-delay: 300ms">
    <span class="examples-label">{t("landing.examples")}</span>
    <div class="examples-grid">
      {#each examples as name (name)}
        <button
          class="example-chip"
          disabled={appState.catalogStatus !== "ready"}
          onclick={() => commitQuery(name)}
        >{name}</button>
      {/each}
    </div>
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
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 22px;
    padding: 110px 16px 12vh;
    text-align: center;
  }
  .rise { animation: rise-in 650ms var(--ease-out) both; }
  @keyframes rise-in {
    from { opacity: 0; transform: translateY(14px); }
    to { opacity: 1; transform: none; }
  }
  /* Keep the search above the "Try:" block so the menus are never covered. */
  .search-rise { position: relative; z-index: 30; }
  .landing__heading {
    font-family: var(--font-display);
    font-size: clamp(28px, 5vw, 46px);
    font-weight: 400;
    letter-spacing: -0.005em;
    line-height: 1.2;
    color: var(--ink);
    margin: 0;
    max-width: 720px;
  }
  .landing__hint {
    font-family: var(--font-ui);
    font-weight: 300;
    font-size: clamp(13px, 1.5vw, 15px);
    line-height: 1.65;
    color: var(--muted);
    margin: 0;
    max-width: 640px;
    text-wrap: pretty;
  }
  .landing__examples {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 10px;
    width: 100%;
    max-width: 720px;
  }
  .examples-label { font: 400 12px/1 var(--font-ui); color: var(--muted); }
  /* Desktop / tablet: five chips in ONE row. */
  .examples-grid {
    display: grid;
    grid-template-columns: repeat(5, auto);
    gap: 8px;
    justify-content: center;
  }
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
    white-space: nowrap;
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
  /* Phone: 3 + 2 = never more than two rows. */
  @media (max-width: 767px) {
    .landing { gap: 18px; padding: 96px 16px 10vh; }
    .landing__examples { flex-direction: column; gap: 8px; }
    .examples-grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
      width: 100%;
    }
    .example-chip { padding: 8px 8px; font-size: 11px; }
  }
  @media (max-width: 360px) {
    .example-chip { padding: 7px 6px; font-size: 10px; }
  }
</style>