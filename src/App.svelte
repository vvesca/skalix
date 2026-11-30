<script lang="ts">
  import Wordmark from "./components/Wordmark.svelte";
  import LangSwitch from "./components/LangSwitch.svelte";
  import SearchBox from "./components/SearchBox.svelte";
  import SystemCard from "./components/SystemCard.svelte";
  import { appState, showMore, setLangFocus } from "./stores/app.svelte";
</script>

<div class="app-container">
  <div class="aurora-bg"></div>
  
  <div class="floating-top">
    <div class="floating-top__center"><Wordmark /></div>
    <div class="floating-top__right"><LangSwitch /></div>
  </div>

  <!-- Единый макет -->
  <main class="main-layout" class:landing={appState.layout === "landing"} class:results={appState.layout === "results"}>
    
    <!-- Блок поиска (Всегда на экране) -->
    <div class="search-section">
      <SearchBox />
    </div>

    <!-- Блок результатов (Появляется только если есть пары) -->
    {#if appState.layout === "results"}
      <div class="results-section">
        
        <!-- Фильтры и кнопка обновить -->
        <div class="results-header">
          <div class="focus-filters">
            <span>Язык подбора:</span>
            <button class:active={appState.langFocus === "ru"} onclick={() => setLangFocus("ru")}>RU</button>
            <button class:active={appState.langFocus === "en"} onclick={() => setLangFocus("en")}>EN</button>
            <button class:active={appState.langFocus === "both"} onclick={() => setLangFocus("both")}>RU+EN</button>
          </div>
          <div class="actions">
            <!-- Сюда можно добавить кнопку обновить ⟳ -->
          </div>
        </div>

        <!-- Сетка карточек -->
        <div class="grid">
          {#each appState.matches as m (m.slug)}
            <SystemCard match={m} />
          {/each}
        </div>

        {#if appState.matches.length < appState.pool.length}
          <button class="show-more" onclick={showMore}>Показать ещё</button>
        {/if}
      </div>
    {/if}
  </main>
</div>

<style>
  .app-container {
    position: relative;
    min-height: 100vh;
  }
  .aurora-bg {
    position: fixed;
    inset: 0;
    z-index: -1;
    background: var(--bg);
    background-image: 
      radial-gradient(ellipse at 20% 20%, rgba(110, 86, 207, 0.15) 0%, transparent 60%),
      radial-gradient(ellipse at 80% 40%, rgba(14, 165, 233, 0.12) 0%, transparent 60%),
      radial-gradient(ellipse at 50% 80%, rgba(34, 211, 238, 0.08) 0%, transparent 60%);
    animation: aurora 60s ease infinite alternate;
  }
  @keyframes aurora {
    0% { transform: scale(1) translate(0, 0); }
    100% { transform: scale(1.1) translate(-2%, 2%); }
  }
  
  .floating-top {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 80px;
    pointer-events: none;
    z-index: 40;
  }
  .floating-top__center {
    position: absolute;
    left: 50%;
    top: 24px;
    transform: translateX(-50%);
    pointer-events: auto;
  }
  .floating-top__right {
    position: absolute;
    right: 24px;
    top: 24px;
    pointer-events: auto;
  }

  /* Основной макет */
  .main-layout {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100vw;
    min-height: 100vh;
    transition: padding 0.4s ease, justify-content 0.4s ease;
  }

  /* Начальное состояние (по центру) */
  .main-layout.landing {
    justify-content: center;
    padding-bottom: 10vh; /* Чуть выше центра */
  }

  /* Состояние результатов (прижато к верху) */
  .main-layout.results {
    justify-content: flex-start;
    padding-top: 120px;
    padding-bottom: 60px;
  }

  .search-section {
    width: 100%;
    display: flex;
    justify-content: center;
    z-index: 10;
  }

  .results-section {
    width: calc(100vw - 300px);
    max-width: 820px;
    margin-top: 40px;
    animation: slide-up 0.4s ease;
  }

  @keyframes slide-up {
    from { opacity: 0; transform: translateY(20px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @media (max-width: 900px) {
    .results-section { width: calc(100vw - 32px); }
  }

  /* Фильтры */
  .results-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 24px;
  }
  .focus-filters {
    display: flex;
    align-items: center;
    gap: 8px;
    font: 500 14px "Manrope", sans-serif;
    color: var(--muted);
  }
  .focus-filters button {
    background: var(--surface);
    border: 1px solid rgba(255, 255, 255, 0.1);
    color: var(--ink);
    padding: 6px 12px;
    border-radius: 8px;
    cursor: pointer;
    font-weight: 600;
    transition: all 0.2s;
  }
  .focus-filters button.active {
    background: var(--iris);
    color: #fff;
    border-color: var(--iris);
  }

  .grid {
    display: grid;
    gap: 16px;
    grid-template-columns: 1fr;
  }

  .show-more {
    display: block;
    margin: 32px auto 0;
    padding: 12px 24px;
    background: var(--surface);
    border: 1px solid rgba(255, 255, 255, 0.1);
    color: var(--ink);
    border-radius: 12px;
    font: 600 14px "Manrope", sans-serif;
    cursor: pointer;
  }
</style>