import { t, localeState } from "$stores/locale.svelte";

export { t, localeState };

export function tn(key: string): string {
  return t(key);
}