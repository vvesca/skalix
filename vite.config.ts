import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";

export default defineConfig({
  plugins: [svelte()],
  server: { port: 5173 },
  build: {
    target: "es2022",
    sourcemap: false,
    assetsInlineLimit: 4096
  },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts"]
  }
});