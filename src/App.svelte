<script lang="ts">
  import Wordmark from "./components/Wordmark.svelte";
  import LangSwitch from "./components/LangSwitch.svelte";
  import ThemeToggle from "./components/ThemeToggle.svelte";
  import SearchBox from "./components/SearchBox.svelte";
  import SystemCard from "./components/SystemCard.svelte";
  import BackgroundWords from "./components/BackgroundWords.svelte";
  import { appState, showMore, setLangFocus } from "./stores/app.svelte";
  import { t } from "./stores/locale.svelte";
</script>

<div class="app-container">
  <BackgroundWords />
  
  <!-- Плавающее меню -->
  <div class="floating-top">
    <!-- Тема теперь слева -->
    <div class="floating-top__left">
      <ThemeToggle />
    </div>
    
    <div class="floating-top__center">
      <Wordmark />
    </div>
    
    <div class="floating-top__right">
      <LangSwitch />
    </div>
  </div>

  <!-- z-index: 10 гарантирует, что контент поверх фоновых слов -->
  <main class="main-layout" class:landing={appState.layout === "landing"} class:results={appState.layout === "results"}>
    <div class="search-section">
      <SearchBox />
    </div>

    {#if appState.layout === "results"}
      <div class="results-section">
        <div class="results-header">
          <div class="focus-filters">
            <span>{t("search.language")}</span>
            <button class:active={appState.langFocus === "ru"} onclick={() => setLangFocus("ru")}>RU</button>
            <button class:active={appState.langFocus === "en"} onclick={() => setLangFocus("en")}>EN</button>
            <button class:active={appState.langFocus === "both"} onclick={() => setLangFocus("both")}>RU+EN</button>
          </div>
        </div>

        <div class="grid">
          {#each appState.matches as m (m.slug)}
            <SystemCard match={m} />
          {/each}
        </div>

        {#if appState.matches.length < appState.pool.length}
          <button class="show-more" onclick={showMore}>{t("search.showMore")}</button>
        {/if}
      </div>
    {/if}
  </main>
</div>

<style>
  .app-container { position: relative; min-height: 100vh; }
  
  .floating-top {
    position: fixed; top: 0; left: 0; width: 100vw; height: 80px;
    pointer-events: none; z-index: 50; /* Шапка поверх всего */
  }
  .floating-top__left {
    position: absolute; left: 24px; top: 24px; pointer-events: auto;
  }
  .floating-top__center {
    position: absolute; left: 50%; top: 24px; transform: translateX(-50%); pointer-events: auto;
  }
  .floating-top__right {
    position: absolute; right: 24px; top: 24px; pointer-events: auto;
  }

  .main-layout {
    display: flex; flex-direction: column; align-items: center;
    width: 100vw; min-height: 100vh; position: relative; 
    z-index: 10; /* Контент над фоном */
    transition: padding 0.4s ease, justify-content 0.4s ease;
  }
  .main-layout.landing { justify-content: center; padding-bottom: 10vh; }
  .main-layout.results { justify-content: flex-start; padding-top: 120px; padding-bottom: 60px; }

  .search-section { width: 100%; display: flex; justify-content: center; }

  .results-section {
    width: calc(100vw - 300px); max-width: 820px;
    margin-top: 40px; animation: slide-up 0.4s ease;
  }
  @keyframes slide-up { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
  @media (max-width: 900px) { .results-section { width: calc(100vw - 32px); } }

  .results-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
  .focus-filters { display: flex; align-items: center; gap: 8px; font: 500 14px "Manrope", sans-serif; color: var(--muted); background: var(--bg); padding: 4px 8px; border-radius: 8px;}
  .focus-filters button {
    background: var(--surface); border: 1px solid rgba(255, 255, 255, 0.1);
    color: var(--ink); padding: 6px 12px; border-radius: 8px; cursor: pointer;
    font-weight: 600; transition: all 0.2s;
  }
  .focus-filters button.active { background: var(--iris); color: #fff; border-color: var(--iris); }

  .grid { display: grid; gap: 16px; grid-template-columns: 1fr; }

  .show-more {
    display: block; margin: 32px auto 0; padding: 12px 24px;
    background: var(--surface); border: 1px solid rgba(255, 255, 255, 0.1);
    color: var(--ink); border-radius: 12px; font: 600 14px "Manrope", sans-serif; cursor: pointer;
  }
</style>