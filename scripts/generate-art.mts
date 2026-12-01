/**
 * Generates the demo artwork and portrait images for Artora as SVG files.
 *
 *   npm run generate:art
 *
 * Every image is deterministic: it is derived from the `art` recipe
 * (style, palette, seed) on each artwork in src/lib/data/artworks.ts,
 * so the output is reproducible and free of licensing concerns.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { artworks } from "../src/lib/data/artworks.ts";
import { artists } from "../src/lib/data/artists.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const LONG = 1200;

type Rng = () => number;

function mulberry32(seed: number): Rng {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n: number) => Math.round(n * 10) / 10;
const range = (r: Rng, a: number, b: number) => a + r() * (b - a);
const pick = <T,>(r: Rng, arr: T[]) => arr[Math.floor(r() * arr.length)];

/** Shared filters: canvas grain and a soft, slightly ragged paint edge. */
function defs(w: number, h: number, extra = "") {
  return `<defs>
  <filter id="grain" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" result="n"/>
    <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.55 0"/>
  </filter>
  <filter id="paint" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="3" seed="3" result="t"/>
    <feDisplacementMap in="SourceGraphic" in2="t" scale="${f(Math.min(w, h) * 0.035)}" xChannelSelector="R" yChannelSelector="G" result="d"/>
    <feGaussianBlur in="d" stdDeviation="${f(Math.min(w, h) * 0.006)}"/>
  </filter>
  <filter id="soft" filterUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><feGaussianBlur stdDeviation="${f(Math.min(w, h) * 0.03)}"/></filter>
  <filter id="blur2"><feGaussianBlur stdDeviation="2"/></filter>
  ${extra}
</defs>`;
}

const grain = (w: number, h: number, o = 0.09) =>
  `<rect width="${w}" height="${h}" filter="url(#grain)" opacity="${o}"/>`;

