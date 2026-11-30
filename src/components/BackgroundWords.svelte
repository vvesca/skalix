<script lang="ts">
  import { localeState } from "../stores/locale.svelte";

  const wordsRu = ["типографика", "дизайн", "система", "шрифт", "текст", "интерфейс", "разработка", "верстка", "модуль", "сетка", "ритм", "акцент", "стиль", "форма", "цвет", "контраст", "макет", "продукт"];
  const wordsEn = ["typography", "design", "system", "font", "text", "interface", "development", "layout", "module", "grid", "rhythm", "accent", "style", "form", "color", "contrast", "mockup", "product"];

  // Генерируем строки
  const rows = Array.from({ length: 55 }).map((_, i) => {
    const isEven = i % 2 === 0;
    // Создаем достаточно длинный текст для бесконечной прокрутки
    const baseWords = localeState.current === "ru" ? wordsRu : wordsEn;
    const text = Array(20).fill(baseWords).flat().sort(() => Math.random() - 0.5).join(" • ");
    return { id: i, text, direction: isEven ? "left" : "right", duration: 40 + Math.random() * 40 };
  });
</script>

<div class="bg-words">
  {#each rows as row}
    <div class="row" class:left={row.direction === "left"} class:right={row.direction === "right"} style="animation-duration: {row.duration}s">
      <span>{row.text}</span>
      <span>{row.text}</span>
    </div>
  {/each}
</div>

<style>
  .bg-words {
    position: fixed;
    inset: 0;
    z-index: -2;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 10px 0;
    overflow: hidden;
    pointer-events: none;
    opacity: 0.15; /* Легкая прозрачность, чтобы не мешало читать */
    user-select: none;
  }

  :global([data-theme="dark"]) .bg-words {
    opacity: 0.08; /* В темной теме еще прозрачнее */
  }

  .row {
    display: flex;
    white-space: nowrap;
    font-family: "Roboto", sans-serif;
    font-weight: 200;
    font-size: 10px; /* Мелкий шрифт */
    letter-spacing: 2px;
    text-transform: uppercase;
    color: var(--ink);
    will-change: transform;
  }

  .row span {
    padding-right: 20px; /* Отступ между повторениями */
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