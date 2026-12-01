/**
 * Downloads the public-domain works shown in Artora from the
 * Art Institute of Chicago's open API, together with their metadata.
 *
 *   npm run fetch:art
 *
 * - Images: public domain, released under CC0 by the museum.
 * - Metadata: CC0, except the `description` field, which is CC BY 4.0
 *   and is attributed to the Art Institute of Chicago wherever shown.
 *
 * Output: public/art/<slug>.jpg and src/lib/data/museum.generated.json
 */
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import sharp from "sharp";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const API = "https://api.artic.edu/api/v1";
const HEADERS = { "AIC-User-Agent": "artora-virtual-gallery (portfolio project)" };

/** Curated selection: [AIC id, slug, room]. Order is the hanging order. */
const selection: [number, string, string][] = [
  [16568, "water-lilies", "chromatic-fields"],
  [27992, "a-sunday-on-la-grande-jatte", "chromatic-fields"],
  [28560, "the-bedroom", "chromatic-fields"],
  [8991, "improvisation-no-30-cannons", "chromatic-fields"],
  [81537, "bordighera", "chromatic-fields"],

  [111436, "the-basket-of-apples", "quiet-geometry"],
  [20684, "paris-street-rainy-day", "quiet-geometry"],
  [129849, "houses-at-murnau", "quiet-geometry"],
  [16487, "the-bay-of-marseille", "quiet-geometry"],
  [84709, "still-life-with-game-fowl", "quiet-geometry"],

  [64818, "stacks-of-wheat-end-of-summer", "horizons"],
  [14620, "cliff-walk-at-pourville", "horizons"],
  [109938, "valley-of-aosta", "horizons"],
  [25865, "the-herring-net", "horizons"],
  [56905, "nocturne-blue-and-gold", "horizons"],

  [24645, "the-great-wave", "ink-and-silence"],
  [21720, "cranes-on-snow-covered-pine", "ink-and-silence"],
  [19040, "snow-at-benzaiten-shrine", "ink-and-silence"],
  [10926, "mishima-morning-mist", "ink-and-silence"],
  [13506, "woman-bathing", "ink-and-silence"],

  [95998, "old-man-with-a-gold-chain", "form-and-shadow"],
  [270002, "interior-the-music-room", "form-and-shadow"],
  [80607, "self-portrait-1887", "form-and-shadow"],
  [111442, "the-childs-bath", "form-and-shadow"],
  [21907, "saint-francis-kneeling-in-meditation", "form-and-shadow"],
];

const FIELDS = [
  "id",
  "title",
  "artist_id",
  "artist_title",
  "artist_display",
  "date_display",
  "date_start",
  "medium_display",
  "dimensions",
  "dimensions_detail",
  "image_id",
  "is_public_domain",
  "credit_line",
  "place_of_origin",
  "artwork_type_title",
  "main_reference_number",
  "short_description",
  "description",
  "thumbnail",
].join(",");

async function getJson(url: string) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { headers: HEADERS });
    if (res.ok) return res.json();
    if (attempt >= 3) throw new Error(`${res.status} ${res.statusText} — ${url}`);
    await new Promise((r) => setTimeout(r, 1000 * attempt));
  }
}

const stripHtml = (html: string | null) =>
  html
    ?.replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&rsquo;/g, "’")
    .replace(/\s+/g, " ")
    .trim() || null;

const works = [];
const agentIds = new Set<number>();
rmSync(join(root, "public/art"), { recursive: true, force: true });
mkdirSync(join(root, "public/art/3d"), { recursive: true });

for (const [id, slug, collection] of selection) {
  const { data: a } = await getJson(`${API}/artworks/${id}?fields=${FIELDS}`);
  if (!a.is_public_domain) throw new Error(`${slug} (${id}) is not public domain`);
  if (!a.image_id) throw new Error(`${slug} (${id}) has no image`);

  const img = await fetch(`https://www.artic.edu/iiif/2/${a.image_id}/full/1686,/0/default.jpg`, { headers: HEADERS });
  if (!img.ok) throw new Error(`Image download failed for ${slug}: ${img.status}`);
  const original = Buffer.from(await img.arrayBuffer());
  // Page image (next/image resizes further), WebGL texture and a tiny blur placeholder.
  await sharp(original).resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 82, progressive: true, mozjpeg: true }).toFile(join(root, "public/art", `${slug}.jpg`));
  await sharp(original).resize({ width: 1024, height: 1024, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 78, mozjpeg: true }).toFile(join(root, "public/art/3d", `${slug}.jpg`));
  const tiny = await sharp(original).resize(16, 16, { fit: "inside" }).jpeg({ quality: 50 }).toBuffer();
  const { dominant } = await sharp(original).stats();
  const hex = "#" + [dominant.r, dominant.g, dominant.b].map((n) => n.toString(16).padStart(2, "0")).join("");

  const cm = (a.dimensions_detail ?? []).find((d: { height: number | null; width: number | null }) => d.height && d.width);
  agentIds.add(a.artist_id);
  works.push({
    slug,
    collection,
    aicId: a.id,
    title: a.title,
    artistAicId: a.artist_id,
    artistDisplay: a.artist_display,
    dateDisplay: a.date_display,
    year: a.date_start,
    medium: a.medium_display,
    type: a.artwork_type_title,
    dimensions: a.dimensions,
    sizeCm: cm ? { height: cm.height, width: cm.width } : null,
    pixelSize: a.thumbnail ? { width: a.thumbnail.width, height: a.thumbnail.height } : null,
    altText: a.thumbnail?.alt_text ?? null,
    creditLine: a.credit_line,
    placeOfOrigin: a.place_of_origin,
    referenceNumber: a.main_reference_number,
    shortDescription: stripHtml(a.short_description),
    description: stripHtml(a.description),
    url: `https://www.artic.edu/artworks/${a.id}`,
    blurDataURL: `data:image/jpeg;base64,${tiny.toString("base64")}`,
    dominantColor: hex,
  });
  console.log(`✓ ${a.title} — ${a.artist_title}`);
}

const agents = [];
for (const id of agentIds) {
  const { data: g } = await getJson(`${API}/agents/${id}?fields=id,title,birth_date,death_date`);
  agents.push({ aicId: g.id, name: g.title, birth: g.birth_date, death: g.death_date });
}

writeFileSync(
  join(root, "src/lib/data/museum.generated.json"),
  JSON.stringify({ source: "Art Institute of Chicago API", fetchedAt: new Date().toISOString().slice(0, 10), works, agents }, null, 2) + "\n",
);
console.log(`\nSaved ${works.length} works and ${agents.length} artists.`);
