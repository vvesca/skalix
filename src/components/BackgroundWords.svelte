<script lang="ts">
  import { localeState } from "../stores/locale.svelte";

  const wordsRu = ["типографика", "дизайн", "система", "шрифт", "текст", "интерфейс", "разработка", "верстка", "модуль", "сетка", "ритм", "акцент", "стиль", "форма", "цвет", "контраст", "макет", "продукт"];
  const wordsEn = ["typography", "design", "system", "font", "text", "interface", "development", "layout", "module", "grid", "rhythm", "accent", "style", "form", "color", "contrast", "mockup", "product"];

  let rows = $state<any[]>([]);

  // Реагируем на смену языка
  $effect(() => {
    const baseWords = localeState.current === "ru" ? wordsRu : wordsEn;
    
    rows = Array.from({ length: 55 }).map((_, i) => {
      const isEven = i % 2 === 0;
      // Делаем очень длинную строку для плавности
      const randomWords = Array.from({ length: 30 }).map(() => baseWords[Math.floor(Math.random() * baseWords.length)]);
      const text = randomWords.join(" • ") + " • ";
      
      return { 
        id: i, 
        text, 
        direction: isEven ? "left" : "right", 
        duration: 60 + Math.random() * 40 // Медленная скорость для комфорта
      };
    });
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
    z-index: 0; /* Фон над html, но под контентом */
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 10px 0;
    overflow: hidden;
    pointer-events: none;
    user-select: none;
  }

  :global([data-theme="light"]) .bg-words { opacity: 0.35; }
  :global([data-theme="dark"]) .bg-words { opacity: 0.15; }

  .row {
    display: flex;
    width: max-content; /* ГЛАВНЫЙ ФИКС: ширина по размеру текста */
    white-space: nowrap;
    font-family: "Roboto", sans-serif;
    font-weight: 200;
    font-size: 12px; /* 12px * 55 строк = 660px, влезает на любой экран */
    line-height: 1;
    letter-spacing: 6px;
    text-transform: uppercase;
    color: var(--ink);
    will-change: transform;
  }

  .left { animation: scroll-left linear infinite; }
  .right { animation: scroll-right linear infinite; }

  @keyframes scroll-left {
    from { transform: translateX(0); }
    to { transform: translateX(-50%); }
  }

  @keyframes scroll-right {
    from { transform: translateX(-50%); }
    to { transform: translateX(0); }
  }
</style>