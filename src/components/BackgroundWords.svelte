<script lang="ts">
  import { localeState } from "../stores/locale.svelte";

  const wordsRu = ["типографика", "дизайн", "система", "шрифт", "текст", "интерфейс", "разработка", "верстка", "модуль", "сетка", "ритм", "акцент", "стиль", "форма", "цвет", "контраст", "макет", "продукт"];
  const wordsEn = ["typography", "design", "system", "font", "text", "interface", "development", "layout", "module", "grid", "rhythm", "accent", "style", "form", "color", "contrast", "mockup", "product"];

  // $derived гарантирует, что при смене языка анимация перерисуется
  const rows = $derived.by(() => {
    const baseWords = localeState.current === "ru" ? wordsRu : wordsEn;
    
    return Array.from({ length: 55 }).map((_, i) => {
      const isEven = i % 2 === 0;
      // Делаем строку ОЧЕНЬ длинной, чтобы при прокрутке не было пустых мест
      const randomWords = Array.from({ length: 40 }).map(() => baseWords[Math.floor(Math.random() * baseWords.length)]);
      const text = randomWords.join(" • ") + " • ";
      
      return { 
        id: i, 
        text, 
        direction: isEven ? "left" : "right", 
        duration: 40 + Math.random() * 30 // Разная скорость для красоты
      };
    });
  });
</script>

<div class="bg-words">
  {#each rows as row}
    <div class="row" class:left={row.direction === "left"} class:right={row.direction === "right"} style="animation-duration: {row.duration}s">
      <!-- Дублируем текст дважды для бесшовной прокрутки -->
      <span>{row.text}{row.text}</span>
    </div>
  {/each}
</div>

<style>
  .bg-words {
    position: fixed;
    inset: 0;
    z-index: -1; /* Слой позади всего */
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 20px 0;
    overflow: hidden;
    pointer-events: none;
    user-select: none;
  }

  /* В светлой теме делаем слова чуть заметнее (но не мешая читать) */
  :global([data-theme="light"]) .bg-words {
    opacity: 0.15; 
  }
  /* В темной теме делаем их ярче */
  :global([data-theme="dark"]) .bg-words {
    opacity: 0.25; 
  }

  .row {
    display: flex;
    white-space: nowrap;
    font-family: "Roboto", sans-serif;
    font-weight: 200;
    font-size: 12px;
    letter-spacing: 5px;
    text-transform: uppercase;
    color: var(--ink);
    will-change: transform;
  }

  .left {
    animation: scroll-left linear infinite;
  }

  .right {
    animation: scroll-right linear infinite;
  }

  @keyframes scroll-left {
    from { transform: translateX(0); }
    to { transform: translateX(-50%); }
  }

  @keyframes scroll-right {
    from { transform: translateX(-50%); }
    to { transform: translateX(0); }
  }
</style>