const svg = (w: number, h: number, body: string, extraDefs = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice">${defs(w, h, extraDefs)}${body}</svg>\n`;

// ── Styles ───────────────────────────────────────────────────────

function field(r: Rng, p: string[], w: number, h: number) {
  const mx = w * range(r, 0.08, 0.11);
  const split = range(r, 0.5, 0.62);
  const blocks = [
    { y: h * 0.07, h: h * (split - 0.1), c: p[1] },
    { y: h * (split + 0.02), h: h * (0.9 - split), c: p[2] },
  ];
  let body = `<rect width="${w}" height="${h}" fill="${p[0]}"/>`;
  body += `<g filter="url(#paint)">`;
  for (const b of blocks) {
    body += `<rect x="${f(mx)}" y="${f(b.y)}" width="${f(w - mx * 2)}" height="${f(b.h)}" fill="${b.c}" opacity="0.94"/>`;
  }
  body += `</g><g filter="url(#soft)" opacity="0.35">`;
  for (const b of blocks) {
    body += `<rect x="${f(mx * 2)}" y="${f(b.y + b.h * 0.2)}" width="${f(w - mx * 4)}" height="${f(b.h * 0.5)}" fill="${p[3]}"/>`;
  }
  body += `</g>`;
  return body + grain(w, h, 0.12);
}

function horizon(r: Rng, p: string[], w: number, h: number) {
  const sunX = w * range(r, 0.25, 0.75);
  const sunY = h * range(r, 0.3, 0.42);
  const sunR = Math.min(w, h) * range(r, 0.07, 0.11);
  let body = `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p[0]}"/><stop offset="1" stop-color="${p[4] ?? p[1]}"/></linearGradient>`;
  body += `<rect width="${w}" height="${h}" fill="url(#sky)"/>`;
  body += `<circle cx="${f(sunX)}" cy="${f(sunY)}" r="${f(sunR * 1.8)}" fill="${p[1]}" opacity="0.25" filter="url(#soft)"/>`;
  body += `<circle cx="${f(sunX)}" cy="${f(sunY)}" r="${f(sunR)}" fill="${p[1]}" opacity="0.95"/>`;
  const bands = 5;
  for (let i = 0; i < bands; i++) {
    const base = h * (0.5 + i * 0.1);
    const amp = h * range(r, 0.008, 0.03) * (1 + i * 0.3);
    const fr1 = range(r, 1, 3), fr2 = range(r, 3, 7), ph = r() * 6;
    let d = `M0 ${h}`;
    for (let x = 0; x <= w; x += w / 60) {
      const t = x / w;
      const y = base + Math.sin(t * Math.PI * fr1 + ph) * amp + Math.sin(t * Math.PI * fr2 + ph * 2) * amp * 0.35;
      d += ` L${f(x)} ${f(y)}`;
    }
    d += ` L${w} ${h} Z`;
    const color = p[Math.min(1 + i, p.length - 1)];
    body += `<path d="${d}" fill="${i === 0 ? p[3] ?? color : color}" opacity="${0.88 + i * 0.03}" filter="url(#blur2)"/>`;
  }
  return body + grain(w, h, 0.11);
}

function geometric(r: Rng, p: string[], w: number, h: number) {
  const cols = 3;
  const m = Math.min(w, h) * 0.08;
  const cell = (w - m * 2) / cols;
  const rows = Math.max(3, Math.round((h - m * 2) / cell));
  const cellH = (h - m * 2) / rows;
  const colors = p.slice(1);
  let body = `<rect width="${w}" height="${h}" fill="${p[0]}"/><g filter="url(#blur2)">`;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = m + col * cell, y = m + row * cellH;
      const kind = pick(r, ["quarter", "half", "circle", "square", "empty", "quarter", "half"]);
      const c = pick(r, colors);
      const rot = Math.floor(r() * 4) * 90;
      const cx = x + cell / 2, cy = y + cellH / 2;
      const s = Math.min(cell, cellH);
      if (kind === "square") {
        body += `<rect x="${f(x)}" y="${f(y)}" width="${f(cell)}" height="${f(cellH)}" fill="${c}"/>`;
      } else if (kind === "circle") {
        if (r() > 0.5) body += `<rect x="${f(x)}" y="${f(y)}" width="${f(cell)}" height="${f(cellH)}" fill="${pick(r, colors)}"/>`;
        body += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(s * 0.42)}" fill="${c}"/>`;
      } else if (kind === "quarter") {
        body += `<g transform="rotate(${rot} ${f(cx)} ${f(cy)})"><path d="M${f(cx - s / 2)} ${f(cy + s / 2)} L${f(cx - s / 2)} ${f(cy - s / 2)} A${f(s)} ${f(s)} 0 0 1 ${f(cx + s / 2)} ${f(cy + s / 2)} Z" fill="${c}"/></g>`;
      } else if (kind === "half") {
        body += `<g transform="rotate(${rot} ${f(cx)} ${f(cy)})"><path d="M${f(cx - s / 2)} ${f(cy + s / 2)} A${f(s / 2)} ${f(s / 2)} 0 0 1 ${f(cx + s / 2)} ${f(cy + s / 2)} Z" fill="${c}"/></g>`;
      }
    }
  }
  body += `</g>`;
  return body + grain(w, h, 0.1);
}

