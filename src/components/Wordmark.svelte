<script lang="ts">
  import { toLanding } from "../stores/app.svelte";
</script>

<button class="wordmark" aria-label="Skalix — back to search" onclick={toLanding}>
  Skalix
</button>

<style>
  .wordmark {
    background: transparent;
    border: none;
    font-family: "Unbounded", "Manrope", sans-serif;
    font-weight: 700;
    font-size: 24px;
    letter-spacing: 0.02em;
    color: var(--ink);
    cursor: pointer;
    padding: 4px 8px;
    transition: color 160ms ease, transform 160ms ease;
  }
  .wordmark:hover { 
    color: var(--iris); 
    transform: scale(1.02);
  }
  .wordmark:focus-visible {
    outline: 2px solid var(--azure);
    outline-offset: 4px;
    border-radius: 8px;
  }
  @media (max-width: 767px) {
    .wordmark { font-size: 20px; }
  }
</style>