<script lang="ts">
  import { localeState } from "$stores/locale.svelte";
  import { mulberry32, hashSeed } from "$core/refresh";

  const WORDS_RU = [
    "типографика", "дизайн", "система", "шрифт", "текст", "интерфейс",
    "разработка", "вёрстка", "модуль", "сетка", "ритм", "акцент",
    "стиль", "форма", "цвет", "контраст", "макет", "продукт"
  ];
  const WORDS_EN = [
    "typography", "design", "system", "font", "text", "interface",
    "development", "layout", "module", "grid", "rhythm", "accent",
    "style", "form", "color", "contrast", "mockup", "product"
  ];

  const ROWS = 55;
  const WORDS_PER_ROW = 26;

  interface Row {
    id: number;
    text: string;
    dir: "left" | "right";
    dur: number;
    delay: number;
  }

  // Deterministic per locale: stable across re-renders, no $effect loops.
  const rows = $derived.by<Row[]>(() => {
    const locale = localeState.current;
    const words = locale === "ru" ? WORDS_RU : WORDS_EN;
    const rnd = mulberry32(hashSeed(`skalix-bg-${locale}`));
    return Array.from({ length: ROWS }, (_, i) => {
      const parts = Array.from({ length: WORDS_PER_ROW }, () => words[Math.floor(rnd() * words.length)]);
      const text = parts.join(" · ") + " · ";
      return {
        id: i,
        text,
        // Row 1 → right, row 2 → left, row 3 → right …
        dir: i % 2 === 0 ? "right" : "left",
        // Slower drift = calmer, more expensive feel.
        dur: 90 + rnd() * 60,
        delay: -rnd() * 150
      };
    });
  });
</script>

<div class="bg-words" aria-hidden="true">
  {#each rows as row (row.id)}
    <div class="row">
      <div
        class="track"
        class:right={row.dir === "right"}
        style="--dur: {row.dur}s; --delay: {row.delay}s"
      >
        <span>{row.text}</span><span>{row.text}</span>
      </div>
    </div>
  {/each}
</div>

<style>
  .bg-words {
    position: fixed;
    inset: 0;
    z-index: 0;
    display: grid;
    /* Exactly 55 equal rows on any viewport — no shrink, no overlap. */
    grid-template-rows: repeat(55, 1fr);
    align-items: center;
    overflow: hidden;
    pointer-events: none;
    user-select: none;
    opacity: var(--words-alpha);
    mask-image: linear-gradient(180deg, transparent 0, #000 7%, #000 93%, transparent 100%);
    -webkit-mask-image: linear-gradient(180deg, transparent 0, #000 7%, #000 93%, transparent 100%);
  }
  .row { min-height: 0; }
  .track {
    display: flex;
    width: max-content;
    will-change: transform;
    animation: bg-scroll var(--dur) linear infinite;
    animation-delay: var(--delay);
  }
  .track.right { animation-direction: reverse; }
  .track span {
    flex: none;
    white-space: nowrap;
    font-family: var(--font-bg);
    /* Roboto Light 300 */
    font-weight: 300;
    font-size: clamp(6px, 1.45vh, 13px);
    line-height: 1;
    letter-spacing: 0.32em;
    text-transform: uppercase;
    color: var(--ink);
  }
  /* Two identical spans: -50% shift is exactly one copy → seamless loop. */
  @keyframes bg-scroll {
    from { transform: translateX(0); }
    to { transform: translateX(-50%); }
  }
  @media (prefers-reduced-motion: reduce) {
    .track { animation: none; }
  }
</style>