function orbit(r: Rng, p: string[], w: number, h: number) {
  let body = `<rect width="${w}" height="${h}" fill="${p[0]}"/>`;
  const cx = w * range(r, 0.42, 0.58), cy = h * range(r, 0.42, 0.56);
  const R = Math.min(w, h) * 0.34;
  if (p.length === 3) {
    // Ensō: an open brush circle built from many bristle arcs.
    const start = range(r, -0.6, 0.2) * Math.PI;
    const sweep = Math.PI * range(r, 1.75, 1.88);
    for (let k = 0; k < 46; k++) {
      const off = (k / 46 - 0.5) * R * 0.2;
      const end = sweep * range(r, 0.82, 1);
      let d = "";
      for (let s = 0; s <= 80; s++) {
        const a = start + (end * s) / 80;
        const rr = R + off * (1 - (s / 80) * 0.5) + Math.sin(a * 3) * R * 0.015;
        d += `${s ? "L" : "M"}${f(cx + Math.cos(a) * rr)} ${f(cy + Math.sin(a) * rr)}`;
      }
      body += `<path d="${d}" fill="none" stroke="${p[1]}" stroke-width="${f(range(r, 2, 6))}" stroke-linecap="round" opacity="${f(range(r, 0.35, 0.85))}"/>`;
    }
    body += seal(w, h, r);
    return body + grain(w, h, 0.08);
  }
  const rings = 9;
  for (let i = rings; i > 0; i--) {
    const rr = (R * 1.25 * i) / rings;
    body += `<circle cx="${f(cx + (rings - i) * 4)}" cy="${f(cy - (rings - i) * 3)}" r="${f(rr)}" fill="${i % 2 ? p[1] : p[0]}" opacity="${i === rings ? 1 : 0.95}"/>`;
  }
  body += `<circle cx="${f(cx + R * 0.45)}" cy="${f(cy - R * 0.25)}" r="${f(R * 0.18)}" fill="${p[2]}"/>`;
  body += `<rect x="0" y="${f(h * 0.82)}" width="${w}" height="${f(h * 0.18)}" fill="${p[3]}" opacity="0.9"/>`;
  return `<g filter="url(#blur2)">${body}</g>` + grain(w, h, 0.1);
}

function lines(r: Rng, p: string[], w: number, h: number) {
  const m = Math.min(w, h) * 0.1;
  let body = `<rect width="${w}" height="${h}" fill="${p[0]}"/>`;
  const banded = r() > 0.5;
  if (banded) {
    const n = 7;
    let y = m;
    for (let i = 0; i < n; i++) {
      const bh = ((h - m * 2) / n) * range(r, 0.55, 1.1);
      if (y + bh > h - m) break;
      body += `<rect x="${f(m)}" y="${f(y)}" width="${f(w - m * 2)}" height="${f(bh * 0.86)}" fill="${p[2]}" opacity="${f(range(r, 0.35, 0.75))}" filter="url(#blur2)"/>`;
      body += `<line x1="${f(m)}" x2="${f(w - m)}" y1="${f(y + bh * 0.93)}" y2="${f(y + bh * 0.93)}" stroke="${p[1]}" stroke-width="1.2" opacity="0.7"/>`;
      y += bh;
    }
    return body + grain(w, h, 0.1);
  }
  const count = 120;
  for (let i = 0; i < count; i++) {
    const y0 = m + ((h - m * 2) * i) / count;
    const jitter = 0.3 + (i / count) * 2.4;
    let d = `M${f(m)} ${f(y0)}`;
    for (let x = m; x <= w - m; x += 24) d += ` L${f(x)} ${f(y0 + range(r, -jitter, jitter))}`;
    body += `<path d="${d}" fill="none" stroke="${p[1]}" stroke-width="${f(range(r, 0.7, 1.3))}" opacity="${f(range(r, 0.55, 0.85))}"/>`;
  }
  return body + grain(w, h, 0.08);
}

function dots(r: Rng, p: string[], w: number, h: number) {
  const m = Math.min(w, h) * 0.1;
  const step = 22;
  let body = `<rect width="${w}" height="${h}" fill="${p[0]}"/>`;
  const fx = range(r, 2, 4), fy = range(r, 2, 4), ph = r() * 6;
  for (let y = m; y <= h - m; y += step) {
    for (let x = m; x <= w - m; x += step) {
      const v = (Math.sin((x / w) * fx * Math.PI + ph) + Math.cos((y / h) * fy * Math.PI + ph)) / 2;
      const rad = 1.5 + (v + 1) * 3.4 + range(r, -0.6, 0.6);
      body += `<circle cx="${f(x + range(r, -1.5, 1.5))}" cy="${f(y + range(r, -1.5, 1.5))}" r="${f(Math.max(0.6, rad))}" fill="${v > 0.6 ? p[2] : p[1]}" opacity="${f(range(r, 0.6, 0.9))}"/>`;
    }
  }
  return body + grain(w, h, 0.08);
}

