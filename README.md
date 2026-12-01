# Artora — Virtual Art Gallery

**Step into art.** Artora is an immersive virtual art gallery. Walk through five curated rooms in real-time 3D, step up to a painting to study it up close, meet the artists, and explore exhibitions — all built around twenty-five public-domain masterpieces from the Art Institute of Chicago. Members can also share their own work in a **Community Gallery**, with its own 3D rooms.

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
- **Members & Community Gallery** — sign up, manage a profile, and upload artwork with a live framed preview. Works are published immediately in the Community Gallery and hung in their own 3D rooms by the same engine as the museum collection. Members edit or delete their own works from *My artworks*; visitors can report inappropriate content.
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
| Database | Postgres via `@neondatabase/serverless` (Neon on the Vercel Marketplace); [PGlite](https://pglite.dev) locally |
| File storage | Private Vercel Blob store for uploaded images |
| Image processing | sharp |
| Tests | Vitest |

## Getting started

Requires **Node.js 20+**.

```bash
npm install
npm run dev        # http://localhost:3000
```

In development nothing external is needed: accounts and uploads use an embedded Postgres (PGlite) in `.data/pglite`, and contact and newsletter submissions go to `.data/submissions.json` (both git-ignored). Local development never touches production data.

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
| `BLOB_READ_WRITE_TOKEN` | In production | Private Vercel Blob store for uploaded artwork images (set automatically when the store is connected to the project). |
| `IP_HASH_SALT` | Recommended | Salt for the hashed IPs stored for abuse prevention. |
| `RESEND_API_KEY`, `CONTACT_INBOX`, `CONTACT_FROM` | Optional | Email a notification for each new contact message via [Resend](https://resend.com). |

## API

| Endpoint | Description |
| --- | --- |
| `POST /api/contact` | `{ topic, name, email, message, artworkId? }` → stores a message. `201` on success, `422` with per-field errors, `429` when rate-limited. |
| `POST /api/newsletter` | `{ email }` → subscribes (idempotent: repeat sign-ups return `200`). |
| `POST /api/auth/sign-up`, `/sign-in`, `/sign-out` · `GET /api/auth/session` | Accounts and sessions. |
| `PATCH /api/account` · `DELETE /api/account` · `POST /api/account/password` | Edit profile, delete account (password required), change password. |
| `POST /api/community/artworks` · `PATCH`/`DELETE /api/community/artworks/:id` | Upload and publish (multipart, image required), edit (image optional) or delete your own artwork. |
| `POST /api/community/artworks/:id/report` | `{ reason, details? }` — report a published work. Open to all visitors; each visitor counts once per work. |
| `GET /api/community/images/:id/:variant` | Streams an image from private storage; images of hidden works only to their owner. |
| `GET /api/health` | Reports whether storage is reachable: `{ ok, storage: "postgres" \| "file" \| "unconfigured" }`. |

All state-changing endpoints reject cross-site origins, validate input with shared Zod schemas, rate-limit per client, and never echo internal errors.

## Members, uploads and reports

**Pages:** `/sign-up`, `/sign-in`, `/account` (profile, password, delete account), `/my-artworks` (dashboard with publication status), `/my-artworks/new`, `/my-artworks/:id/edit`, `/community` (Community Gallery), `/community/:id`, `/community/walk` (3D).

**Workflow:** a member uploads a work and confirms they own it or have permission to publish it → it is published straight away in the Community Gallery and its 3D rooms → the member can edit or delete it at any time.

**Reports:** any visitor can report a published work from its page (copyright, offensive, spam or other). Each visitor — a member account, or a hashed IP address for guests — counts once per work. When three different visitors (`REPORT_HIDE_THRESHOLD`) have reported a work it is hidden automatically: it leaves the public gallery and 3D rooms, stays visible to its owner (marked *Hidden after reports*), and the owner is invited to get in touch. Reports are stored in the `artwork_reports` table.

**Security**
- Passwords hashed with scrypt and a per-user salt; login responses and timing don't reveal which emails have accounts.
- Sessions are random 256-bit tokens in an HttpOnly, Secure, SameSite=Lax cookie (`__Host-` prefixed in production); only a SHA-256 hash is stored. Changing the password signs out other devices.
- Every state-changing request checks the Origin header; auth, sign-up, upload and report endpoints are rate-limited.
- Authorization is enforced on the server: only owners can edit or delete their works, and images of hidden works return `404` to everyone else.
- Uploads: JPEG, PNG or WebP only, checked by file signature and decoding (not by name); max 4 MB; at least 400 px; decompression-bomb limit; every image is re-encoded, which strips metadata such as GPS location. Limits of 30 artworks per member and 10 uploads a day.
- Images live in a **private** Blob store and are streamed through the app, so images of hidden works cannot be reached by link.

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
    │   ├── community/        # Artwork form, cards, grid, report dialog, 3D walk
    │   ├── account/          # Sign-in/up and profile forms
    │   ├── home/  artists/  artworks/  contact/  forms/  layout/  ui/
    └── lib/
        ├── data/             # Collection data (museum.generated.json + curation)
        ├── server/           # Auth, database, object storage, community service, API helpers
        ├── accounts.ts       # Account & artwork validation shared by client and server
        ├── community-shared.ts # Community types and 3D exhibition mapping
        ├── forms.ts          # Zod schemas shared by client and server
        ├── filters.ts        # Gallery filtering & sorting
        └── types.ts
```

## Image sources and licensing

All 25 artworks come from the [Art Institute of Chicago's open access collection](https://www.artic.edu/open-access) via its public API:

- **Images and metadata:** public domain, released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
- **Museum descriptions:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), attributed on each artwork page. Five works without a published description carry a short note written by Artora and labelled as such.
- **Artist biographies** are written for Artora; birth and death dates come from the museum's records.

Exhibitions, the studio address and the team on the About page are illustrative. Community artworks belong to the members who submit them; each confirms they hold the rights to publish their work.
