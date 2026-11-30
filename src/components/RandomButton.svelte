<script lang="ts">
  // Заглушка для случайного стека
  function randomize() {
    console.log("Randomize clicked");
  }
</script>

<button class="icon-btn" aria-label="Random stack" onclick={randomize}>
  🎲
</button>

<style>
  .icon-btn {
    min-width: 44px;
    min-height: 44px;
    border-radius: 12px;
    background: transparent;
    border: 1px solid transparent;
    font-size: 18px;
    cursor: pointer;
    transition: background 160ms ease;
  }
  .icon-btn:hover { background: rgba(110, 86, 207, 0.08); }
</style>