function blocks(r: Rng, p: string[], w: number, h: number) {
  const gap = 5;
  const rects: [number, number, number, number][] = [];
  const split = (x: number, y: number, bw: number, bh: number, depth: number) => {
    if (depth > 3 || (depth > 1 && r() < 0.3) || bw < w * 0.14 || bh < h * 0.12) {
      rects.push([x, y, bw, bh]);
      return;
    }
    if (bw > bh ? r() < 0.75 : r() < 0.25) {
      const s = bw * range(r, 0.3, 0.7);
      split(x, y, s, bh, depth + 1);
      split(x + s, y, bw - s, bh, depth + 1);
    } else {
      const s = bh * range(r, 0.3, 0.7);
      split(x, y, bw, s, depth + 1);
      split(x, y + s, bw, bh - s, depth + 1);
    }
  };
  const m = Math.min(w, h) * 0.07;
  split(m, m, w - m * 2, h - m * 2, 0);
  const fills = [p[0], p[0], p[1], p[2], p[3], p[3]];
  let body = `<rect width="${w}" height="${h}" fill="${p[0]}"/><rect x="${f(m - gap)}" y="${f(m - gap)}" width="${f(w - m * 2 + gap * 2)}" height="${f(h - m * 2 + gap * 2)}" fill="${p[4]}" opacity="0.85"/><g filter="url(#paint)">`;
  for (const [x, y, bw, bh] of rects) {
    body += `<rect x="${f(x + gap)}" y="${f(y + gap)}" width="${f(bw - gap * 2)}" height="${f(bh - gap * 2)}" fill="${pick(r, fills)}"/>`;
  }
  body += `</g>`;
  return body + grain(w, h, 0.13);
}

function seal(w: number, h: number, r: Rng) {
  const s = Math.min(w, h) * 0.045;
  const x = w * 0.86 - s, y = h * 0.88 - s;
  return `<rect x="${f(x)}" y="${f(y)}" width="${f(s)}" height="${f(s * 1.25)}" rx="2" fill="#a3402c" opacity="${f(range(r, 0.78, 0.9))}"/>`;
}

function ink(r: Rng, p: string[], w: number, h: number) {
  let body = `<rect width="${w}" height="${h}" fill="${p[0]}"/>`;
  const wide = w > h * 1.4;
  // A spine for the stroke: a mountain ridge or a river.
  const pts: [number, number][] = [];
  const n = 40;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = w * (0.1 + t * 0.8);
    const y = wide
      ? h * (0.52 + Math.sin(t * Math.PI * 2.2 + 0.5) * 0.1)
      : h * (0.62 - Math.sin(t * Math.PI) * 0.32 - Math.sin(t * Math.PI * 3) * 0.04);
    pts.push([x, y]);
  }
  const width = Math.min(w, h) * (wide ? 0.16 : 0.09);
  // Pale wash beneath.
  body += `<path d="${pts.map(([x, y], i) => `${i ? "L" : "M"}${f(x)} ${f(y + width * 0.4)}`).join("")}" fill="none" stroke="${p[2]}" stroke-width="${f(width * 2.2)}" stroke-linecap="round" opacity="0.18" filter="url(#soft)"/>`;
  // Bristles — they drop out towards the end of the stroke (dry brush).
  const bristles = 60;
  for (let k = 0; k < bristles; k++) {
    const off = (k / bristles - 0.5) * width;
    const end = Math.floor(n * range(r, wide ? 0.6 : 0.55, 1));
    let d = "";
    for (let i = 0; i <= end; i++) {
      const [x, y] = pts[i];
      const taper = Math.sin((i / n) * Math.PI) * 0.6 + 0.4;
      d += `${i ? "L" : "M"}${f(x)} ${f(y + off * taper + range(r, -0.8, 0.8))}`;
    }
    body += `<path d="${d}" fill="none" stroke="${p[1]}" stroke-width="${f(range(r, 1.5, 4.5))}" stroke-linecap="round" opacity="${f(range(r, 0.3, 0.85))}"/>`;
  }
  body += seal(w, h, r);
  return body + grain(w, h, 0.09);
}

