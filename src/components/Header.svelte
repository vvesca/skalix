<script lang="ts">
  import Wordmark from "./Wordmark.svelte";
  import LangSwitch from "./LangSwitch.svelte";
  import RandomButton from "./RandomButton.svelte";
  import { helpTip } from "../actions/helpTip";

  let theme = $state<"light" | "dark">(
    (localStorage.getItem("skalix.theme") as "light" | "dark") || "light"
  );

  function toggleTheme() {
    theme = theme === "light" ? "dark" : "light";
    localStorage.setItem("skalix.theme", theme);
    document.documentElement.dataset.theme = theme;
  }

  $effect(() => {
    document.documentElement.dataset.theme = theme;
  });
</script>

<header class="header">
  <div class="header__left">
    <LangSwitch />
    <RandomButton />
  </div>

  <Wordmark />

  <div class="header__right">
    <button class="icon-btn" use:helpTip={{ title: "Сохранить", body: "Собирает ваши системы в Markdown-список.", delay: 3000 }} aria-label="Save">
      <span>💾</span>
    </button>
    <button class="icon-btn" aria-label="Suggestions">✉</button>
    <button class="icon-btn" aria-label="Donate">♥</button>
    <button class="icon-btn" onclick={toggleTheme} aria-label="Toggle theme">
      🌓
    </button>
  </div>
</header>

<style>
  .header {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 64px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 16px;
    background: var(--glass);
    backdrop-filter: blur(16px) saturate(1.4);
    -webkit-backdrop-filter: blur(16px) saturate(1.4);
    border-bottom: 1px solid rgba(13, 18, 32, 0.06);
    z-index: 40;
  }
  .header__left,
  .header__right {
    display: flex;
    align-items: center;
    gap: 8px;
    max-width: calc(50% - 80px);
  }
  .icon-btn {
    min-width: 44px;
    min-height: 44px;
    border-radius: 12px;
    background: transparent;
    border: 1px solid transparent;
    font-size: 18px;
    cursor: pointer;
    transition: background 160ms ease;
  }
  .icon-btn:hover { background: rgba(110, 86, 207, 0.08); }
  @media (max-width: 767px) {
    .header { height: 56px; }
  }
</style>