<script lang="ts">
  import { appState, closeApiSettings, showToast } from "../stores/app.svelte";
  import { t } from "../stores/locale.svelte";
  import Icon from "./Icon.svelte";
  import { copyText } from "../lib/clipboard";
  import {
    loadApiSettings, saveApiSettings, generateToken, apiBaseUrl, buildAgentConfig,
    API_ENDPOINTS, type ApiSettingsState
  } from "../lib/api-settings";

  let settings = $state<ApiSettingsState>(loadApiSettings());
  let root = $state<HTMLDivElement | null>(null);
  let closeRef = $state<HTMLButtonElement | null>(null);

  const base = $derived(apiBaseUrl());

  $effect(() => {
    if (!appState.apiOpen) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Element | null;
      // Clicks on the dock (its settings button toggles) are not "outside".
      if (root && !root.contains(target as Node) && !target?.closest?.(".lang-dock")) {
        closeApiSettings();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeApiSettings();
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    queueMicrotask(() => closeRef?.focus());
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  });

  function persist() {
    saveApiSettings(settings);
  }

  function toggleEnabled() {
    settings.enabled = !settings.enabled;
    if (settings.enabled && !settings.token) settings.token = generateToken();
    persist();
  }

  async function copyBase() {
    const ok = await copyText(base);
    showToast(ok ? t("toast.copied_base") : t("toast.copy_failed"));
  }

  async function copyToken() {
    const ok = await copyText(settings.token);
    showToast(ok ? t("toast.copied_token") : t("toast.copy_failed"));
  }

  function regenerate() {
    settings.token = generateToken();
    persist();
    showToast(t("toast.token_new"));
  }

  async function copyConfig() {
    const cfg = buildAgentConfig(settings, appState.langFocus);
    const ok = await copyText(JSON.stringify(cfg, null, 2));
    showToast(ok ? t("toast.copied_config") : t("toast.copy_failed"));
  }
</script>

{#if appState.apiOpen}
  <button class="api-scrim" onclick={closeApiSettings} aria-label={t("a11y.close")} tabindex="-1"></button>
  <div class="api-panel glass-strong" bind:this={root} role="dialog" aria-label={t("api.title")}>
    <header class="api-panel__header">
      <Icon name="cpu" size={17} />
      <h2>{t("api.title")}</h2>
      <button
        bind:this={closeRef}
        class="icon-btn"
        onclick={closeApiSettings}
        aria-label={t("a11y.close")}
      ><Icon name="x" size={16} /></button>
    </header>
    <div class="api-panel__body">
      <div class="api-row">
        <div class="api-row__text">
          <strong>{t("api.enable")}</strong>
          <span>{t("api.readonly")}</span>
        </div>
        <button
          class="switch"
          class:on={settings.enabled}
          role="switch"
          aria-checked={settings.enabled}
          aria-label={t("api.enable")}
          onclick={toggleEnabled}
        ><span class="knob"></span></button>
      </div>

      {#if settings.enabled}
        <p class="api-hint">{t("api.enabled_hint")}</p>

        <div class="api-field">
          <span class="api-field__label">{t("api.base")}</span>
          <div class="api-field__row">
            <code>{base}</code>
            <button class="icon-btn" onclick={copyBase} aria-label={t("api.copy")}><Icon name="copy" size={14} /></button>
          </div>
        </div>

        <div class="api-field">
          <span class="api-field__label">{t("api.endpoints")}</span>
          <ul class="api-endpoints">
            {#each API_ENDPOINTS as ep (ep)}
              <li><code>{ep}</code></li>
            {/each}
          </ul>
        </div>

        <div class="api-field">
          <span class="api-field__label">{t("api.token")}</span>
          <div class="api-field__row">
            <code>{settings.token}</code>
            <button class="icon-btn" onclick={copyToken} aria-label={t("api.copy")}><Icon name="copy" size={14} /></button>
            <button class="icon-btn" onclick={regenerate} aria-label={t("api.regenerate")}><Icon name="refresh" size={14} /></button>
          </div>
          <span class="api-field__hint">{t("api.token_hint")}</span>
        </div>
      {:else}
        <p class="api-hint">{t("api.disabled_hint")}</p>
      {/if}
    </div>

    <!-- The primary action lives in a fixed footer, never inside the scroll
         area: on a short desktop window it used to end up below the fold. -->
    {#if settings.enabled}
      <footer class="api-panel__foot">
        <button class="api-config" onclick={copyConfig}>
          <Icon name="copy" size={14} />
          <span>{t("api.copy_config")}</span>
        </button>
      </footer>
    {/if}
  </div>
{/if}

<style>
  /* Scrim exists only on phones (the panel is a near-fullscreen modal there). */
  .api-scrim {
    display: none;
    position: fixed;
    inset: 0;
    z-index: 64;
    border: none;
    background: var(--scrim);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    cursor: default;
    animation: api-fade 260ms ease both;
  }
  @keyframes api-fade { from { opacity: 0; } to { opacity: 1; } }
  /* Desktop: popover anchored ABOVE the bottom-left dock. The 560px cap is
     gone — the panel may use the whole free height so everything fits. */
  .api-panel {
    position: fixed;
    left: 20px;
    bottom: 76px;
    z-index: 66;
    width: min(380px, calc(100vw - 40px));
    max-height: calc(100vh - 110px);
    display: flex;
    flex-direction: column;
    border-radius: var(--r-lg);
    overflow: hidden;
    box-shadow: var(--shadow-ambient);
    animation: api-in 280ms var(--ease-out) both;
  }
  @keyframes api-in {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: none; }
  }
  .api-panel__header {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 14px 16px 11px;
    border-bottom: 1px solid var(--line);
    color: var(--iris);
    flex: 0 0 auto;
  }
  .api-panel__header h2 {
    margin: 0;
    flex: 1;
    font: 500 15px/1.3 var(--font-ui);
    color: var(--ink);
  }
  .api-panel__body {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 12px 16px 14px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .api-row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 11px 12px;
    border-radius: var(--r-md);
    border: 1px solid var(--line);
    background: var(--field);
  }
  .api-row__text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .api-row__text strong { font: 500 13px/1.3 var(--font-ui); color: var(--ink); }
  .api-row__text span { font: 300 11px/1.4 var(--font-ui); color: var(--muted); }
  .switch {
    position: relative;
    width: 42px;
    height: 24px;
    padding: 0;
    border-radius: var(--r-pill);
    border: 1px solid var(--line-strong);
    background: var(--field);
    cursor: pointer;
    flex-shrink: 0;
    transition: background var(--t-fast) var(--ease-out), border-color var(--t-fast) var(--ease-out);
  }
  .switch .knob {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: var(--muted);
    transition: transform var(--t-fast) var(--ease-out), background var(--t-fast) var(--ease-out);
  }
  .switch.on { background: var(--iris); border-color: var(--iris); }
  .switch.on .knob { transform: translateX(18px); background: #fff; }
  .api-hint {
    margin: 0;
    font: 300 11.5px/1.45 var(--font-ui);
    color: var(--muted);
  }
  .api-field { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
  .api-field__label {
    font: 500 9px/1 var(--font-mono);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .api-field__row { display: flex; align-items: stretch; gap: 6px; min-width: 0; }
  .api-field__row code {
    flex: 1;
    min-width: 0;
    font: 400 11px/1.45 var(--font-mono);
    color: var(--ink);
    background: var(--field);
    border: 1px solid var(--line);
    border-radius: 8px;
    padding: 6px 9px;
    overflow-wrap: anywhere;
  }
  .api-field__hint { font: 300 10.5px/1.35 var(--font-ui); color: var(--muted); }
  .api-endpoints {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .api-endpoints code {
    display: block;
    font: 400 10.5px/1.4 var(--font-mono);
    color: var(--ink);
    background: var(--field);
    border: 1px solid var(--line);
    border-radius: 8px;
    padding: 5px 9px;
    overflow-wrap: anywhere;
  }
  .icon-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border-radius: var(--r-sm);
    border: 1px solid var(--line);
    background: transparent;
    color: var(--ink);
    cursor: pointer;
    flex-shrink: 0;
    align-self: center;
    transition:
      border-color var(--t-fast) var(--ease-out),
      color var(--t-fast) var(--ease-out),
      transform var(--t-fast) var(--ease-out);
  }
  .icon-btn:hover { border-color: color-mix(in srgb, var(--iris) 50%, var(--line)); color: var(--iris); }
  .icon-btn:active { transform: scale(0.94); }
  .api-panel__foot {
    flex: 0 0 auto;
    padding: 12px 16px 14px;
    border-top: 1px solid var(--line);
  }
  .api-config {
    display: flex;
    width: 100%;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 11px 12px;
    border-radius: var(--r-sm);
    border: none;
    background: var(--iris);
    color: #fff;
    font: 500 12px/1.2 var(--font-ui);
    cursor: pointer;
    transition: filter var(--t-fast) var(--ease-out), transform var(--t-fast) var(--ease-out);
  }
  .api-config span { min-width: 0; overflow-wrap: anywhere; }
  .api-config:hover { filter: brightness(1.1); }
  .api-config:active { transform: scale(0.98); }
  /* Phone: centered modal, almost the whole screen. */
  @media (max-width: 767px) {
    .api-scrim { display: block; }
    .api-panel {
      left: 12px;
      right: 12px;
      top: calc(12px + env(safe-area-inset-top, 0px));
      bottom: calc(12px + env(safe-area-inset-bottom, 0px));
      width: auto;
      max-height: none;
    }
    .api-panel__foot { padding: 10px 14px calc(12px + env(safe-area-inset-bottom, 0px)); }
  }
</style>