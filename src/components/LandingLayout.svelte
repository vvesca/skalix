<script lang="ts">
  import SearchBox from "./SearchBox.svelte";
  import SearchBestButton from "./SearchBestButton.svelte";
</script>

<section class="landing">
  <div class="landing__center">
    <h1 class="landing__heading">Skalix</h1>
    <p class="landing__hint">Type a font name — we'll pick the rest of the tiers.</p>
    <SearchBox />
    <SearchBestButton />
  </div>
</section>

<style>
  .landing {
    min-height: 100vh;
    padding-top: 96px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .landing__center {
    width: 100%;
    max-width: 720px;
    padding: 0 16px;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 16px;
    text-align: center;
  }
  .landing__heading {
    font-family: "Unbounded", "Manrope", sans-serif;
    font-size: 40px;
    font-weight: 700;
    color: var(--ink);
    margin: 0;
  }
  .landing__hint {
    font-size: 15px;
    color: var(--muted);
    margin: 0;
  }
</style>