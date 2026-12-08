<script lang="ts">
  import { appState, showToast } from "../stores/app.svelte";
  import { t, tx, localeState } from "../stores/locale.svelte";
  import Icon from "./Icon.svelte";
  import { helpTip } from "../actions/helpTip";
  import { ensureFamily } from "../lib/fallback-guard";
  import { DOCK_EASE, reduced } from "../lib/motion";
  import { buildScale, type ScaleRow } from "$core/scale";
  import { stackFor } from "$core/css";
  import { nearestWeight } from "$core/snap";
  import { scaleState, openScale } from "../stores/scale.svelte";
  import {
    CATEGORIES, picker, closePicker, toggleCategory, resetCriteria, runPick,
    chooseCandidate, toggleShowAll, openStackFor, savePicked, downloadPicked,
    bestStackFor, activeCount
  } from "../lib/criteria.svelte";

  let dialog = $state<HTMLDivElement | null>(null);
  let scrollRef = $state<HTMLDivElement | null>(null);
  let fontOk = $state(false);
  let entering = $state(false);
  let ladderOpen = $state(false);

  const L = (ru: string, en: string) => (localeState.current === "ru" ? ru : en);
  let resultMode = $derived(picker.searched);

  const SAMPLE = "Шрифт шуршит и шлёт свой штрих";

  /* The four characters a RU–EN layout actually breaks on. */
  const GLYPHS = ["ё", "й", "№", "₽"];
  let glyphState = $state<Record<string, boolean>>({});
  let probe: HTMLCanvasElement | null = null;

  /* Real coverage test, not a guess from the catalogue: a character the family
     does not carry is rendered by the next font in the stack, so its advance
     width equals the pure-fallback width. Two different fallbacks make a
     coincidental match impossible. Runs only after the family is verified,
     otherwise an unloaded font would report every glyph as missing. */
  function probeGlyphs(family: string) {
    if (typeof document === "undefined") return;
    if (!probe) probe = document.createElement("canvas");
    const ctx = probe.getContext("2d");
    if (!ctx) return;
    const size = 96;
    const out: Record<string, boolean> = {};
    for (const ch of GLYPHS) {
      let carries = false;
      for (const fb of ["monospace", "serif"]) {
        ctx.font = `${size}px ${fb}`;
        const base = ctx.measureText(ch).width;
        ctx.font = `${size}px "${family}", ${fb}`;
        const test = ctx.measureText(ch).width;
        if (Math.abs(test - base) > 0.4) { carries = true; break; }
      }
      out[ch] = carries;
    }
    glyphState = out;
  }

  function glyphTone(ch: string): "yes" | "no" | "wait" {
    const v = glyphState[ch];
    return v === true ? "yes" : v === false ? "no" : "wait";
  }

  function glyphTitle(ch: string): string {
    const tone = glyphTone(ch);
    if (tone === "wait") return tx("Проверяем поддержку…", "Checking support…");
    return tone === "yes"
      ? tx(`«${ch}» есть в шрифте`, `“${ch}” is in the font`)
      : tx(`«${ch}» нет в шрифте — подставится резервный`, `“${ch}” is missing — a fallback is used`);
  }

  /* OPENING — the glass never changes colour.
     Phone: opacity only, so the blurred backdrop is rasterised once and just
     composited. Desktop: the morph (translate + scale) on the GPU. */
  $effect(() => {
    if (!picker.open || !dialog) return;
    const el = dialog;
    if (reduced()) return;
    const coarse = matchMedia("(pointer: coarse), (max-width: 767px)").matches;
    const r = el.getBoundingClientRect();
    const o = picker.origin;
    const scale = o && r.width ? Math.max(0.55, Math.min(1, o.w / r.width)) : 0.94;
    const dx = o ? o.x + o.w / 2 - (r.left + r.width / 2) : 0;
    const dy = o ? o.y + o.h / 2 - (r.top + r.height / 2) : 12;

    const frames: Keyframe[] = coarse
      ? [{ opacity: 0 }, { opacity: 1 }]
      : [
          { opacity: 0, transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(${scale})` },
          { opacity: 1, transform: "translate(-50%, -50%) translate(0px, 0px) scale(1)" }
        ];

    entering = true;
    const a = el.animate(frames, {
      duration: coarse ? 220 : 420,
      easing: DOCK_EASE,
      fill: "backwards"
    });
    a.finished.then(() => { entering = false; }).catch(() => { entering = false; });
    return () => { a.cancel(); entering = false; };
  });

  /* Specimen is only shown as verified when the real family loaded (I4).
     600 is included so the H3–H6 rungs of the ladder are real too. */
  $effect(() => {
    const res = picker.result;
    if (!res) return;
    fontOk = false;
    glyphState = {};
    let alive = true;
    const ws = [400, 600, 700].filter((w) => res.font.weights.includes(w));
    ensureFamily(res.font, ws.length ? ws : [res.font.weights[0]]).then((r) => {
      if (!alive) return;
      fontOk = r.status === "verified";
      if (fontOk) probeGlyphs(res.font.name);
    });
    return () => { alive = false; };
  });

  /* The H1–H6 ladder is the real scale engine, not an eyeballed ramp: every
     rung is snapped to a weight the family actually ships (I8). */
  const ladder = $derived.by<ScaleRow[]>(() => {
    const res = picker.result;
    if (!res || !ladderOpen) return [];
    const f = res.font;
    const avail = f.weights?.length ? f.weights : [400];
    const dw = nearestWeight(avail, 700).weight;
    const sw = nearestWeight(avail, 600).weight;
    const stack = stackFor(f);
    try {
      return buildScale({
        baseSize: 16,
        ratio: 1.25,
        mode: "desktop",
        weights: { display: dw, bridge: sw, subhead: sw, body: 400 },
        families: { display: f.name, body: f.name },
        stacks: { display: stack, bridge: stack, subhead: stack, body: stack },
        available: { display: avail, body: avail },
        bridgeFont: "display",
        lineHeight: "auto",
        tracking: "auto"
      }).filter((r) => r.step.startsWith("h"));
    } catch {
      return [];
    }
  });

  /* Esc and browser Back close the picker — but the scale drawer, when it is
     open on top, owns Esc first. */
  $effect(() => {
    if (!picker.open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (scaleState.open) return;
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
    ladderOpen = false;
    requestAnimationFrame(() => { if (scrollRef) scrollRef.scrollTop = 0; });
  }

  /* The ruler opens the same scale drawer the cards use, seeded with the best
     stack for the font currently on stage. */
  function openScaleFor() {
    const res = picker.result;
    if (!res) return;
    const stack = bestStackFor(res.font);
    if (!stack) {
      showToast(tx("Стек не собран — смягчите критерии", "No stack found — relax the criteria"));
      return;
    }
    openScale(stack);
  }

  function setChip(id: string, value: string) { picker.values[id] = value; }

  function toggleMulti(id: string, value: string) {
    const cur = (picker.values[id] as string[]) ?? [];
    picker.values[id] = cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value];
  }
</script>

{#if picker.open}
  <button class="picker-scrim" onclick={closePicker} tabindex="-1" aria-label={t("a11y.close")}></button>

  <div
    class="picker glass-strong"
    class:entering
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

    <div class="picker__scroll" class:result-mode={resultMode} bind:this={scrollRef}>
      {#if resultMode}
        {#if picker.result}
          {@const res = picker.result}
          {@const rank = picker.candidates.findIndex((c) => c.font.slug === res.font.slug) + 1}
          {@const shown = picker.showAll ? picker.candidates : picker.candidates.slice(0, 8)}
          <div class="result" class:compact={picker.showAll}>
            <div class="result__head">
              <span class="result__tag">{tx("Подобранный шрифт", "Matched font")} · #{rank}</span>
              <span class="result__score">{res.score}</span>
            </div>
            <div class="specimen" class:ok={fontOk} style="font-family: '{res.font.name}', var(--font-display)">
              {res.font.name}
            </div>

            <div class="sample-row">
              <p class="specimen-line" class:ok={fontOk} style="font-family: '{res.font.name}', var(--font-ui)">
                {SAMPLE}
              </p>
              <div class="sample-tools">
                <button
                  class="tool-btn"
                  class:on={ladderOpen}
                  onclick={() => (ladderOpen = !ladderOpen)}
                  aria-expanded={ladderOpen}
                  aria-label={ladderOpen
                    ? tx("Скрыть лестницу H1–H6", "Hide the H1–H6 ladder")
                    : tx("Показать шрифт в H1–H6", "Show the font in H1–H6")}
                ><Icon name="chevron-down" size={16} class="chev" /></button>
                <button
                  class="tool-btn"
                  onclick={openScaleFor}
                  aria-label={tx("Открыть калькулятор шкалы", "Open scale calculator")}
                ><Icon name="scale" size={16} /></button>
              </div>
              <div class="glyphs" role="group" aria-label={tx("Поддержка символов", "Glyph coverage")}>
                {#each GLYPHS as ch (ch)}
                  <span
                    class="glyph"
                    class:yes={glyphTone(ch) === "yes"}
                    class:no={glyphTone(ch) === "no"}
                    title={glyphTitle(ch)}
                    aria-label={glyphTitle(ch)}
                    style="font-family: '{res.font.name}', var(--font-ui)"
                  >{ch}</span>
                {/each}
              </div>
            </div>

            {#if !fontOk}
              <div class="result__warn">{tx("Шрифт ещё грузится — показан резервный.", "Font is still loading — a fallback is shown.")}</div>
            {/if}

            {#if ladderOpen && ladder.length}
              <div class="ladder">
                <span class="ladder__note">{tx("Кегли реальные, превью ×0.6", "Real sizes, preview ×0.6")}</span>
                {#each ladder as row (row.step)}
                  <div class="ladder__row">
                    <span class="ladder__meta">
                      {row.step.toUpperCase()}
                      <em>{row.px}px · {row.weight}{row.snaps.length ? ` (${row.snaps[0].requested}→${row.snaps[0].actual})` : ""}</em>
                    </span>
                    <span
                      class="ladder__sample"
                      class:ok={fontOk}
                      style="--px: {row.px}px; font-family: {row.stack}; font-weight: {row.weight}; line-height: {row.lineHeight}; letter-spacing: {row.tracking}em;"
                    >{SAMPLE}</span>
                  </div>
                {/each}
              </div>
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
                <Icon name="arrow-right" size={15} />
                <span>{tx("Подобрать стек шрифту", "Build a stack for it")}</span>
              </button>
              <button class="act" onclick={() => savePicked(res.font)}>
                <Icon name="bookmark" size={15} />
                <span>{t("card.save")}</span>
              </button>
              <button class="act" onclick={() => downloadPicked(res.font)}>
                <Icon name="download" size={15} />
                <span>{tx("Скачать .md", "Download .md")}</span>
              </button>
            </div>

            {#if picker.candidates.length > 1}
              <!-- The ranking is fixed: choosing a variant never reorders the
                   list, it only moves the accent highlight. -->
              <div class="alts" class:all={picker.showAll}>
                <span class="alts__label">
                  {tx("Остальные варианты", "Other variants")} · {picker.candidates.length}
                </span>
                <div class="alts__scroll">
                  <div class="chips">
                    {#each shown as cand, j (cand.font.slug)}
                      <button
                        class="chip"
                        class:current={cand.font.slug === res.font.slug}
                        style="--i: {j}"
                        aria-pressed={cand.font.slug === res.font.slug}
                        onclick={() => chooseCandidate(cand.font.slug)}
                      >#{j + 1} {cand.font.name} · {cand.score}</button>
                    {/each}
                    {#if !picker.showAll && picker.candidates.length > 8}
                      <button class="chip chip-more" onclick={toggleShowAll}>
                        {tx("Показать все", "Show all")} · {picker.candidates.length}
                      </button>
                    {:else if picker.showAll}
                      <button class="chip chip-more" onclick={toggleShowAll}>
                        {tx("Свернуть", "Collapse")}
                      </button>
                    {/if}
                  </div>
                </div>
              </div>
            {/if}
          </div>
        {:else}
          <div class="result">
            <div class="result__empty">
              <Icon name="alert" size={24} />
              <p>{tx("Под эти критерии ничего не нашлось.", "Nothing matches these criteria.")}</p>
            </div>
          </div>
        {/if}
      {:else}
        {#each CATEGORIES as cat, i (cat.id)}
          {@const open = picker.openCat === cat.id}
          {@const n = activeCount(cat, picker.values)}
          <section class="cat" class:open style="animation-delay: {i * 45 + 70}ms">
            <button class="cat__head" onclick={() => toggleCategory(cat.id)} aria-expanded={open}>
              <span class="cat__num">{i + 1}</span>
              <span class="cat__name">{L(cat.ru, cat.en)}</span>
              {#if n > 0}<span class="cat__count">{n}</span>{/if}
              <Icon name="chevron-down" size={16} class="cat__chev" />
            </button>
            <div class="cat__body" class:open>
              <div class="cat__inner">
                <div class="cat__pad">
                  {#each cat.items as c, j (c.id)}
                    <div class="crit" style="--i: {j}">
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
    animation: picker-fade 220ms var(--ease-out);
  }
  @keyframes picker-fade { from { opacity: 0; } to { opacity: 1; } }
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
  .picker.entering { will-change: opacity, transform; }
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

  .picker__scroll {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 14px 16px 18px;
    display: block;
  }
  .picker__scroll.result-mode { display: flex; flex-direction: column; }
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
  .cat__body {
    display: grid;
    grid-template-rows: 0fr;
    transition: grid-template-rows 420ms var(--ms-dock-ease);
  }
  .cat__body.open { grid-template-rows: 1fr; }
  .cat__inner { overflow: hidden; min-height: 0; }
  .cat__pad { padding: 0 14px 6px; }
  .crit {
    padding: 12px 0;
    border-top: 1px solid var(--line);
    display: flex;
    flex-direction: column;
    gap: 8px;
    opacity: 0;
    filter: blur(5px);
    transform: translate3d(0, 10px, 0) scale(0.98);
    transition: opacity 160ms ease, transform 280ms ease, filter 160ms ease;
  }
  .cat__body.open .crit {
    opacity: 1;
    filter: none;
    transform: none;
    transition:
      opacity 400ms ease calc(var(--i, 0) * 45ms + 70ms),
      transform 700ms var(--ms-dock-ease) calc(var(--i, 0) * 45ms + 70ms),
      filter 400ms ease calc(var(--i, 0) * 45ms + 70ms);
  }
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
                border-color var(--t-fast) var(--ease-out), transform var(--t-fast) var(--ease-out),
                box-shadow var(--t-fast) var(--ease-out);
  }
  .chip:hover { color: var(--ink); border-color: color-mix(in srgb, var(--iris) 40%, var(--line)); }
  .chip:active { transform: scale(0.96); }
  .chip.on { background: var(--ink); border-color: var(--ink); color: var(--bg); }
  .chip.current {
    background: var(--iris);
    border-color: var(--iris);
    color: var(--on-accent);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--iris) 22%, transparent);
  }
  .chip.current:hover { color: var(--on-accent); border-color: var(--iris); filter: brightness(1.06); }
  .chip-more {
    color: var(--iris);
    border-color: color-mix(in srgb, var(--iris) 45%, var(--line));
    background: color-mix(in srgb, var(--iris) 10%, transparent);
  }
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

  .result {
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    flex-direction: column;
    padding: 18px;
    border-radius: var(--r-md);
    border: 1px solid color-mix(in srgb, var(--iris) 30%, var(--line));
    background: var(--glass);
  }
  .result__head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex: 0 0 auto; }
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
    flex: 0 0 auto;
    transition: opacity var(--t-slow) var(--ease-out), font-size 320ms var(--ms-dock-ease);
  }
  .specimen.ok { opacity: 1; }

  /* Sample line · ladder toggle · ruler · live glyph coverage. */
  .sample-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    margin-top: 8px;
    flex: 0 0 auto;
  }
  .specimen-line {
    flex: 1 1 220px;
    min-width: 0;
    margin: 0;
    font-size: 16px;
    font-weight: 400;
    line-height: 1.45;
    color: var(--muted);
    overflow-wrap: anywhere;
    opacity: 0.55;
    transition: opacity var(--t-slow) var(--ease-out), font-size 320ms var(--ms-dock-ease);
  }
  .specimen-line.ok { opacity: 1; }
  .sample-tools { display: flex; gap: 5px; flex: 0 0 auto; }
  .tool-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    padding: 0;
    border-radius: var(--r-pill);
    border: 1px solid var(--line);
    background: transparent;
    color: var(--muted);
    cursor: pointer;
    transition:
      background var(--t-fast) var(--ease-out),
      color var(--t-fast) var(--ease-out),
      border-color var(--t-fast) var(--ease-out),
      transform var(--t-fast) var(--ease-out);
  }
  .tool-btn:hover {
    color: var(--iris);
    border-color: color-mix(in srgb, var(--iris) 50%, var(--line));
    background: color-mix(in srgb, var(--iris) 10%, transparent);
  }
  .tool-btn:active { transform: scale(0.93); }
  .tool-btn.on {
    color: var(--iris);
    border-color: color-mix(in srgb, var(--iris) 55%, var(--line));
    background: color-mix(in srgb, var(--iris) 16%, transparent);
  }
  .tool-btn :global(.chev) { transition: transform 320ms var(--ms-dock-ease); }
  .tool-btn.on :global(.chev) { transform: rotate(180deg); }

  /* Coverage chips burn in the search-validation literals: carried → #063930,
     missing → #5E1C20. The character itself is set in the picked family, so a
     missing glyph visibly shows the fallback the layout would really get. */
  .glyphs { display: flex; gap: 4px; flex: 0 0 auto; }
  .glyph {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    flex: 0 0 auto;
    border-radius: 9px;
    font-size: 14px;
    font-weight: 500;
    line-height: 1;
    color: var(--muted);
    background: var(--field);
    box-shadow: inset 0 0 0 1px var(--line);
    cursor: default;
    transition:
      background 260ms var(--ease-out),
      color 260ms var(--ease-out),
      box-shadow 260ms var(--ease-out),
      width 260ms var(--ms-dock-ease),
      height 260ms var(--ms-dock-ease),
      font-size 260ms var(--ms-dock-ease);
  }
  .glyph.yes {
    background: #063930;
    color: #F4F5F7;
    box-shadow:
      inset 0 0 0 1px rgba(255, 255, 255, 0.18),
      0 0 11px -1px color-mix(in srgb, #063930 40%, #34D399);
  }
  .glyph.no {
    background: #5E1C20;
    color: #F4F5F7;
    box-shadow:
      inset 0 0 0 1px rgba(255, 255, 255, 0.18),
      0 0 11px -1px color-mix(in srgb, #5E1C20 40%, #FB7185);
  }

  /* H1–H6 ladder. Sizes are the real scale; only the preview is scaled down
     on phones, and the label always prints the true px. */
  .ladder {
    --k: 1;
    flex: 0 1 auto;
    min-height: 0;
    max-height: min(340px, 42vh);
    margin-top: 10px;
    padding-top: 9px;
    border-top: 1px solid var(--line);
    overflow-y: auto;
    overscroll-behavior: contain;
    display: flex;
    flex-direction: column;
    gap: 9px;
    animation: ladder-in 320ms var(--ms-dock-ease);
  }
  @keyframes ladder-in {
    from { opacity: 0; transform: translateY(-6px); }
    to { opacity: 1; transform: none; }
  }
  .ladder__note {
    display: none;
    font: 400 9px/1 var(--font-mono);
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .ladder__row { display: flex; flex-direction: column; gap: 3px; }
  .ladder__meta {
    font: 500 9px/1 var(--font-mono);
    letter-spacing: 0.09em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .ladder__meta em {
    font-style: normal;
    margin-left: 7px;
    color: color-mix(in srgb, var(--iris) 72%, var(--muted));
  }
  .ladder__sample {
    display: block;
    font-size: calc(var(--px) * var(--k));
    color: var(--ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    opacity: 0.55;
    transition: opacity var(--t-slow) var(--ease-out);
  }
  .ladder__sample.ok { opacity: 1; }

  .result__warn { margin-top: 8px; font: 300 11px/1.4 var(--font-ui); color: var(--amber); flex: 0 0 auto; }
  .facts { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; flex: 0 0 auto; }
  .fact {
    padding: 5px 10px;
    border-radius: var(--r-pill);
    background: var(--field);
    border: 1px solid var(--line);
    font: 500 10px/1 var(--font-mono);
    letter-spacing: 0.04em;
    color: var(--muted);
  }
  .notes { margin: 12px 0 0; padding-left: 18px; display: flex; flex-direction: column; gap: 4px; flex: 0 0 auto; }
  .notes li { font: 300 12px/1.4 var(--font-ui); color: var(--muted); }

  .result__actions { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 15px; flex: 0 0 auto; }
  .act {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 9px 13px;
    border-radius: var(--r-pill);
    border: 1px solid var(--line);
    background: var(--glass);
    color: var(--ink);
    font: 500 11.5px/1 var(--font-ui);
    cursor: pointer;
    transition: border-color var(--t-fast) var(--ease-out), color var(--t-fast) var(--ease-out), transform var(--t-fast) var(--ease-out), filter var(--t-fast) var(--ease-out);
  }
  .act:hover { border-color: color-mix(in srgb, var(--iris) 50%, var(--line)); color: var(--iris); }
  .act:active { transform: scale(0.97); }
  .act.primary { background: var(--iris); border-color: var(--iris); color: var(--on-accent); }
  .act.primary:hover { color: var(--on-accent); filter: brightness(1.06); }

  .alts { margin-top: 15px; display: flex; flex-direction: column; gap: 8px; flex: 0 0 auto; min-height: 0; }
  .alts.all { flex: 1 1 auto; }
  .alts__label {
    font: 500 9px/1 var(--font-mono);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--muted);
    flex: 0 0 auto;
  }
  .alts__scroll { min-height: 0; }
  .alts.all .alts__scroll { flex: 1 1 auto; overflow-y: auto; overscroll-behavior: contain; padding-right: 4px; }

  /* "Показать все": nothing is hidden any more — the sample line gives up 3px
     and the family name exactly 9px, so the row stays full and the list gains
     the room instead of an empty gap. */
  .result.compact .specimen { font-size: calc(clamp(28px, 5vw, 44px) - 9px); margin-top: 8px; }
  .result.compact .specimen-line { font-size: 13px; }
  .result.compact .sample-row { margin-top: 6px; gap: 8px; }
  .result.compact .glyph { width: 25px; height: 25px; font-size: 13px; border-radius: 8px; }
  .result.compact .notes { display: none; }
  .result.compact .ladder { max-height: min(240px, 32vh); margin-top: 8px; }
  .result.compact .facts { margin-top: 8px; }
  .result.compact .result__actions { margin-top: 10px; }
  .result.compact .alts { margin-top: 12px; }
  .result__empty { display: flex; flex-direction: column; align-items: center; gap: 10px; color: var(--muted); padding: 24px 0; }
  .result__empty p { margin: 0; font: 300 13px/1.5 var(--font-ui); }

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

  @media (pointer: coarse) {
    .crit { filter: none; }
    .cat__body { transition-duration: 240ms; }
    .cat__body.open .crit {
      transition:
        opacity 260ms ease calc(var(--i, 0) * 30ms + 40ms),
        transform 420ms var(--ms-dock-ease) calc(var(--i, 0) * 30ms + 40ms);
    }
  }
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
    .sample-row { gap: 8px; }
    .specimen-line { flex: 1 1 100%; font-size: 14px; }
    .glyph { width: 26px; height: 26px; font-size: 13px; }
    .result.compact .specimen-line { font-size: 11px; }
    .result.compact .glyph { width: 24px; height: 24px; font-size: 12px; }
    .ladder { --k: 0.6; max-height: min(260px, 34vh); }
    .ladder__note { display: block; }
    .act { flex: 1 1 auto; justify-content: center; padding: 9px 11px; font-size: 11px; }
    .picker__foot { padding: 10px 12px; }
    .foot-btn { padding: 10px 14px; font-size: 11px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .cat__body, .crit { transition: none; }
    .crit { opacity: 1; filter: none; transform: none; }
    .ladder { animation: none; }
    .tool-btn :global(.chev) { transition: none; }
    .specimen, .specimen-line, .glyph { transition: opacity var(--t-slow) var(--ease-out); }
  }
</style>