# Artora — Virtual Art Gallery

**Step into art.** Artora is an immersive virtual art gallery. Walk through five curated rooms in real-time 3D, step up to a painting to study it up close, meet the artists, and explore exhibitions — all built around twenty-five public-domain masterpieces from the Art Institute of Chicago. Members can also share their own work in a **Community Gallery**; every published work is hung automatically in the Virtual Gallery too, in rooms that follow the museum's.

## Highlights

- **3D exhibition** — a first-person gallery built with Three.js and React Three Fiber: five connected rooms with doorways, skylights, benches, wall texts and museum labels.
  - **Desktop:** WASD / arrow keys to walk (Shift to hurry), mouse look with pointer lock (or drag to look).
  - **Mobile:** an on-screen joystick to walk and drag to look.
  - **Inspect & zoom:** click a painting to glide up to it; scroll, the zoom buttons or `+`/`−` to zoom (up to 4×) and drag to pan. A sharper image is swapped in while you look.
  - **Dynamic lighting:** spotlights that follow you from room to room and fade up as you enter, plus *Gallery*, *Daylight* and *Evening* presets.
  - **Smooth room transitions:** walk through doorways or jump to any room from the floor plan (or keys `1`–`9`) with a fade.
  - **Fullscreen mode**, collision with walls and benches, true-scale hanging, and a live mini-map.
  - **Resilient:** WebGL detection, an error boundary, and recovery from lost graphics contexts all fall back to the 2D gallery.
- **2D walkthrough & index** — an accessible, lightweight alternative with filters (room, artist, medium, period), search, sorting and a keyboard-friendly lightbox.
- **One gallery, four views** — *All Artworks* (the default), *Museum Collection*, *Community Artworks* and *My Collection* filter both the 3D exhibition and the 2D walkthrough and index.
- **Real collection** — every work is public domain (CC0) with full attribution: museum credit line, reference number and a link to the object record. Museum descriptions (CC BY 4.0) are credited on each page.
- **Members & Community Gallery** — sign up, manage a profile, and upload artwork with a live framed preview. Works are published immediately in the Community Gallery and hung in their own 3D rooms by the same engine as the museum collection. Members edit or delete their own works from *My artworks*; visitors can report inappropriate content.
- **My Collection — your personal art gallery** — members save any museum or community work with the heart on its card, page, lightbox or 3D label. *My Collection* gathers them with search, filters and sorting, and **Enter My Gallery** hangs them in a private 3D exhibition that re-hangs itself whenever a work is saved or removed.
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
| `GET /api/favorites` · `POST`/`DELETE /api/favorites` | `{ ref }` — list, save or remove works in the signed-in member's own collection. `ref` is a museum slug (`the-bedroom`) or `community-<id>`. Saving twice or removing twice is harmless. |
| `GET /api/community/images/:id/:variant` | Streams an image from private storage; images of hidden works only to their owner. |
| `GET /api/health` | Reports whether storage is reachable: `{ ok, storage: "postgres" \| "file" \| "unconfigured" }`. |

All state-changing endpoints reject cross-site origins, validate input with shared Zod schemas, rate-limit per client, and never echo internal errors.

## Members, uploads and reports

**Pages:** `/sign-up`, `/sign-in`, `/account` (profile, password, delete account), `/my-artworks` (dashboard with publication status), `/my-artworks/new`, `/my-artworks/:id/edit`, `/community` (Community Gallery), `/community/:id`, `/community/walk` (3D).

**Workflow:** a member uploads a work and confirms they own it or have permission to publish it → it is published straight away in the Community Gallery and its 3D rooms → the member can edit or delete it at any time.

**Reports:** any visitor can report a published work from its page (copyright, offensive, spam or other). Each visitor — a member account, or a hashed IP address for guests — counts once per work. When three different visitors (`REPORT_HIDE_THRESHOLD`) have reported a work it is hidden automatically: it leaves the public gallery and 3D rooms, stays visible to its owner (marked *Hidden after reports*), and the owner is invited to get in touch. Reports are stored in the `artwork_reports` table.

