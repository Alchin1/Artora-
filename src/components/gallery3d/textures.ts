import * as THREE from "three";

/** Reads a next/font CSS variable so canvas text matches the site typography. */
function fontFamily(variable: string, fallback: string) {
  if (typeof document === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  return value ? `${value}, ${fallback}` : fallback;
}

function canvas(width: number, height: number) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("2D canvas is not available");
  return { c, ctx };
}

function toTexture(c: HTMLCanvasElement, srgb = true) {
  const tex = new THREE.CanvasTexture(c);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Wraps text onto lines no wider than maxWidth; returns the lines. */
function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines) break;
    } else line = test;
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines && words.join(" ") !== lines.join(" ")) {
    lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, "…");
  }
  return lines;
}

/** Light oak floorboards. */
export function floorTexture() {
  const { c, ctx } = canvas(1024, 1024);
  ctx.fillStyle = "#c9b79c";
  ctx.fillRect(0, 0, 1024, 1024);
  const boards = 8;
  const bw = 1024 / boards;
  for (let i = 0; i < boards; i++) {
    for (let seg = 0; seg < 3; seg++) {
      const y0 = ((i * 397) % 1024) + seg * 420;
      const tone = 185 + ((i * 37 + seg * 53) % 28);
      ctx.fillStyle = `rgb(${tone}, ${tone - 16}, ${tone - 40})`;
      ctx.fillRect(i * bw + 1, y0 % 1024, bw - 2, 420);
      ctx.fillRect(i * bw + 1, (y0 % 1024) - 1024, bw - 2, 420);
    }
    // Grain
    ctx.strokeStyle = "rgba(90, 64, 40, 0.07)";
    for (let g = 0; g < 14; g++) {
      ctx.beginPath();
      const x = i * bw + 6 + g * (bw / 14);
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + 4, 300, x - 4, 700, x + 2, 1024);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(60, 42, 28, 0.35)";
    ctx.fillRect(i * bw, 0, 1.5, 1024);
  }
  const tex = toTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Soft radial light pool, used as an additive wash behind each picture. */
export function glowTexture() {
  const { c, ctx } = canvas(256, 256);
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(255, 244, 225, 0.9)");
  g.addColorStop(0.45, "rgba(255, 240, 215, 0.35)");
  g.addColorStop(1, "rgba(255, 240, 215, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return toTexture(c);
}

/** The small museum label beside each work. */
export function labelTexture(lines: { title: string; artist: string; date: string; medium: string }) {
  const W = 560;
  const H = 320;
  const { c, ctx } = canvas(W, H);
  ctx.fillStyle = "#fbf9f5";
  ctx.fillRect(0, 0, W, H);
  const serif = fontFamily("--font-cormorant", "Georgia, serif");
  const sans = fontFamily("--font-inter", "system-ui, sans-serif");
  ctx.fillStyle = "#1c1a17";
  ctx.font = `500 28px ${sans}`;
  ctx.fillText(lines.artist, 32, 54);
  ctx.font = `italic 400 38px ${serif}`;
  const titleLines = wrap(ctx, lines.title, W - 64, 3);
  titleLines.forEach((l, i) => ctx.fillText(l, 32, 108 + i * 42));
  ctx.fillStyle = "#4a4640";
  ctx.font = `400 22px ${sans}`;
  const y = 108 + titleLines.length * 42 + 12;
  ctx.fillText(lines.date, 32, y);
  ctx.fillStyle = "#8c8476";
  wrap(ctx, lines.medium, W - 64, 2).forEach((l, i) => ctx.fillText(l, 32, y + 32 + i * 28));
  return toTexture(c);
}

/** Large wall text naming a room. */
export function wallTextTexture(eyebrow: string, title: string, body: string, color = "#1c1a17") {
  const W = 1400;
  const H = 700;
  const { c, ctx } = canvas(W, H);
  ctx.clearRect(0, 0, W, H);
  const serif = fontFamily("--font-cormorant", "Georgia, serif");
  const sans = fontFamily("--font-inter", "system-ui, sans-serif");
  ctx.fillStyle = "#8c8476";
  ctx.font = `500 34px ${sans}`;
  ctx.fillText(eyebrow.toUpperCase().split("").join(String.fromCharCode(8202)), 8, 60);
  ctx.fillStyle = color;
  ctx.font = `400 150px ${serif}`;
  ctx.fillText(title, 0, 220);
  ctx.fillStyle = "#4a4640";
  ctx.font = `400 38px ${sans}`;
  wrap(ctx, body, W - 40, 6).forEach((l, i) => ctx.fillText(l, 8, 320 + i * 56));
  return toTexture(c);
}
