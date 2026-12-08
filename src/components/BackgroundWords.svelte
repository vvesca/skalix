<script lang="ts">
  import { localeState } from "$stores/locale.svelte";
  import { mulberry32, hashSeed } from "$core/refresh";

  /* The running field is a working vocabulary of the craft: type anatomy,
     the ladder, the grid, colour, interface states and the design process. */
  const WORDS_RU = [
    "типографика", "шрифт", "гарнитура", "начертание", "кегль", "интерлиньяж",
    "трекинг", "кернинг", "лидинг", "выключка", "перенос", "буквица", "лигатура",
    "глиф", "графема", "диакритика", "кириллица", "латиница", "пунктуация",
    "капитель", "прописные", "строчные", "курсив", "наклон", "полужирный",
    "жирный", "тонкий", "сверхтонкий", "вариативный", "веб-шрифт", "фолбэк",
    "стек", "линейка", "базовая", "строка", "высота", "прописных", "строчных",
    "выносной", "апрош", "трекинг лист", "образец", "пара", "акцидентный",
    "текстовый", "гротеск", "антиква", "брусковый", "рукописный", "моноширинный",
    "дисплейный", "заголовок", "подзаголовок", "текст", "лид", "врезка",
    "подпись", "сноска", "колонтитул", "колонцифра", "разворот", "полоса",
    "сетка", "колонка", "отступ", "поля", "выступ", "красная", "межколонник",
    "ритм", "шкала", "размерная", "иерархия", "контраст", "акцент", "пропорция",
    "баланс", "композиция", "модуль", "направляющая", "привязка", "выравнивание",
    "отбивка", "интервал", "плотность", "пространство", "фокус", "чтение",
    "сканируемость", "читаемость", "разборчивость", "доступность", "контрастность",
    "цвет", "оттенок", "насыщенность", "светлота", "палитра", "система",
    "семантика", "градиент", "текстура", "паттерн", "фон", "подложка", "оверлей",
    "маска", "прозрачность", "размытие", "тень", "свечение", "обводка", "заливка",
    "иллюстрация", "коллаж", "фотография", "перспектива", "изометрия", "схема",
    "инфографика", "диаграмма", "таблица", "карточка", "плитка", "список",
    "меню", "навигация", "крошки", "вкладка", "аккордеон", "модальное", "попап",
    "тултип", "уведомление", "баннер", "кнопка", "поле", "ввод", "чекбокс",
    "радиокнопка", "выпадающий", "форма", "валидация", "состояние", "ховер",
    "фокусировка", "нажатие", "загрузка", "скелетон", "успех", "адаптивность",
    "брейкпоинт", "мобильная", "десктоп", "планшет", "резиновая", "фиксированная",
    "контейнер", "гаттер", "внутренние", "внешние", "компонент", "дизайн система",
    "токены", "библиотека", "макет", "прототип", "вайрфрейм", "мокап",
    "спецификация", "хендофф", "аннотация", "путь", "сценарий", "персона",
    "исследование", "интервью", "юзабилити тест", "гипотеза", "метрика",
    "аналитика", "брендинг", "айдентика"
  ];

  const WORDS_EN = [
    "typography", "typeface", "font", "style", "size", "leading", "tracking",
    "kerning", "alignment", "hyphenation", "drop cap", "ligature", "glyph",
    "grapheme", "diacritic", "cyrillic", "latin", "punctuation", "small caps",
    "uppercase", "lowercase", "italic", "oblique", "semibold", "bold", "thin",
    "hairline", "variable", "web font", "fallback", "stack", "baseline",
    "line", "cap height", "x-height", "ascender", "descender", "aperture",
    "specimen", "pairing", "display", "text", "grotesque", "serif", "slab",
    "script", "monospace", "headline", "subheading", "body", "lede", "pull quote",
    "caption", "footnote", "running head", "folio", "spread", "page", "grid",
    "column", "indent", "margin", "gutter", "hang", "rhythm", "scale", "modular",
    "hierarchy", "contrast", "accent", "proportion", "balance", "composition",
    "module", "guide", "snap", "align", "spacing", "interval", "density",
    "whitespace", "focus", "reading", "scannability", "legibility", "readability",
    "accessibility", "hue", "saturation", "lightness", "palette", "system",
    "semantics", "gradient", "texture", "pattern", "background", "underlay",
    "overlay", "mask", "opacity", "blur", "shadow", "glow", "stroke", "fill",
    "illustration", "collage", "photography", "perspective", "isometry", "diagram",
    "infographic", "chart", "table", "card", "tile", "list", "menu", "navigation",
    "breadcrumbs", "tab", "accordion", "modal", "popover", "tooltip", "toast",
    "banner", "button", "field", "input", "checkbox", "radio", "select", "form",
    "validation", "state", "hover", "focus", "pressed", "loading", "skeleton",
    "success", "responsive", "breakpoint", "mobile", "desktop", "tablet", "fluid",
    "fixed", "container", "padding", "component", "design system", "tokens",
    "library", "layout", "prototype", "wireframe", "mockup", "spec", "handoff",
    "annotation", "journey", "scenario", "persona", "research", "interview",
    "usability test", "hypothesis", "metric", "analytics", "branding", "identity"
  ];

  const ROWS = 65;
  /* Longer terms than before: fewer per row keeps each composited track the
     same physical width, so the drift costs the same GPU memory. */
  const WORDS_PER_ROW = 22;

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
    /* Exactly 65 equal rows + 7px breathing room between them. */
    grid-template-rows: repeat(65, 1fr);
    row-gap: 7px;
    align-items: center;
    overflow: hidden;
    pointer-events: none;
    user-select: none;
    opacity: var(--words-alpha);
    /* No top/bottom fade — the field runs edge to edge. */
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