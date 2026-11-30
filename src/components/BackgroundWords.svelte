<script lang="ts">
  import { localeState } from "../stores/locale.svelte";

  const wordsRu = ["типографика", "дизайн", "система", "шрифт", "текст", "интерфейс", "разработка", "верстка", "модуль", "сетка", "ритм", "акцент", "стиль", "форма", "цвет", "контраст", "макет", "продукт"];
  const wordsEn = ["typography", "design", "system", "font", "text", "interface", "development", "layout", "module", "grid", "rhythm", "accent", "style", "form", "color", "contrast", "mockup", "product"];

  const rows = $derived.by(() => {
    const baseWords = localeState.current === "ru" ? wordsRu : wordsEn;
    
    return Array.from({ length: 55 }).map((_, i) => {
      const isEven = i % 2 === 0;
      // Генерируем длинную строку
      const randomWords = Array.from({ length: 60 }).map(() => baseWords[Math.floor(Math.random() * baseWords.length)]);
      const text = randomWords.join(" • ") + " • ";
      
      return { 
        id: i, 
        text, 
        direction: isEven ? "left" : "right", 
        duration: 40 + Math.random() * 40 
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
    z-index: 0; /* Слой 0: над html фоном, но под контентом */
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 15px 0;
    overflow: hidden;
    pointer-events: none;
    user-select: none;
  }

  /* Делаем текст заметнее */
  :global([data-theme="light"]) .bg-words { opacity: 0.35; }
  :global([data-theme="dark"]) .bg-words { opacity: 0.15; }

  .row {
    display: flex;
    white-space: nowrap;
    font-family: "Roboto", sans-serif;
    font-weight: 200;
    font-size: 14px;
    letter-spacing: 8px;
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