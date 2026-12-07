<script lang="ts">
  import { appState } from "../stores/app.svelte";
  import { t, tx, localeState } from "../stores/locale.svelte";
  import Icon from "./Icon.svelte";
  import { helpTip } from "../actions/helpTip";
  import { ensureFamily } from "../lib/fallback-guard";
  import { morphIn, settleIn } from "../lib/motion";
  import {
    CATEGORIES, picker, closePicker, toggleCategory, resetCriteria, runPick,
    chooseCandidate, openStackFor, savePicked, downloadPicked, activeCount
  } from "../lib/criteria.svelte";

  let dialog = $state<HTMLDivElement | null>(null);
  let scrollRef = $state<HTMLDivElement | null>(null);
  let resultRef = $state<HTMLDivElement | null>(null);
  let fontOk = $state(false);

  const L = (ru: string, en: string) => (localeState.current === "ru" ? ru : en);

  /* After a run the categories step aside — the window becomes the result. */
  let resultMode = $derived(picker.searched);

  /* The row of search buttons grows into this window. Same curve as every
     other entrance in the app; opacity + transform only. */
  $effect(() => {
    if (!picker.open || !dialog) return;
    morphIn(dialog, picker.origin);
  });

  $effect(() => {
    const slug = picker.result?.font.slug;
    if (!slug || !resultRef) return;
    settleIn(resultRef, { from: 12 });
  });

  /* Specimen is only shown as verified when the real family loaded (I4). */
  $effect(() => {
    const res = picker.result;
    if (!res) return;
    fontOk = false;
    let alive = true;
    const ws = [400, 700].filter((w) => res.font.weights.includes(w));
    ensureFamily(res.font, ws.length ? ws : [res.font.weights[0]]).then((r) => {
      if (alive) fontOk = r.status === "verified";
    });
    return () => { alive = false; };
  });

  /* Esc and browser Back close the picker before anything else. */
  $effect(() => {
    if (!picker.open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      closePicker();
    };
    const onPop = () => closePicker();
    window.addEventListener("keydown", onKey);
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("popstate", onPop);
    };
  });

  function run() {
    if (appState.catalogStatus !== "ready" || picker.running) return;
    picker.running = true;
    window.setTimeout(() => {
      runPick();
      requestAnimationFrame(() => { if (scrollRef) scrollRef.scrollTop = 0; });
    }, 200);
  }

  function backToCriteria() {
    picker.searched = false;
    requestAnimationFrame(() => { if (scrollRef) scrollRef.scrollTop = 0; });
  }

  function resetAll() {
    resetCriteria();
    requestAnimationFrame(() => { if (scrollRef) scrollRef.scrollTop = 0; });
  }

  function setChip(id: string, value: string) {
    picker.values[id] = value;
  }

  function toggleMulti(id: string, value: string) {
    const cur = (picker.values[id] as string[]) ?? [];
    picker.values[id] = cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value];
  }
</script>

