<script lang="ts">
  import { appState } from "$stores/app.svelte";
</script>

<button class="icon-btn" aria-label="Random stack" onclick={() => randomize()}>
  🎲
</button>

<script lang="ts" context="module">
  export function randomize() {
    // stub
  }
</script>