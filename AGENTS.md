# AGENTS.md

Auto-Beam is a Next.js 16 App Router site on Netlify for running Automation × BeamNG.drive competitions. **Continue from [PLAN.md](./PLAN.md)** — milestone 1 (public surface on stub data) is done; start at milestone 2.

## Layout

- `src/app/` — routes: `/` (home), `/events`, `/events/[slug]`, `/results`, `/tools`, `not-found`.
- `src/components/` — `SiteHeader`/`SiteFooter`, shared primitives in `ui.tsx` (StatusBadge, EventCard, PosCell, SectionHeading…), and the interactive client components `EventDirectory`, `ResultsBoard`, `Toolbox`, `RegisterButton`.
- `src/lib/fixtures.ts` — **all** stub data plus derived helpers (`driverStandings`, `teamStandings`, `careerRankings`, `carFor`). Shapes are designed to map onto DB tables.
- `src/lib/regs.ts` — pure regulation maths (power cap, tyre width, power-to-weight, eligibility). Keep it pure so server and client can share it.
- `src/lib/format.ts` — date/time formatting (fixed `en-GB`, UTC to avoid hydration mismatches) and `TODAY`, the pinned "current date" for stub data. Replace `TODAY` with the real date once data is live.
- `src/lib/img.ts` — `cdn()` builds Netlify Image CDN URLs; always use it for `/public/img/*` instead of linking originals.
- `db/schema.ts` + `db/index.ts` — Drizzle on Netlify Database (`drizzle-orm@beta`). Change the schema, then `npx drizzle-kit generate --name <verb_thing>`; migrations live in `netlify/database/migrations/` and are applied by the platform on deploy.
- Accounts: `src/lib/auth.ts` (sessions, `getCurrentUser()`, `safeNext()`), `src/lib/password.ts` (scrypt), `src/lib/account-rules.ts` (shared validation), server actions in `src/app/actions/auth.ts`, pages `/sign-in`, `/sign-up`, `/account`, and `GET /api/auth/me` for the header.

## Conventions

- Pages are server components; they read `searchParams` (a Promise in Next 16) and pass initial state into client components, which are keyed on those params so in-app links re-initialise them.
- Styling is Tailwind v4 with theme tokens in `src/app/globals.css` (`ink`, `pit`, `garage`, `line`, `paper`, `dust`, `smoke`, `signal`, `amber`, `green`, `red`). Fonts: Big Shoulders (display, uppercase), Instrument Sans (body), JetBrains Mono (data/labels). Square corners, no rounded cards.
- Points: `pointsSystem` per event (endurance doubles), +1 fastest lap inside top ten. DNF scores 0.
- Results store `[driverId, gap]` where the winner's value is total race time in seconds.

## Non-obvious decisions

- Next.js was chosen per the product brief; backend work should use Next route handlers / server components calling Netlify Database and Blobs — not a separate Netlify Server.
- Accounts are deliberately **username + password only** (no email, no Discord, no Netlify Identity). Usernames are stored lowercased (case-insensitive unique), display names as typed, passwords as scrypt hashes. Sessions are a random token in an httpOnly `ab_session` cookie; only its SHA-256 is stored in `sessions`. Use `getCurrentUser()` to gate server code.
- The header learns the signed-in user from `/api/auth/me` on each navigation instead of reading cookies in the root layout, so public pages stay static.
- Event registration and document downloads are still inert until milestones 5–6.
