# Artora — Virtual Art Gallery

**Step into art.** Artora is an immersive virtual art gallery. Walk through five curated rooms in real-time 3D, step up to a painting to study it up close, meet the artists, and explore exhibitions — all built around twenty-five public-domain masterpieces from the Art Institute of Chicago.

## Highlights

- **3D exhibition** — a first-person gallery built with Three.js and React Three Fiber: five connected rooms with doorways, skylights, benches, wall texts and museum labels.
  - **Desktop:** WASD / arrow keys to walk (Shift to hurry), mouse look with pointer lock (or drag to look).
  - **Mobile:** an on-screen joystick to walk and drag to look.
  - **Inspect & zoom:** click a painting to glide up to it; scroll, the zoom buttons or `+`/`−` to zoom (up to 4×) and drag to pan. A sharper image is swapped in while you look.
  - **Dynamic lighting:** spotlights that follow you from room to room and fade up as you enter, plus *Gallery*, *Daylight* and *Evening* presets.
  - **Smooth room transitions:** walk through doorways or jump to any room from the floor plan (or keys `1`–`5`) with a fade.
  - **Fullscreen mode**, collision with walls and benches, true-scale hanging, and a live mini-map.
  - **Resilient:** WebGL detection, an error boundary, and recovery from lost graphics contexts all fall back to the 2D gallery.
- **2D walkthrough & index** — an accessible, lightweight alternative with filters (room, artist, medium, period), search, sorting and a keyboard-friendly lightbox.
- **Real collection** — every work is public domain (CC0) with full attribution: museum credit line, reference number and a link to the object record. Museum descriptions (CC BY 4.0) are credited on each page.
- **Working forms** — the contact form and newsletter sign-up are validated in the browser and on the server, stored in Postgres, rate-limited, spam-protected and fully error-handled.
- **Polish** — Framer Motion transitions that respect *reduce motion*, blur-up image placeholders, AVIF/WebP images, streaming loading states, error pages, a sitemap and security headers.

## Tech stack

| | |
| --- | --- |
| Framework | Next.js 16 (App Router, Cache Components, Route Handlers) |
| Language | TypeScript |
| 3D | Three.js, React Three Fiber, Drei |
| Styling & motion | Tailwind CSS v4, Framer Motion, Lucide icons |
| Validation | Zod (shared by client and server) |
| Database | Postgres via `@neondatabase/serverless` (Neon on the Vercel Marketplace) |
| Tests | Vitest |

## Getting started

Requires **Node.js 20+**.

```bash
npm install
npm run dev        # http://localhost:3000
```

In development no database is needed: form submissions are written to `.data/submissions.json` (git-ignored).

| Script | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / serve it |
| `npm test` | Run the Vitest suite |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generate route types and run `tsc` |
| `npm run fetch:art` | Re-download artworks and metadata from the museum API |

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` (or `POSTGRES_URL`) | In production | Postgres connection string. Tables are created automatically on first use. Without it, production forms respond with a friendly `503`. |
| `IP_HASH_SALT` | Recommended | Salt for the hashed IPs stored for abuse prevention. |
| `RESEND_API_KEY`, `CONTACT_INBOX`, `CONTACT_FROM` | Optional | Email a notification for each new contact message via [Resend](https://resend.com). |

## API

| Endpoint | Description |
| --- | --- |
| `POST /api/contact` | `{ topic, name, email, message, artworkId? }` → stores a message. `201` on success, `422` with per-field errors, `429` when rate-limited. |
| `POST /api/newsletter` | `{ email }` → subscribes (idempotent: repeat sign-ups return `200`). |
| `GET /api/health` | Reports whether storage is reachable: `{ ok, storage: "postgres" \| "file" \| "unconfigured" }`. |

All form endpoints accept JSON only, reject cross-site origins, include a honeypot field, and never echo internal errors.

## Project structure

```
artora/
├── public/art/               # Museum images (page size) and art/3d/ (texture size)
├── scripts/fetch-artworks.mts
└── src/
    ├── app/                  # Routes, API route handlers, error pages, sitemap
    ├── components/
    │   ├── gallery3d/        # 3D exhibition: layout, controls, lights, paintings, HUD
    │   ├── gallery/          # Gallery shell (3D ↔ 2D), 2D walkthrough, index, lightbox
    │   ├── home/  artists/  artworks/  contact/  layout/  ui/
    └── lib/
        ├── data/             # Collection data (museum.generated.json + curation)
        ├── server/           # Storage, request handling, rate limiting, notifications
        ├── forms.ts          # Zod schemas shared by client and server
        ├── filters.ts        # Gallery filtering & sorting
        └── types.ts
```

## Image sources and licensing

All 25 artworks come from the [Art Institute of Chicago's open access collection](https://www.artic.edu/open-access) via its public API:

- **Images and metadata:** public domain, released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
- **Museum descriptions:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), attributed on each artwork page. Five works without a published description carry a short note written by Artora and labelled as such.
- **Artist biographies** are written for Artora; birth and death dates come from the museum's records.

Exhibitions, the studio address and the team on the About page are illustrative.
