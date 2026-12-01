import type { Collection, Exhibition } from "../types";

/** Thematic collections — each one is hung as a room in the gallery. */
export const collections: Collection[] = [
  {
    id: "chromatic-fields",
    title: "Chromatic Fields",
    subtitle: "Room I",
    description:
      "Color set free — from Monet's water lilies and Seurat's dots to Van Gogh's bedroom and Kandinsky's first steps into abstraction.",
    coverArtworkId: "water-lilies",
    wall: "#efe9df",
  },
  {
    id: "quiet-geometry",
    title: "Quiet Geometry",
    subtitle: "Room II",
    description:
      "Order, structure and balance: Cézanne's apples, Caillebotte's boulevards, Sánchez Cotán's stone window and Kandinsky's houses as blocks of color.",
    coverArtworkId: "paris-street-rainy-day",
    wall: "#ebe7e0",
  },
  {
    id: "horizons",
    title: "Horizons",
    subtitle: "Room III",
    description:
      "Land, sea and weather — Monet's fields and cliffs, Turner's Alpine storm, Homer's Atlantic and Whistler's coast at night.",
    coverArtworkId: "stacks-of-wheat-end-of-summer",
    wall: "#f1ebe2",
  },
  {
    id: "ink-and-silence",
    title: "Ink & Silence",
    subtitle: "Room IV",
    description:
      "Woodblock prints by Hokusai and Hiroshige, and the Japanese-inspired color print by Mary Cassatt they helped make possible.",
    coverArtworkId: "the-great-wave",
    wall: "#f3f1ec",
  },
  {
    id: "form-and-shadow",
    title: "Form & Shadow",
    subtitle: "Room V",
    description:
      "Figures and interiors shaped by light — from Rembrandt and El Greco to Van Gogh, Cassatt and Hammershøi's silent rooms.",
    coverArtworkId: "old-man-with-a-gold-chain",
    wall: "#e6e3dd",
  },
];

/** Artora's virtual exhibition programme. */
export const exhibitions: Exhibition[] = [
  {
    id: "the-slow-light",
    title: "The Slow Light",
    subtitle: "Painting as a measure of time",
    status: "current",
    startDate: "2026-10-04",
    endDate: "2027-01-24",
    location: "Main Hall · Virtual",
    description:
      "How do painters record time passing? Monet's series, Seurat's two-year Grande Jatte and Turner's storms each answer differently — in layers of pigment, patience and light.",
    coverArtworkId: "stacks-of-wheat-end-of-summer",
    artistIds: ["claude-monet", "georges-seurat", "j-m-w-turner"],
    artworkIds: ["stacks-of-wheat-end-of-summer", "water-lilies", "a-sunday-on-la-grande-jatte", "valley-of-aosta"],
  },
  {
    id: "floating-world",
    title: "The Floating World",
    subtitle: "Japanese prints and their echoes",
    status: "current",
    startDate: "2026-11-08",
    endDate: "2027-02-28",
    location: "Ink Room · Virtual",
    description:
      "Hokusai and Hiroshige alongside Mary Cassatt, whose color prints of 1890–91 were inspired by an exhibition of Japanese woodblocks in Paris.",
    coverArtworkId: "the-great-wave",
    artistIds: ["katsushika-hokusai", "utagawa-hiroshige", "mary-cassatt"],
    artworkIds: ["the-great-wave", "mishima-morning-mist", "snow-at-benzaiten-shrine", "woman-bathing"],
  },
  {
    id: "quiet-rooms",
    title: "Quiet Rooms",
    subtitle: "Interiors, light and stillness",
    status: "upcoming",
    startDate: "2027-03-12",
    endDate: "2027-06-30",
    location: "Form Gallery · Virtual",
    description:
      "From Van Gogh's bedroom in Arles to Hammershøi's grey-lit apartment in Copenhagen — paintings in which a room becomes a portrait of its inhabitant.",
    coverArtworkId: "interior-the-music-room",
    artistIds: ["vilhelm-hammershoi", "vincent-van-gogh", "mary-cassatt"],
    artworkIds: ["interior-the-music-room", "the-bedroom", "the-childs-bath"],
  },
  {
    id: "the-modern-street",
    title: "The Modern Street",
    subtitle: "Paris and the painters of modern life",
    status: "past",
    startDate: "2026-04-02",
    endDate: "2026-07-19",
    location: "Main Hall · Virtual",
    description:
      "Caillebotte's boulevards and Seurat's Sunday crowds capture a city remade — and the new kind of leisure, and solitude, it created.",
    coverArtworkId: "paris-street-rainy-day",
    artistIds: ["gustave-caillebotte", "georges-seurat"],
    artworkIds: ["paris-street-rainy-day", "a-sunday-on-la-grande-jatte"],
  },
  {
    id: "towards-abstraction",
    title: "Towards Abstraction",
    subtitle: "Cézanne to Kandinsky",
    status: "past",
    startDate: "2025-11-15",
    endDate: "2026-02-22",
    location: "Main Hall · Virtual",
    description:
      "Cézanne's constructed still lifes and Kandinsky's Murnau landscapes trace the road by which painting let go of the visible world.",
    coverArtworkId: "improvisation-no-30-cannons",
    artistIds: ["paul-cezanne", "vasily-kandinsky"],
    artworkIds: ["improvisation-no-30-cannons", "the-basket-of-apples", "houses-at-murnau", "the-bay-of-marseille"],
  },
  {
    id: "the-sea",
    title: "The Sea",
    subtitle: "Wave, net and nocturne",
    status: "past",
    startDate: "2025-06-01",
    endDate: "2025-09-14",
    location: "Horizons Room · Virtual",
    description:
      "Hokusai's wave, Homer's fishermen and Whistler's moonlit water — three very different ways of looking at the sea.",
    coverArtworkId: "the-herring-net",
    artistIds: ["katsushika-hokusai", "winslow-homer", "james-mcneill-whistler"],
    artworkIds: ["the-herring-net", "the-great-wave", "nocturne-blue-and-gold", "cliff-walk-at-pourville"],
  },
];
