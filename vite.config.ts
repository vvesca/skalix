import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [svelte()],
  base: '/skalix/', // Важно: имя твоего репозитория на GitHub
  resolve: {
    alias: {
      $core: fileURLToPath(new URL('./core', import.meta.url)),
      $lib: fileURLToPath(new URL('./src/lib', import.meta.url)),
      $stores: fileURLToPath(new URL('./src/stores', import.meta.url)),
      $components: fileURLToPath(new URL('./src/components', import.meta.url))
    }
  },
  server: { port: 5173 },
  build: {
    target: "es2022",
    sourcemap: false,
    assetsInlineLimit: 4096
  }
});