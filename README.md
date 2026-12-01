# Artora — Virtual Art Gallery

**Step into art.** Artora is an immersive virtual art gallery: walk through curated rooms, view works at their true relative scale, meet the artists and explore current and past exhibitions — all in a calm, editorial interface built for slow looking.

> **Demo project.** All artists, artworks, exhibitions, curators and contact details are fictional. The artwork images are generated procedurally (see [Demo artwork](#demo-artwork)), so the project is free of licensing concerns.

## Highlights

- **Virtual gallery walkthrough** — a CSS‑3D room where works hang along one wall at real relative scale (parsed from their dimensions), lit by spotlights. Walk with the arrow keys or controls, click a work to step closer and click again to view it. Sculptures stand on plinths.
- **Five themed rooms** plus an "All works" index, with search, filters (collection, artist, medium, era) and sorting, a grid view, and a keyboard‑friendly full‑screen lightbox.
- **Editorial pages** for artworks, artists, exhibitions and collections, with related works, artist previews and exhibition history.
- **Polished motion** — scroll reveals, parallax hero, animated room transitions and pointer parallax, built with Framer Motion and respecting `prefers-reduced-motion`.
- **Responsive and accessible** — semantic markup, a skip link, focus styles, ARIA labels and live regions, and layouts tuned for mobile, tablet and desktop.
- **Fully static** — every route is prerendered from local data; no backend required.

## Tech stack

| | |
| --- | --- |
| Framework | [Next.js 16](https://nextjs.org) (App Router, Cache Components) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| Motion | Framer Motion |
| Icons | Lucide React |
| Fonts | Cormorant Garamond & Inter via `next/font` |

## Pages

| Route | Description |
| --- | --- |
| `/` | Hero, featured exhibition, featured artists, curated collections, immersive preview, about, newsletter |
| `/gallery` | The virtual gallery: rooms, walkthrough, filters, index view and lightbox (`?room=` and `?artist=` deep links) |
| `/artworks/[id]` | Artwork details, curatorial note, price/availability, related works, about the artist |
| `/artists` | Artist directory with search and discipline filters |
| `/artists/[id]` | Artist profile: portrait, bio, statement, selected works, exhibitions |
| `/exhibitions` | Current and upcoming exhibitions, curated collections, archive |
| `/about` | Mission, why virtual galleries matter, team, contact |
| `/contact` | Validated contact form, studio details, social links, map placeholder |

## Getting started

Requires **Node.js 20+**.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Generate route types and run the TypeScript compiler |
| `npm run generate:art` | Regenerate the demo artwork and portrait SVGs |

## Project structure

```
artora/
├── public/
│   ├── art/                  # Generated artwork SVGs
│   └── portraits/            # Generated artist portraits
├── scripts/
│   └── generate-art.mts      # Procedural art generator
└── src/
    ├── app/                  # Routes (App Router)
    │   ├── about/  artists/  artworks/  contact/  exhibitions/  gallery/
    │   ├── layout.tsx  page.tsx  not-found.tsx
    │   ├── globals.css       # Design tokens & base styles
    │   └── icon.svg          # Favicon / logo mark
    ├── components/
    │   ├── artists/          # ArtistCard, ArtistDirectory
    │   ├── artworks/         # ArtworkCard, InquiryButton
    │   ├── contact/          # ContactForm
    │   ├── gallery/          # GalleryRoom, GalleryExperience, ArtworkLightbox, FilterSelect
    │   ├── home/             # HeroArt, CollectionsList, GalleryPreview, Newsletter
    │   ├── layout/           # Logo, Navbar, Footer
    │   └── ui/               # Button, Reveal, SectionHeading, ArtImage, PageHero, …
    └── lib/
        ├── data/             # Artists, artworks, collections, exhibitions + queries
        ├── types.ts          # Domain model
        ├── dimensions.ts     # Physical size parsing for true‑scale hanging
        └── utils.ts
```

## Data model

All content lives in `src/lib/data` as typed local data:

- **Artwork** — `id`, `title`, `artistId`, `image`, `year`, `medium`, `era`, `dimensions`, `aspect`, `price` (`null` = not for sale), `description`, `collection`, `featured`, `art` (generator recipe)
- **Artist** — `id`, `name`, `portrait`, `shortBio`, `fullBio`, `specialty`, `discipline`, `based`, `born`, `quote`, `palette`
- **Collection** — a thematic room: `id`, `title`, `subtitle`, `description`, `coverArtworkId`, `wall`
- **Exhibition** — `id`, `title`, `status` (current / upcoming / past), dates, `curator`, `location`, artists and works

## Demo artwork

Rather than relying on stock images, every artwork is rendered by `scripts/generate-art.mts` from a small recipe on its data entry (`style`, `palette`, `seed`). Styles include colour fields, layered horizons, geometric abstraction, ensō and sumi‑ink strokes, systematic line and dot drawings, constructivist blocks, architectural light studies and cast‑bronze forms. Output is deterministic, so running `npm run generate:art` always reproduces the same images.

## Design

- Soft neutral palette — paper, canvas, stone, taupe, graphite and ink, with a single warm accent
- Serif display typography (Cormorant Garamond) paired with Inter for UI text
- Generous whitespace, framed works with gallery-style mats and shadows, and slow, eased motion

## Scope

Authentication, payments and a real backend are intentionally out of scope. Forms (newsletter, contact, inquiries) validate on the client and simulate submission.