function shadow(r: Rng, p: string[], w: number, h: number) {
  let body = `<radialGradient id="vig" cx="0.5" cy="0.45" r="0.75"><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.22"/></radialGradient>`;
  body += `<rect width="${w}" height="${h}" fill="${p[3]}"/>`;
  if (w > h) {
    // Window light: skewed panes of light on the wall.
    const ox = w * range(r, 0.2, 0.35), oy = h * 0.2, pw = w * 0.16, ph = h * 0.26, sk = w * 0.08;
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 2; j++) {
        const x = ox + i * (pw + 14) + j * sk, y = oy + j * (ph + 14);
        body += `<path d="M${f(x)} ${f(y)} L${f(x + pw)} ${f(y)} L${f(x + pw + sk)} ${f(y + ph)} L${f(x + sk)} ${f(y + ph)} Z" fill="${p[0]}" opacity="0.92" filter="url(#blur2)"/>`;
      }
    body += `<rect y="${f(h * 0.86)}" width="${w}" height="${f(h * 0.14)}" fill="${p[2]}" opacity="0.55"/>`;
  } else {
    const a = range(r, 0.2, 0.55), b = range(r, 0.55, 0.95);
    body += `<path d="M0 ${f(h * a)} L${w} ${f(h * (a - 0.35))} L${w} ${h} L0 ${h} Z" fill="${p[1]}" opacity="0.85" filter="url(#blur2)"/>`;
    body += `<path d="M0 ${f(h * b)} L${f(w * 0.7)} ${f(h * (b - 0.2))} L${w} ${f(h * (b - 0.1))} L${w} ${h} L0 ${h} Z" fill="${p[2]}" opacity="0.6" filter="url(#blur2)"/>`;
    body += `<path d="M${f(w * range(r, 0.55, 0.7))} 0 L${w} 0 L${w} ${f(h * 0.2)} Z" fill="${p[0]}" opacity="0.8" filter="url(#blur2)"/>`;
  }
  body += `<rect width="${w}" height="${h}" fill="url(#vig)"/>`;
  return body + grain(w, h, 0.14);
}

function blob(r: Rng, cx: number, cy: number, R: number, squash: number, tilt: number) {
  const a = range(r, 0.04, 0.09), b = range(r, 0.02, 0.05), ph = r() * 6, ph2 = r() * 6;
  let d = "";
  for (let i = 0; i <= 96; i++) {
    const t = (i / 96) * Math.PI * 2;
    const rr = R * (1 + a * Math.sin(2 * t + ph) + b * Math.sin(3 * t + ph2));
    const x = Math.cos(t) * rr, y = Math.sin(t) * rr * squash;
    const xr = x * Math.cos(tilt) - y * Math.sin(tilt), yr = x * Math.sin(tilt) + y * Math.cos(tilt);
    d += `${i ? "L" : "M"}${f(cx + xr)} ${f(cy + yr)}`;
  }
  return d + "Z";
}

function form(r: Rng, p: string[], w: number, h: number, seed: number) {
  const floor = h * 0.8;
  let body = `<linearGradient id="room" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p[0]}"/><stop offset="0.8" stop-color="${p[0]}"/><stop offset="0.8" stop-color="#d9d3c8"/><stop offset="1" stop-color="#cbc4b7"/></linearGradient>`;
  body += `<radialGradient id="metal" cx="0.36" cy="0.3" r="0.8"><stop offset="0" stop-color="${p[2]}"/><stop offset="0.45" stop-color="${p[1]}"/><stop offset="1" stop-color="${p[3]}"/></radialGradient>`;
  body += `<rect width="${w}" height="${h}" fill="url(#room)"/>`;
  body += `<ellipse cx="${f(w * 0.52)}" cy="${f(floor + 6)}" rx="${f(w * 0.34)}" ry="${f(h * 0.03)}" fill="#000" opacity="0.28" filter="url(#soft)"/>`;
  const two = seed > 20;
  if (two) {
    const R = w * 0.2;
    body += `<path d="${blob(r, w * 0.38, floor - R * 1.25, R, 1.35, 0.25)}" fill="url(#metal)"/>`;
    body += `<path d="${blob(r, w * 0.64, floor - R * 1.05, R * 0.9, 1.25, -0.3)}" fill="url(#metal)"/>`;
  } else {
    const R = w * 0.27;
    body += `<path d="${blob(r, w * 0.5, floor - R * 0.95, R, 0.95, 0.15)}" fill="url(#metal)"/>`;
  }
  body += `<ellipse cx="${f(w * 0.42)}" cy="${f(h * 0.4)}" rx="${f(w * 0.06)}" ry="${f(h * 0.03)}" fill="#fff" opacity="0.18" filter="url(#soft)"/>`;
  return body + grain(w, h, 0.1);
}

