export interface Pool<T> {
  items: T[];
  seed: number;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function page<T>(items: T[], offset: number, size: number): T[] {
  const total = items.length;
  if (total === 0) return [];
  const start = ((offset % total) + total) % total;
  const out: T[] = [];
  for (let i = 0; i < size; i++) out.push(items[(start + i) % total]);
  return out;
}

export function avoidLast<T extends { slug?: string }>(pool: T[], recent: T[], count: number): T[] {
  const blocked = new Set(recent.slice(-count).map((r) => r.slug));
  return pool.filter((p) => !blocked.has(p.slug));
}