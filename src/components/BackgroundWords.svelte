<script lang="ts">
  import { localeState } from "../stores/locale.svelte";

  const wordsRu = ["типографика", "дизайн", "система", "шрифт", "текст", "интерфейс", "разработка", "верстка", "модуль", "сетка", "ритм", "акцент", "стиль", "форма", "цвет", "контраст", "макет", "продукт"];
  const wordsEn = ["typography", "design", "system", "font", "text", "interface", "development", "layout", "module", "grid", "rhythm", "accent", "style", "form", "color", "contrast", "mockup", "product"];

  // Создаем массив из 55 строк
  const rows = Array.from({ length: 55 }).map((_, i) => {
    const isEven = i % 2 === 0;
    const baseWords = localeState.current === "ru" ? wordsRu : wordsEn;
    
    // Генерируем достаточно длинную строку из случайных слов
    const randomWords = Array.from({ length: 30 }).map(() => baseWords[Math.floor(Math.random() * baseWords.length)]);
    const text = randomWords.join(" • ") + " • ";
    
    return { 
      id: i, 
      text, 
      direction: isEven ? "left" : "right", 
      duration: 30 + Math.random() * 30 // Случайная скорость для каждой строки
    };
  });
</script>

<div class="bg-words">
  {#each rows as row}
    <div class="row" class:left={row.direction === "left"} class:right={row.direction === "right"} style="animation-duration: {row.duration}s">
      <span>{row.text}{row.text}</span>
    </div>
  {/each}
</div>

<style>
  .bg-words {
    position: fixed;
    inset: 0;
    z-index: -1; /* Уходит назад */
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 10px 0;
    overflow: hidden;
    pointer-events: none;
    opacity: 0.4; /* Прозрачность чтобы не мешало */
    user-select: none;
  }

  :global([data-theme="dark"]) .bg-words {
    opacity: 0.15; /* В темной теме менее заметно */
  }

  .row {
    display: flex;
    white-space: nowrap;
    font-family: "Roboto", sans-serif;
    font-weight: 200;
    font-size: 11px;
    letter-spacing: 4px;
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

  /* Двигаем ровно на 50%, так как текст дублируется дважды */
  @keyframes scroll-left {
    from { transform: translateX(0); }
    to { transform: translateX(-50%); }
  }

  @keyframes scroll-right {
    from { transform: translateX(-50%); }
    to { transform: translateX(0); }
  }
</style>