## Community works in the Virtual Gallery

The `/gallery` page reads published community works on each request (the page shell stays prerendered and the gallery streams in), so a new upload is on the walls straight away — no approval or redeploy — and a work that is deleted or hidden after reports disappears from every public gallery on the next visit. If the community list can't be loaded, the museum rooms still open.

- **Rooms:** the five museum rooms keep their works, walls and order; community rooms follow through a doorway from Room V (*Community*, *Community II*, …), five works per room, newest first, with a new room added for every five works. The only change to the museum rooms is that doorway: Room V's back-wall painting now hangs on the solid stretch of wall beside it.
- **Filters:** `?source=all|museum|community|mine` (also chosen with the buttons above the gallery). *My Collection* hangs the visitor's saved works from both collections and asks visitors who are not signed in to sign in.
- **No duplicates or copies:** each work appears once (by id), and community works are shown from their existing stored images through the image API — nothing is copied.
- **Performance:** only the paintings within two rooms of the visitor are built (textures load for the nearest rooms only), and the floor plan scales down so long exhibitions still fit. The gallery shows up to 200 published community works, the same limit as the Community Gallery page.

## My Collection

**Pages:** `/my-collection` (saved works with search, source and type filters, sorting, removal with undo) and `/my-collection/walk` (the personal 3D gallery). Both are in the account menu and need a signed-in member; visitors who press a heart are invited to sign in or create an account and come back to the same page.

**Saving:** every heart on the site (cards, artwork pages, the 2D lightbox and the 3D label panel) shares one client-side store, so a work's saved state changes everywhere at once — in other open tabs too, through a `BroadcastChannel`. Changes are optimistic and roll back if the server refuses them.

**Personal 3D gallery:** the same engine as the museum and Community rooms. Works are hung most-recently-saved first, up to five per room (one per gallery spotlight), and shared out evenly across as many rooms as the collection needs (up to twenty — 100 works; larger collections show the most recent 100 and say so). The same rooms appear under *My Collection* in the Virtual Gallery. WASD, mouse and touch controls, inspection, lighting presets, the floor plan and fullscreen all work as in the main gallery. Saving or removing a work — even from inside the gallery — re-hangs the rooms.

**Privacy and data:** collections are private: every query is scoped to the signed-in member, and there is no public page or API for another member's collection. A favourite is only a pointer in the `favorites` table — no image is copied and ownership never changes. The table enforces one row per member and work (unique constraints, so double-clicks and concurrent requests can't duplicate), a check that each row points at exactly one work, and cascading deletes: removing a community work or an account removes its favourites. Community works that are hidden after reports never appear in a collection or personal gallery. Collections hold up to 1,000 works.

**Security**
- Passwords hashed with scrypt and a per-user salt; login responses and timing don't reveal which emails have accounts.
- Sessions are random 256-bit tokens in an HttpOnly, Secure, SameSite=Lax cookie (`__Host-` prefixed in production); only a SHA-256 hash is stored. Changing the password signs out other devices.
- Every state-changing request checks the Origin header; auth, sign-up, upload, report and My Collection endpoints are rate-limited.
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
    │   ├── favorites/        # Heart button, My Collection browser, personal 3D gallery
    │   ├── account/          # Sign-in/up and profile forms
    │   ├── home/  artists/  artworks/  contact/  forms/  layout/  ui/
    └── lib/
        ├── data/             # Collection data (museum.generated.json + curation)
        ├── server/           # Auth, database, object storage, community and collection services, API helpers
        ├── accounts.ts       # Account & artwork validation shared by client and server
        ├── community-shared.ts # Community types and 3D exhibition mapping
        ├── favorites-shared.ts # My Collection references, search/sort and personal exhibition
        ├── favorites-client.ts # Saved-state store shared by every heart button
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