{#if picker.open}
  <button class="picker-scrim" onclick={closePicker} tabindex="-1" aria-label={t("a11y.close")}></button>

  <div
    class="picker glass-strong"
    bind:this={dialog}
    role="dialog"
    aria-modal="true"
    aria-label={tx("Подбор шрифта по критериям", "Font picker by criteria")}
  >
    <header class="picker__top">
      <button
        class="icon-btn"
        onclick={closePicker}
        aria-label={t("a11y.close")}
        use:helpTip={{ title: t("tips.close.title"), body: t("tips.close.body"), delay: 1500 }}
      ><Icon name="x" size={18} /></button>

      <div class="picker__title">
        <h2>{resultMode ? tx("Результат подбора", "Match result") : tx("Подбор шрифта", "Font picker")}</h2>
        <span>
          {resultMode
            ? tx("Найдено совпадений: " + picker.total, "Matches found: " + picker.total)
            : tx("Шесть категорий критериев", "Six categories of criteria")}
        </span>
      </div>

      <button
        class="run-btn"
        class:busy={picker.running}
        onclick={run}
        disabled={appState.catalogStatus !== "ready"}
        aria-label={tx("Запустить подбор", "Run matching")}
        use:helpTip={{ title: tx("Запустить подбор", "Run matching"), body: tx("Подберёт шрифт по выбранным критериям.", "Matches a font against the selected criteria."), delay: 1500 }}
      >
        <svg class="run-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M12 3l1.9 4.6 4.6 1.9-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z" />
          <path d="M18.5 14.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
        </svg>
      </button>
    </header>

    <div class="picker__scroll" bind:this={scrollRef}>
      {#if resultMode}
        <div class="result" bind:this={resultRef}>
          {#if picker.result}
            {@const res = picker.result}
            <div class="result__head">
              <span class="result__tag">{tx("Подобранный шрифт", "Matched font")}</span>
              <span class="result__score">{res.score}</span>
            </div>
            <div class="specimen" class:ok={fontOk} style="font-family: '{res.font.name}', var(--font-display)">
              {res.font.name}
            </div>
            <div class="specimen-line" class:ok={fontOk} style="font-family: '{res.font.name}', var(--font-ui)">
              Съешь же ещё these glyphs · 0123456789 · ₽ №
            </div>
            {#if !fontOk}
              <div class="result__warn">{tx("Шрифт ещё грузится — показан резервный.", "Font is still loading — a fallback is shown.")}</div>
            {/if}
            <div class="facts">
              <span class="fact">{t(`categories.${res.font.category === "SERIF" ? "serif" : res.font.category === "SANS_SERIF" ? "sans" : res.font.category === "MONOSPACE" ? "mono" : res.font.category === "DISPLAY" ? "display" : "handwriting"}`)}</span>
              <span class="fact">x-height {Math.round(res.traits.xh * 100)}%</span>
              <span class="fact">{res.font.weights.length} {tx("весов", "weights")}</span>
              {#if res.font.variable}<span class="fact">variable</span>{/if}
              {#if res.font.italic}<span class="fact">italic</span>{/if}
              {#if res.font.license}<span class="fact">{res.font.license}</span>{/if}
              {#if res.font.designer}<span class="fact">{res.font.designer}</span>{/if}
            </div>
            {#if res.notes.length}
              <ul class="notes">
                {#each res.notes as note (note)}<li>{note}</li>{/each}
              </ul>
            {/if}

            <div class="result__actions">
              <button class="act primary" onclick={() => openStackFor(res.font)}>
                <Icon name="arrow-right" size={16} />
                <span>{tx("Подобрать стек шрифту", "Build a stack for it")}</span>
              </button>
              <button class="act" onclick={() => savePicked(res.font)}>
                <Icon name="bookmark" size={16} />
                <span>{t("card.save")}</span>
              </button>
              <button class="act" onclick={() => downloadPicked(res.font)}>
                <Icon name="download" size={16} />
                <span>{tx("Скачать .md", "Download .md")}</span>
              </button>
            </div>

            {#if picker.candidates.length > 1}
              <div class="alts">
                <span class="alts__label">{tx("Другие варианты", "Other candidates")}</span>
                <div class="chips">
                  {#each picker.candidates as cand (cand.font.slug)}
                    <button
                      class="chip"
                      class:on={cand.font.slug === res.font.slug}
                      onclick={() => chooseCandidate(cand.font.slug)}
                    >{cand.font.name} · {cand.score}</button>
                  {/each}
                </div>
              </div>
            {/if}
          {:else}
            <div class="result__empty">
              <Icon name="alert" size={24} />
              <p>{tx("Под эти критерии ничего не нашлось.", "Nothing matches these criteria.")}</p>
            </div>
          {/if}
        </div>
      {:else}
        {#each CATEGORIES as cat, i (cat.id)}
          {@const open = picker.openCat === cat.id}
          {@const n = activeCount(cat, picker.values)}
          <section class="cat" class:open>
            <button class="cat__head" onclick={() => toggleCategory(cat.id)} aria-expanded={open}>
              <span class="cat__num">{i + 1}</span>
              <span class="cat__name">{L(cat.ru, cat.en)}</span>
              {#if n > 0}<span class="cat__count">{n}</span>{/if}
              <Icon name="chevron-down" size={16} class="cat__chev" />
            </button>
            <div class="cat__body" class:open>
              <div class="cat__inner">
                <div class="cat__pad">
                  {#each cat.items as c (c.id)}
                    <div class="crit">
                      <div class="crit__head">
                        <span class="crit__label">{L(c.ru, c.en)}</span>
                        {#if c.hint}<span class="crit__hint">{L(c.hint[0], c.hint[1])}</span>{/if}
                      </div>

                      {#if c.kind === "chips"}
                        <div class="chips" role="group" aria-label={L(c.ru, c.en)}>
                          {#each c.opts ?? [] as opt (opt.v)}
                            <button
                              class="chip"
                              class:on={picker.values[c.id] === opt.v}
                              onclick={() => setChip(c.id, opt.v)}
                              aria-pressed={picker.values[c.id] === opt.v}
                            >{L(opt.ru, opt.en)}</button>
                          {/each}
                        </div>
                      {:else if c.kind === "multi"}
                        <div class="chips" role="group" aria-label={L(c.ru, c.en)}>
                          {#each c.opts ?? [] as opt (opt.v)}
                            <button
                              class="chip"
                              class:on={(picker.values[c.id] as string[]).includes(opt.v)}
                              onclick={() => toggleMulti(c.id, opt.v)}
                              aria-pressed={(picker.values[c.id] as string[]).includes(opt.v)}
                            >{L(opt.ru, opt.en)}</button>
                          {/each}
                        </div>
                      {:else if c.kind === "toggle"}
                        <button
                          class="switch"
                          class:on={picker.values[c.id] === true}
                          onclick={() => (picker.values[c.id] = !picker.values[c.id])}
                          aria-pressed={picker.values[c.id] === true}
                        >
                          <span class="knob"></span>
                          <span>{picker.values[c.id] ? tx("Включено", "On") : tx("Выключено", "Off")}</span>
                        </button>
                      {:else}
                        <input
                          class="text"
                          type="text"
                          value={String(picker.values[c.id] ?? "")}
                          oninput={(e) => (picker.values[c.id] = e.currentTarget.value)}
                          placeholder={tx("Введите значение…", "Type a value…")}
                          aria-label={L(c.ru, c.en)}
                        />
                      {/if}
                    </div>
                  {/each}
                </div>
              </div>
            </div>
          </section>
        {/each}
      {/if}
    </div>

    <footer class="picker__foot">
      {#if resultMode}
        <button class="foot-btn ghost" onclick={backToCriteria}>
          <Icon name="arrow-left" size={15} />
          <span>{tx("Критерии", "Criteria")}</span>
        </button>
      {:else}
        <span class="foot-spacer"></span>
      {/if}
      <button class="foot-btn" onclick={resetAll}>{tx("Сбросить критерии", "Reset criteria")}</button>
    </footer>
  </div>
{/if}

<style>
  .picker-scrim {
    position: fixed;
    inset: 0;
    z-index: 72;
    border: none;
    padding: 0;
    background: var(--scrim);
    backdrop-filter: blur(10px) saturate(1.1);
    -webkit-backdrop-filter: blur(10px) saturate(1.1);
    cursor: default;
    animation: picker-fade 260ms var(--ease-out);
  }
  @keyframes picker-fade {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  .picker {
    position: fixed;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    z-index: 73;
    width: min(940px, calc(100vw - 32px));
    height: min(860px, calc(100vh - 48px));
    display: flex;
    flex-direction: column;
    border-radius: var(--r-lg);
    overflow: hidden;
    box-shadow: var(--shadow-ambient);
  }
  .picker__top {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px 16px;
    border-bottom: 1px solid var(--line);
    flex: 0 0 auto;
  }
  .picker__title { flex: 1 1 auto; min-width: 0; text-align: center; }
  .picker__title h2 { margin: 0; font: 500 16px/1.2 var(--font-ui); color: var(--ink); }
  .picker__title span {
    font: 400 10px/1.4 var(--font-mono);
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .icon-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 38px;
    height: 38px;
    flex: 0 0 auto;
    border-radius: var(--r-pill);
    border: 1px solid var(--line);
    background: transparent;
    color: var(--ink);
    cursor: pointer;
    transition: border-color var(--t-fast) var(--ease-out), color var(--t-fast) var(--ease-out), transform var(--t-fast) var(--ease-out);
  }
  .icon-btn:hover { border-color: color-mix(in srgb, var(--iris) 50%, var(--line)); color: var(--iris); }
  .icon-btn:active { transform: scale(0.94); }
  .run-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    flex: 0 0 auto;
    border-radius: var(--r-pill);
    border: 1px solid color-mix(in srgb, var(--iris) 45%, var(--line));
    background: color-mix(in srgb, var(--iris) 14%, transparent);
    color: var(--iris);
    cursor: pointer;
    transition: background var(--t-fast) var(--ease-out), transform var(--t-fast) var(--ease-out);
  }
  .run-btn:hover:not(:disabled) { background: color-mix(in srgb, var(--iris) 24%, transparent); }
  .run-btn:active:not(:disabled) { transform: scale(0.94); }
  .run-btn:disabled { opacity: 0.45; cursor: not-allowed; }
  .run-btn.busy .run-icon { animation: run-spin 900ms var(--ease-inout) infinite; }
  @keyframes run-spin { to { transform: rotate(180deg); } }

  /* BLOCK flow, not flex: flex children shrink and clip their own content —
     that is what cut the criteria in half and pushed the collapsed headers. */
  .picker__scroll {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 14px 16px 18px;
    display: block;
  }
  .cat {
    display: block;
    border: 1px solid var(--line);
    border-radius: var(--r-md);
    background: var(--field);
    overflow: hidden;
    transition: border-color var(--t-med) var(--ease-out);
  }
  .cat + .cat { margin-top: 10px; }
  .cat.open { border-color: color-mix(in srgb, var(--iris) 32%, var(--line)); }
  .cat__head {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 13px 14px;
    border: none;
    background: transparent;
    color: var(--ink);
    cursor: pointer;
    text-align: left;
  }
  .cat__num {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    flex: 0 0 22px;
    border-radius: var(--r-pill);
    background: var(--glass);
    font: 700 10px/1 var(--font-mono);
    color: var(--muted);
  }
  .cat__name { flex: 1 1 auto; min-width: 0; font: 500 14px/1.3 var(--font-ui); }
  .cat__count {
    flex: 0 0 auto;
    padding: 3px 8px;
    border-radius: var(--r-pill);
    background: color-mix(in srgb, var(--iris) 15%, transparent);
    color: var(--iris);
    font: 700 10px/1 var(--font-mono);
  }
  .cat__head :global(.cat__chev) {
    flex: 0 0 auto;
    color: var(--muted);
    transition: transform var(--t-med) var(--ease-out);
  }
  .cat.open .cat__head :global(.cat__chev) { transform: rotate(180deg); }
  /* Accordion: 0fr -> 1fr with an overflow-hidden, min-height:0 child.
     The track sizes to the real content, so nothing is ever cut off. */
  .cat__body {
    display: grid;
    grid-template-rows: 0fr;
    transition: grid-template-rows 340ms var(--ease-out);
  }
  .cat__body.open { grid-template-rows: 1fr; }
  .cat__inner { overflow: hidden; min-height: 0; }
  .cat__pad {
    padding: 0 14px 6px;
    opacity: 0;
    transform: translateY(-6px);
    transition: opacity 240ms var(--ease-out), transform 300ms var(--ease-out);
  }
  .cat__body.open .cat__pad { opacity: 1; transform: none; }
  .crit { padding: 12px 0; border-top: 1px solid var(--line); display: flex; flex-direction: column; gap: 8px; }
  .crit__head { display: flex; flex-direction: column; gap: 2px; }
  .crit__label { font: 500 12px/1.3 var(--font-ui); color: var(--ink); }
  .crit__hint { font: 300 11px/1.4 var(--font-ui); color: var(--muted); }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip {
    padding: 7px 12px;
    border-radius: var(--r-pill);
    border: 1px solid var(--line);
    background: transparent;
    color: var(--muted);
    font: 500 11px/1 var(--font-ui);
    cursor: pointer;
    transition: background var(--t-fast) var(--ease-out), color var(--t-fast) var(--ease-out),
                border-color var(--t-fast) var(--ease-out), transform var(--t-fast) var(--ease-out);
  }
  .chip:hover { color: var(--ink); border-color: color-mix(in srgb, var(--iris) 40%, var(--line)); }
  .chip:active { transform: scale(0.96); }
  .chip.on { background: var(--ink); border-color: var(--ink); color: var(--bg); }
  .switch {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    align-self: flex-start;
    padding: 6px 12px 6px 6px;
    border-radius: var(--r-pill);
    border: 1px solid var(--line);
    background: transparent;
    color: var(--muted);
    font: 500 11px/1 var(--font-ui);
    cursor: pointer;
    transition: color var(--t-fast) var(--ease-out), border-color var(--t-fast) var(--ease-out);
  }
  .switch .knob {
    width: 30px;
    height: 18px;
    flex: 0 0 auto;
    border-radius: var(--r-pill);
    background: var(--line-strong);
    position: relative;
    transition: background var(--t-fast) var(--ease-out);
  }
  .switch .knob::after {
    content: "";
    position: absolute;
    top: 2px;
    left: 2px;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--bg);
    transition: transform var(--t-med) var(--ease-out);
  }
  .switch.on { color: var(--iris); border-color: color-mix(in srgb, var(--iris) 45%, var(--line)); }
  .switch.on .knob { background: var(--iris); }
  .switch.on .knob::after { transform: translateX(12px); }
  .text {
    width: 100%;
    padding: 9px 12px;
    border-radius: var(--r-sm);
    border: 1px solid var(--line);
    background: var(--glass);
    color: var(--ink);
    font: 400 13px/1.3 var(--font-ui);
    outline: none;
    transition: border-color var(--t-fast) var(--ease-out);
  }
  .text:focus { border-color: color-mix(in srgb, var(--iris) 55%, var(--line)); }

  /* Result */
  .result {
    padding: 18px;
    border-radius: var(--r-md);
    border: 1px solid color-mix(in srgb, var(--iris) 30%, var(--line));
    background: var(--glass);
  }
  .result__head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .result__tag {
    font: 500 9px/1 var(--font-mono);
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .result__score { font: 700 20px/1 var(--font-display); color: var(--iris); }
  .specimen {
    margin-top: 10px;
    font-size: clamp(28px, 5vw, 44px);
    font-weight: 700;
    line-height: 1.1;
    color: var(--ink);
    overflow-wrap: anywhere;
    opacity: 0.55;
    transition: opacity var(--t-slow) var(--ease-out);
  }
  .specimen.ok { opacity: 1; }
  .specimen-line {
    margin-top: 8px;
    font-size: 16px;
    font-weight: 400;
    color: var(--muted);
    overflow-wrap: anywhere;
    opacity: 0.55;
    transition: opacity var(--t-slow) var(--ease-out);
  }
  .specimen-line.ok { opacity: 1; }
  .result__warn { margin-top: 8px; font: 300 11px/1.4 var(--font-ui); color: var(--amber); }
  .facts { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
  .fact {
    padding: 5px 10px;
    border-radius: var(--r-pill);
    background: var(--field);
    border: 1px solid var(--line);
    font: 500 10px/1 var(--font-mono);
    letter-spacing: 0.04em;
    color: var(--muted);
  }
  .notes { margin: 12px 0 0; padding-left: 18px; display: flex; flex-direction: column; gap: 4px; }
  .notes li { font: 300 12px/1.4 var(--font-ui); color: var(--muted); }
  .result__actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; }
  .act {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 11px 16px;
    border-radius: var(--r-pill);
    border: 1px solid var(--line);
    background: var(--glass);
    color: var(--ink);
    font: 500 12px/1 var(--font-ui);
    cursor: pointer;
    transition: border-color var(--t-fast) var(--ease-out), color var(--t-fast) var(--ease-out), transform var(--t-fast) var(--ease-out);
  }
  .act:hover { border-color: color-mix(in srgb, var(--iris) 50%, var(--line)); color: var(--iris); }
  .act:active { transform: scale(0.97); }
  .act.primary { background: var(--ink); border-color: var(--ink); color: var(--bg); }
  .act.primary:hover { color: var(--bg); opacity: 0.9; }
  .alts { margin-top: 16px; display: flex; flex-direction: column; gap: 8px; }
  .alts__label {
    font: 500 9px/1 var(--font-mono);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .result__empty { display: flex; flex-direction: column; align-items: center; gap: 10px; color: var(--muted); padding: 24px 0; }
  .result__empty p { margin: 0; font: 300 13px/1.5 var(--font-ui); }

  /* Always the last thing on the screen. */
  .picker__foot {
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 12px 16px;
    border-top: 1px solid var(--line);
    background: var(--glass);
  }
  .foot-spacer { flex: 0 0 auto; }
  .foot-btn {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 10px 18px;
    border-radius: var(--r-pill);
    border: 1px solid var(--line);
    background: transparent;
    color: var(--muted);
    font: 500 12px/1 var(--font-ui);
    cursor: pointer;
    transition: color var(--t-fast) var(--ease-out), border-color var(--t-fast) var(--ease-out), transform var(--t-fast) var(--ease-out);
  }
  .foot-btn:hover { color: var(--iris); border-color: color-mix(in srgb, var(--iris) 45%, var(--line)); }
  .foot-btn:active { transform: scale(0.97); }
  .foot-btn.ghost { color: var(--ink); }

  @media (max-width: 767px) {
    .picker {
      width: calc(100vw - 16px);
      height: calc(100dvh - 24px);
      border-radius: 18px;
    }
    .picker__top { padding: 10px 12px; gap: 8px; }
    .picker__title h2 { font-size: 14px; }
    .picker__title span { font-size: 9px; }
    .picker__scroll { padding: 12px 12px 16px; }
    .icon-btn { width: 34px; height: 34px; }
    .run-btn { width: 40px; height: 40px; }
    .cat__head { padding: 12px; gap: 8px; }
    .cat__name { font-size: 13px; }
    .cat__pad { padding: 0 12px 4px; }
    .result { padding: 14px; }
    .act { flex: 1 1 auto; justify-content: center; }
    .picker__foot { padding: 10px 12px; }
    .foot-btn { padding: 10px 14px; font-size: 11px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .cat__body, .cat__pad { transition: none; }
    .cat__pad { opacity: 1; transform: none; }
  }
</style>