function portrait(seed: number, p: string[]) {
  const w = 900, h = 1125;
  const r = mulberry32(seed);
  const headX = w * range(r, 0.46, 0.54), headY = h * 0.4;
  let body = `<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p[2]}"/><stop offset="1" stop-color="${p[0]}"/></linearGradient>`;
  body += `<linearGradient id="fig" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p[1]}" stop-opacity="0.85"/><stop offset="1" stop-color="#1e1b18"/></linearGradient>`;
  body += `<rect width="${w}" height="${h}" fill="url(#bg)"/>`;
  body += `<circle cx="${f(w * range(r, 0.6, 0.75))}" cy="${f(h * range(r, 0.22, 0.32))}" r="${f(w * 0.26)}" fill="${p[0]}" opacity="0.55" filter="url(#soft)"/>`;
  body += `<linearGradient id="skin" x1="0" y1="0" x2="1" y2="0.3"><stop offset="0" stop-color="${p[2]}" stop-opacity="0.55"/><stop offset="0.45" stop-color="${p[1]}"/><stop offset="1" stop-color="#2a2420"/></linearGradient>`;
  const tilt = range(r, -9, 9);
  const hairKind = seed % 3;
  const hx = headX, hy = headY;
  const hairColor = "#221d1a";
  let fig = "";
  // Hair that falls behind the shoulders is drawn first.
  if (hairKind === 2)
    fig += `<path d="M${f(hx - w * 0.17)} ${f(hy - h * 0.04)} C${f(hx - w * 0.2)} ${f(hy + h * 0.2)} ${f(hx - w * 0.16)} ${f(hy + h * 0.3)} ${f(hx - w * 0.08)} ${f(hy + h * 0.34)} L${f(hx + w * 0.1)} ${f(hy + h * 0.34)} C${f(hx + w * 0.18)} ${f(hy + h * 0.28)} ${f(hx + w * 0.2)} ${f(hy + h * 0.14)} ${f(hx + w * 0.17)} ${f(hy - h * 0.04)} Z" fill="${hairColor}"/>`;
  // Shoulders, slightly asymmetric as if turned three-quarters.
  fig += `<path d="M${f(hx - w * 0.5)} ${h + 80} C${f(hx - w * 0.44)} ${f(h * 0.78)} ${f(hx - w * 0.3)} ${f(h * 0.69)} ${f(hx - w * 0.05)} ${f(h * 0.665)} C${f(hx + w * 0.2)} ${f(h * 0.67)} ${f(hx + w * 0.36)} ${f(h * 0.75)} ${f(hx + w * 0.46)} ${h + 80} Z" fill="url(#fig)"/>`;
  // Neck flows into the shoulders.
  fig += `<path d="M${f(hx - w * 0.055)} ${f(hy + h * 0.1)} L${f(hx + w * 0.06)} ${f(hy + h * 0.1)} C${f(hx + w * 0.07)} ${f(hy + h * 0.2)} ${f(hx + w * 0.12)} ${f(h * 0.66)} ${f(hx + w * 0.16)} ${f(h * 0.675)} L${f(hx - w * 0.17)} ${f(h * 0.675)} C${f(hx - w * 0.1)} ${f(h * 0.65)} ${f(hx - w * 0.07)} ${f(hy + h * 0.2)} ${f(hx - w * 0.055)} ${f(hy + h * 0.1)} Z" fill="url(#skin)"/>`;
  fig += `<g transform="rotate(${f(tilt)} ${f(hx)} ${f(hy)})">`;
  fig += `<path d="M${f(hx)} ${f(hy - h * 0.15)} C${f(hx + w * 0.16)} ${f(hy - h * 0.15)} ${f(hx + w * 0.155)} ${f(hy + h * 0.07)} ${f(hx + w * 0.02)} ${f(hy + h * 0.145)} C${f(hx - w * 0.08)} ${f(hy + h * 0.15)} ${f(hx - w * 0.145)} ${f(hy + h * 0.05)} ${f(hx - w * 0.14)} ${f(hy - h * 0.02)} C${f(hx - w * 0.14)} ${f(hy - h * 0.12)} ${f(hx - w * 0.08)} ${f(hy - h * 0.15)} ${f(hx)} ${f(hy - h * 0.15)} Z" fill="url(#skin)"/>`;
  if (hairKind === 0) {
    // Bun
    fig += `<circle cx="${f(hx + w * 0.06)}" cy="${f(hy - h * 0.17)}" r="${f(w * 0.07)}" fill="${hairColor}"/>`;
    fig += `<path d="M${f(hx - w * 0.145)} ${f(hy - h * 0.01)} C${f(hx - w * 0.15)} ${f(hy - h * 0.17)} ${f(hx + w * 0.16)} ${f(hy - h * 0.2)} ${f(hx + w * 0.155)} ${f(hy - h * 0.01)} C${f(hx + w * 0.08)} ${f(hy - h * 0.1)} ${f(hx - w * 0.06)} ${f(hy - h * 0.1)} ${f(hx - w * 0.145)} ${f(hy - h * 0.01)} Z" fill="${hairColor}"/>`;
  } else {
    // Short or framing hair cap
    fig += `<path d="M${f(hx - w * 0.15)} ${f(hy + h * 0.02)} C${f(hx - w * 0.17)} ${f(hy - h * 0.19)} ${f(hx + w * 0.17)} ${f(hy - h * 0.2)} ${f(hx + w * 0.16)} ${f(hy + h * 0.01)} C${f(hx + w * 0.1)} ${f(hy - h * 0.07)} ${f(hx - w * 0.02)} ${f(hy - h * 0.09)} ${f(hx - w * 0.12)} ${f(hy - h * 0.04)} Z" fill="${hairColor}"/>`;
  }
  fig += `</g>`;
  body += `<g filter="url(#paint)">${fig}</g>`;
  body += `<ellipse cx="${f(hx - w * 0.06)}" cy="${f(hy - h * 0.01)}" rx="${f(w * 0.05)}" ry="${f(h * 0.07)}" fill="#fff" opacity="0.14" filter="url(#soft)"/>`;
  return svg(w, h, body + grain(w, h, 0.16));
}

// ── Run ──────────────────────────────────────────────────────────

const renderers = { field, horizon, geometric, orbit, lines, blocks, ink, dots, shadow } as const;

mkdirSync(join(root, "public/art"), { recursive: true });
mkdirSync(join(root, "public/portraits"), { recursive: true });

for (const a of artworks) {
  const w = a.aspect >= 1 ? LONG : Math.round(LONG * a.aspect);
  const h = a.aspect >= 1 ? Math.round(LONG / a.aspect) : LONG;
  const rng = mulberry32(a.art.seed * 9973);
  const body =
    a.art.style === "form"
      ? form(rng, a.art.palette, w, h, a.art.seed)
      : renderers[a.art.style](rng, a.art.palette, w, h);
  writeFileSync(join(root, "public", a.image), svg(w, h, body));
}

artists.forEach((artist, i) => {
  writeFileSync(join(root, "public", artist.portrait), portrait(101 + i * 17, artist.palette));
});

console.log(`Generated ${artworks.length} artworks and ${artists.length} portraits.`);
