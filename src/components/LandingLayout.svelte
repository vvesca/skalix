<script lang="ts">
  import SearchBox from "./SearchBox.svelte";
  import SearchBestButton from "./SearchBestButton.svelte";
</script>

<section class="landing">
  <div class="landing__center">
    <h1 class="landing__heading">Pick a type system</h1>
    <p class="landing__hint">Type a font name — we'll pick the rest of the tiers.</p>
    <SearchBox />
    <SearchBestButton />
  </div>
</section>

<style>
  .landing {
    min-height: 100vh;
    padding-top: 120px;
    display: flex;
    align-items: flex-start;
    justify-content: center;
  }
  .landing__center {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 24px;
    text-align: center;
  }
  .landing__heading {
    font-family: "Unbounded", "Manrope", sans-serif;
    font-size: 32px;
    font-weight: 700;
    color: var(--ink);
    margin: 0;
  }
  .landing__hint {
    font-size: 16px;
    color: var(--muted);
    margin: 0;
    margin-bottom: 8px;
  }
</style>