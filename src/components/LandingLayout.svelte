<script lang="ts">
  import SearchBox from "./SearchBox.svelte";
  import Icon from "./Icon.svelte";
  import { appState, commitQuery, loadCatalog } from "../stores/app.svelte";
  import { t, tx } from "../stores/locale.svelte";

  /* Fixed pool, shuffled ONCE per visit. Desktop shows 9 (5 + 4), phone 7 (4 + 3).
     Resizing never reshuffles the row, it only changes the count. */
  const POOL = [
    "Alegreya", "Vollkorn", "IBM Plex Sans", "Lora", "Spectral",
    "Roboto", "Montserrat", "Rubik", "Oswald", "PT Sans",
    "Open Sans", "Merriweather", "Noto Sans"
  ];

  function shuffled(): string[] {
    const a = [...POOL];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  const order = shuffled();

  let coarse = $state(matchMedia("(max-width: 767px)").matches);
  $effect(() => {
    const mq = matchMedia("(max-width: 767px)");
    const on = () => (coarse = mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  });

  const examples = $derived(order.slice(0, coarse ? 7 : 9));
  const firstRow = $derived(examples.slice(0, coarse ? 4 : 5));
  const secondRow = $derived(examples.slice(coarse ? 4 : 5));
</script>

<section class="landing">
  <h1 class="landing__heading rise" style="animation-delay: 60ms">
    {tx("Шрифтовые системы", "Typographic systems")}
  </h1>
  <p class="landing__hint rise" style="animation-delay: 140ms">
    {tx(
      "Сервис собирает шрифтовую систему для ru-en макетов. Акцент, подзаголовок, основной текст. Подбор комбинаций к заданному шрифту или случайный, с фильтрами по роли, сценарию, тону, контрасту. Сравнение по метрикам и x-height. Есть API для подключения агентов.",
      "The service builds a type system for RU–EN layouts. Accent, subheading, body text. Match combinations to a font you pick or take a random one, with filters for role, scenario, tone and contrast. Comparison by metrics and x-height. There is an API for connecting agents."
    )}
  </p>
  <div class="rise search-rise" style="animation-delay: 220ms">
    <SearchBox />
  </div>
  <div class="landing__examples rise" style="animation-delay: 300ms">
    <div class="examples-row">
      <span class="examples-bolt" role="img" aria-label={t("landing.examples")}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M13.6 1.6a.7.7 0 0 1 1.24.55L13.5 9.3h5.8a.7.7 0 0 1 .54 1.15l-9.4 11.9a.7.7 0 0 1-1.24-.56l1.34-7.19H4.7a.7.7 0 0 1-.54-1.14Z" />
        </svg>
      </span>
      {#each firstRow as name (name)}
        <button
          class="example-chip"
          disabled={appState.catalogStatus !== "ready"}
          onclick={() => commitQuery(name)}
        >{name}</button>
      {/each}
    </div>
    {#if secondRow.length}
      <div class="examples-row">
        {#each secondRow as name (name)}
          <button
            class="example-chip"
            disabled={appState.catalogStatus !== "ready"}
            onclick={() => commitQuery(name)}
          >{name}</button>
        {/each}
      </div>
    {/if}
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
  .search-rise {
    position: relative;
    z-index: 30;
    width: 100%;
    display: flex;
    justify-content: center;
  }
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
    color: var(--muted-soft);
    margin: 0;
    max-width: 620px;
    text-wrap: pretty;
  }
  .landing__examples {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    width: 100%;
    max-width: 780px;
  }
  .examples-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }
  /* The bolt replaces the "Try:" label. Pure white on the charcoal canvas;
     on the white canvas it takes the ink tone, otherwise it would vanish. */
  .examples-bolt {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    color: var(--ink);
  }
  :global(:root[data-theme="dark"]) .examples-bolt { color: #FFFFFF; }
  .example-chip {
    flex: 0 0 auto;
    padding: 6px 10px;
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
  /* Phone: the chips read 3px larger than before, so the names are legible
     at arm's length. Padding and gaps stay tight to keep four on the first
     line and three on the second; flex-wrap absorbs the widest draws. */
  @media (max-width: 767px) {
    .landing { gap: 18px; padding: 96px 16px 10vh; }
    .landing__examples { gap: 6px; }
    .examples-row { gap: 6px; }
    .example-chip { padding: 5px 7px; font-size: 13.5px; }
  }
  @media (max-width: 360px) {
    .landing { padding-left: 12px; padding-right: 12px; }
    .examples-row { gap: 5px; }
    .example-chip { padding: 4px 6px; font-size: 12.5px; }
  }
</style>