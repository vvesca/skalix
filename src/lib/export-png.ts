import type { Match } from "$core/types";
import { buildHierarchy } from "$core/hierarchy";
import { ensureFontsForPlan } from "./fallback-guard";
import { getFont } from "../stores/app.svelte";

export interface PngOptions {
  match: Match;
  texts: Record<string, string>;
  h1Size: number;
  bodySize: number;
  fg: string;
  bg: string;
  ratio: "desktop" | "mobile";
  bridge: { font: string; weight: number; stack: string };
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width > maxWidth && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = next;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

export async function exportSystemPng(opts: PngOptions): Promise<"copied" | "downloaded"> {
  const { match, texts, fg, bg } = opts;
  const plan = match.tier_plan;

  const accent = getFont(plan.display.slug);
  const body = getFont(plan.body.slug);
  if (accent && body) await ensureFontsForPlan(accent, body, plan);
  await document.fonts.ready;

  const steps = buildHierarchy(
    opts.h1Size,
    opts.bodySize,
    { display: plan.display.weight, bridge: opts.bridge.weight, subhead: plan.subhead.weight, body: 400 },
    opts.ratio
  );

  const W = 1600;
  const pad = 96;
  const maxW = W - pad * 2;
  const scale = 2;

  const measure = document.createElement("canvas").getContext("2d")!;
  const stackOf = (level: string) =>
    level === "h1" || level === "h2" ? match.css.display
    : level === "h3" ? opts.bridge.stack
    : level === "body" ? match.css.body
    : match.css.subhead;
  const fontOf = (level: string) =>
    level === "h1" || level === "h2" ? plan.display.font
    : level === "h3" ? opts.bridge.font
    : level === "body" ? plan.body.font
    : plan.subhead.font;

  let y = 210;
  const rows = steps.map((s) => {
    const size = Math.round(s.size * 10) / 10;
    measure.font = `${s.weight} ${size}px ${stackOf(s.level)}`;
    const lines = wrap(measure, texts[s.level] ?? "", maxW);
    const h = 22 + lines.length * size * s.lineHeight + 30;
    const row = { s, size, lines, y };
    y += h;
    return row;
  });
  const H = Math.ceil(y + 70);

  const canvas = document.createElement("canvas");
  canvas.width = W * scale;
  canvas.height = H * scale;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = fg;
  ctx.font = `700 26px "Unbounded", sans-serif`;
  ctx.fillText("Skalix", pad, 78);

  ctx.globalAlpha = 0.6;
  ctx.font = `500 15px "JetBrains Mono", monospace`;
  ctx.textAlign = "right";
  ctx.fillText(`${match.score} / 100 · ${match.tier}`, W - pad, 76);
  ctx.textAlign = "left";
  ctx.globalAlpha = 1;

  ctx.font = `600 30px "Manrope", sans-serif`;
  ctx.fillText(`${plan.display.font} × ${plan.body.font}`, pad, 140);

  for (const row of rows) {
    const { s, size, lines } = row;
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = fg;
    ctx.font = `500 12px "JetBrains Mono", monospace`;
    ctx.fillText(`${s.level.toUpperCase()} · ${fontOf(s.level)} · ${s.weight} · ${size}px`, pad, row.y);
    ctx.globalAlpha = 1;
    ctx.font = `${s.weight} ${size}px ${stackOf(s.level)}`;
    let ty = row.y + 18 + size;
    for (const line of lines) {
      ctx.fillText(line, pad, ty);
      ty += size * s.lineHeight;
    }
  }

  ctx.globalAlpha = 0.55;
  ctx.font = `400 13px "JetBrains Mono", monospace`;
  ctx.fillText(match.css.import, pad, H - 44);
  ctx.globalAlpha = 1;

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png")
  );

  const filename = `skalix-${plan.display.slug}-${plan.body.slug}.png`;
  try {
    if (navigator.clipboard && typeof ClipboardItem !== "undefined") {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      return "copied";
    }
  } catch { /* fall back to download */ }

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return "downloaded";
}