import type { Artwork, ArtworkType, Era } from "../types";
import museum from "./museum.generated.json";

/**
 * Public-domain works from the Art Institute of Chicago.
 * Metadata and images come from the museum's open API (see
 * scripts/fetch-artworks.mts); this file adds Artora's curation:
 * which works are featured, short label titles, and notes for the
 * few works the museum has not yet published a description for.
 */

const MUSEUM = "Art Institute of Chicago";

/** Maps museum agent ids to Artora artist slugs. */
export const artistSlugByAicId: Record<number, string> = {
  35809: "claude-monet",
  40810: "georges-seurat",
  40610: "vincent-van-gogh",
  35188: "vasily-kandinsky",
  40482: "paul-cezanne",
  3829: "gustave-caillebotte",
  5383: "juan-sanchez-cotan",
  37043: "j-m-w-turner",
  34988: "winslow-homer",
  37279: "james-mcneill-whistler",
  31492: "katsushika-hokusai",
  34946: "utagawa-hiroshige",
  33890: "mary-cassatt",
  40769: "rembrandt-van-rijn",
  60819: "vilhelm-hammershoi",
  42134: "el-greco",
};

const featured = new Set([
  "water-lilies",
  "a-sunday-on-la-grande-jatte",
  "the-bedroom",
  "paris-street-rainy-day",
  "the-great-wave",
  "old-man-with-a-gold-chain",
  "interior-the-music-room",
  "stacks-of-wheat-end-of-summer",
]);

const shortTitles: Record<string, string> = {
  "a-sunday-on-la-grande-jatte": "A Sunday on La Grande Jatte",
  "the-great-wave": "Under the Wave off Kanagawa",
  "snow-at-benzaiten-shrine": "Snow at Benzaiten Shrine, Inokashira Pond",
  "mishima-morning-mist": "Mishima: Morning Mist",
  "the-bay-of-marseille": "The Bay of Marseille, Seen from L'Estaque",
  "valley-of-aosta": "Valley of Aosta: Snowstorm, Avalanche, and Thunderstorm",
  "nocturne-blue-and-gold": "Nocturne: Blue and Gold—Southampton Water",
};

/** Artora's notes for works without a published museum description. */
const artoraNotes: Record<string, string> = {
  "houses-at-murnau":
    "Kandinsky spent long periods from 1908 in the Bavarian market town of Murnau, working alongside Gabriele Münter. Here the town's houses are reduced to blocks of saturated, unmixed color — a step on his path from landscape towards pure abstraction.",
  "valley-of-aosta":
    "Turner made repeated journeys through the Alps, and storms, avalanches and shifting light were among his great subjects. In this late canvas the valley all but dissolves into swirling weather, the landscape described almost entirely through atmosphere.",
  "cranes-on-snow-covered-pine":
    "A tall, narrow nagaban-format woodblock print. Cranes — symbols of longevity in Japan — rest on a snow-laden pine, another emblem of endurance. Hokusai uses the vertical sheet to stack branch, bird and snow into a quietly rhythmic composition.",
  "snow-at-benzaiten-shrine":
    "From Hiroshige's series Snow, Moon, and Flowers at Famous Places. Snow settles on the shrine to the goddess Benzaiten at Inokashira Pond, on the outskirts of Edo, and the hushed palette makes the winter stillness almost audible.",
  "mishima-morning-mist":
    "From the Hōeidō edition of The Fifty-three Stations of the Tōkaidō, the series that made Hiroshige famous. Travellers set out from the post town of Mishima while the shrine gate and trees behind them fade into layers of grey morning mist.",
};

function eraFor(year: number): Era {
  if (year < 1800) return "Old Masters";
  if (year < 1900) return "19th Century";
  return "Early Modern";
}

export const artworks: Artwork[] = museum.works.map((w) => {
  const size = w.sizeCm ?? { height: 100, width: 100 };
  const pixel = w.pixelSize;
  const description = w.description ?? artoraNotes[w.slug];
  if (!description) throw new Error(`Missing description for ${w.slug}`);
  return {
    id: w.slug,
    title: w.title,
    shortTitle: shortTitles[w.slug] ?? w.title,
    artistId: artistSlugByAicId[w.artistAicId],
    image: `/art/${w.slug}.jpg`,
    texture: `/art/3d/${w.slug}.jpg`,
    blurDataURL: w.blurDataURL,
    dominantColor: w.dominantColor,
    altText: w.altText ?? `${w.title}, by ${w.artistDisplay.split("\n")[0]}`,
    year: w.year,
    dateDisplay: w.dateDisplay,
    medium: w.medium,
    type: (w.type === "Print" ? "Print" : "Painting") as ArtworkType,
    era: eraFor(w.year),
    dimensions: w.dimensions,
    sizeCm: size,
    // Prefer the image's own proportions; the measured size can include margins.
    aspect: pixel ? pixel.width / pixel.height : size.width / size.height,
    description,
    descriptionSource: w.description ? "museum" : "artora",
    collection: w.collection,
    featured: featured.has(w.slug),
    source: {
      museum: MUSEUM,
      url: w.url,
      creditLine: w.creditLine,
      referenceNumber: w.referenceNumber,
      placeOfOrigin: w.placeOfOrigin,
    },
  };
});
