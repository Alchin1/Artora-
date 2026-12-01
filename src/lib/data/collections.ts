import type { Collection, Exhibition } from "../types";

/** Demo content — thematic collections double as rooms in the virtual gallery. */
export const collections: Collection[] = [
  {
    id: "chromatic-fields",
    title: "Chromatic Fields",
    subtitle: "Room I",
    description:
      "Paintings in which color itself becomes the subject — slow, layered surfaces that reward patient looking.",
    coverArtworkId: "afternoon-in-ochre",
    wall: "#efe9df",
  },
  {
    id: "quiet-geometry",
    title: "Quiet Geometry",
    subtitle: "Room II",
    description:
      "Arcs, grids and blocks arranged with restraint. Abstraction drawn from textiles, facades and the rhythms of the city.",
    coverArtworkId: "indigo-sequence-iv",
    wall: "#ebe7e0",
  },
  {
    id: "horizons",
    title: "Horizons",
    subtitle: "Room III",
    description:
      "Landscapes distilled to their essential lines — desert, coast and the trembling edge where land meets sky.",
    coverArtworkId: "sonora-at-dusk",
    wall: "#f1ebe2",
  },
  {
    id: "ink-and-silence",
    title: "Ink & Silence",
    subtitle: "Room IV",
    description:
      "Works on paper where restraint is everything. Single gestures, ten thousand lines, and the weight of empty space.",
    coverArtworkId: "mountain-one-breath",
    wall: "#f3f1ec",
  },
  {
    id: "form-and-shadow",
    title: "Form & Shadow",
    subtitle: "Room V",
    description:
      "Sculpture and photography exploring volume, light and the shapes that space leaves behind.",
    coverArtworkId: "river-stone-ii",
    wall: "#e6e3dd",
  },
];

/** Demo content — exhibitions are fictional. */
export const exhibitions: Exhibition[] = [
  {
    id: "the-slow-light",
    title: "The Slow Light",
    subtitle: "Painting as a measure of time",
    status: "current",
    startDate: "2026-10-04",
    endDate: "2027-01-24",
    curator: "Clara Voss",
    location: "Artora Main Hall · Virtual",
    description:
      "Bringing together Elena Marchetti, Sofía Reyes and Mateo Álvarez, The Slow Light examines how painters record duration — the afternoon, the season, the decade — in layers of pigment.",
    coverArtworkId: "still-blue-hour",
    artistIds: ["elena-marchetti", "sofia-reyes", "mateo-alvarez"],
    artworkIds: ["still-blue-hour", "afternoon-in-ochre", "sonora-at-dusk", "wall-after-rain"],
  },
  {
    id: "one-gesture",
    title: "One Gesture",
    subtitle: "Kenji Arakawa & Inès Laurent",
    status: "current",
    startDate: "2026-11-08",
    endDate: "2027-02-28",
    curator: "Theo Lindqvist",
    location: "Ink Room · Virtual",
    description:
      "A two-person exhibition contrasting the single stroke and the ten-thousandth line. Two artists, two disciplines of attention, one shared devotion to paper.",
    coverArtworkId: "mountain-one-breath",
    artistIds: ["kenji-arakawa", "ines-laurent"],
    artworkIds: ["mountain-one-breath", "ten-thousand-lines", "river-without-banks", "interval-in-grey"],
  },
  {
    id: "weight-of-light",
    title: "The Weight of Light",
    subtitle: "Sculpture and photography",
    status: "upcoming",
    startDate: "2027-03-12",
    endDate: "2027-06-30",
    curator: "Clara Voss",
    location: "Form Gallery · Virtual",
    description:
      "Noah Whitfield's bronzes meet Lucas Bergström's studies of northern light in an exhibition about mass, emptiness and what remains when light moves on.",
    coverArtworkId: "northern-room-07",
    artistIds: ["noah-whitfield", "lucas-bergstrom"],
    artworkIds: ["river-stone-ii", "northern-room-07", "held-weight", "stair-light"],
  },
  {
    id: "adire-modern",
    title: "Adire / Modern",
    subtitle: "Amara Okafor — a survey",
    status: "past",
    startDate: "2026-04-02",
    endDate: "2026-07-19",
    curator: "Ngozi Ade",
    location: "Main Hall · Virtual",
    description:
      "The first survey of Amara Okafor's geometric paintings, tracing her language from early gouache studies to the monumental Indigo Sequence.",
    coverArtworkId: "indigo-sequence-iv",
    artistIds: ["amara-okafor"],
    artworkIds: ["indigo-sequence-iv", "harmattan-arc", "concentric-lagos", "quiet-orbit"],
  },
  {
    id: "city-walls",
    title: "City Walls",
    subtitle: "Abstraction and the urban surface",
    status: "past",
    startDate: "2025-11-15",
    endDate: "2026-02-22",
    curator: "Theo Lindqvist",
    location: "Main Hall · Virtual",
    description:
      "Mateo Álvarez and invited artists explored the city as a palimpsest of color, from Buenos Aires facades to Stockholm stairwells.",
    coverArtworkId: "facade-san-telmo",
    artistIds: ["mateo-alvarez", "lucas-bergstrom"],
    artworkIds: ["facade-san-telmo", "tiled-entrance", "stair-light"],
  },
  {
    id: "edge-of-the-land",
    title: "Edge of the Land",
    subtitle: "New horizons in landscape",
    status: "past",
    startDate: "2025-06-01",
    endDate: "2025-09-14",
    curator: "Ngozi Ade",
    location: "Horizons Room · Virtual",
    description:
      "Sofía Reyes' coastal and desert paintings in dialogue with Kenji Arakawa's ink landscapes — two ways of reducing the world to a single line.",
    coverArtworkId: "the-long-coast",
    artistIds: ["sofia-reyes", "kenji-arakawa"],
    artworkIds: ["the-long-coast", "heat-memory", "river-without-banks"],
  },
];
