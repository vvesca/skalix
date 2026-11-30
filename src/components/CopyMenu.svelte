<script lang="ts">
  import type { Match } from "$core/types";
  import { helpTip } from "../actions/helpTip";

  let { match }: { match: Match } = $props();

  let open = $state(false);

  function copyCss() {
    const plan = match.tier_plan;
    const css = `
h1, h2 { font-family: ${match.css.display}; font-weight: ${plan.display.weight}; }
h3 { font-family: ${match.css.bridge}; font-weight: ${plan.bridge.weight}; }
h4, h5, h6 { font-family: ${match.css.subhead}; font-weight: ${plan.subhead.weight}; }
body, button, input { font-family: ${match.css.body}; font-weight: 400; }
`;
    navigator.clipboard?.writeText(css);
    open = false;
  }
</script>

<div class="copy-menu">
  <button
    class="copy-menu__trigger"
    aria-haspopup="menu"
    aria-expanded={open}
    onclick={() => (open = !open)}
    use:helpTip={{
      title: "Экспорт",
      body: "CSS, ссылка, PNG, чек-лист, Markdown.",
      delay: 3000
    }}
  >
    ⧉
  </button>
  {#if open}
    <ul class="copy-menu__list" role="menu">
      <li role="menuitem"><button onclick={copyCss}>Copy CSS</button></li>
      <li role="menuitem"><button>Copy share link</button></li>
      <li role="menuitem"><button>Copy PNG</button></li>
      <li role="menuitem"><button>Copy checklist</button></li>
      <li role="menuitem"><button>Copy Markdown</button></li>
    </ul>
  {/if}
</div>

<style>
  .copy-menu { position: relative; }
  .copy-menu__trigger {
    padding: 8px 12px;
    border-radius: 8px;
    border: 1px solid rgba(13, 18, 32, 0.08);
    background: transparent;
    font: 600 14px/1 "Manrope", sans-serif;
    cursor: pointer;
  }
  .copy-menu__list {
    position: absolute;
    top: 100%;
    right: 0;
    z-index: 20;
    min-width: 180px;
    padding: 4px;
    margin: 4px 0 0 0;
    list-style: none;
    background: var(--surface);
    border: 1px solid rgba(13, 18, 32, 0.08);
    border-radius: 10px;
    box-shadow: 0 8px 24px rgba(13, 18, 32, 0.12);
  }
  .copy-menu__list button {
    width: 100%;
    text-align: left;
    padding: 8px 10px;
    border-radius: 6px;
    border: none;
    background: transparent;
    font: 500 13px/1.4 "Manrope", sans-serif;
    cursor: pointer;
  }
  .copy-menu__list button:hover { background: rgba(110, 86, 207, 0.08); }
</style>