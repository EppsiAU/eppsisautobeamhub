# AGENTS.md

Eppsi's Autobeam Hub is a Next.js 16 App Router site on Netlify for running Automation × BeamNG.drive competitions. **Continue from [PLAN.md](./PLAN.md)** — the public surface, accounts, admin event management, race results and rulesets are done and live in the database; registration, driver/team profiles and announcements are still to come.

## Layout

- `src/app/` — routes: `/` (home), `/events`, `/events/[slug]`, `/results`, `/tools`, `not-found`, and admin-only `/admin` (events list), `/admin/events/new`, `/admin/events/[id]`, `/admin/events/[id]/results`, `/admin/rulesets` (+ `/new`, `/[id]`), `/admin/users`.
- `src/components/` — `SiteHeader`/`SiteFooter`, shared primitives in `ui.tsx` (StatusBadge, EventCard, PosCell, SectionHeading…), and the interactive client components `EventDirectory`, `ResultsBoard`, `Toolbox`, `RegisterButton`.
- `src/lib/fixtures.ts` — shared types, the empty `announcements` placeholder, option lists for rulesets (`ALL_DRIVETRAINS`…), and derived helpers (`driverStandings`, `teamStandings`, `careerRankings(events)`, `getDriver(event, id)`, `driverAcross`, `teamColor`). No sample data.
- `src/lib/events.ts` — server-side event queries (`listEvents`, `getEventBySlug`, `getEventForEdit`, `getEventResultsForEdit`) mapping `events` + `rounds` + published `round_results` onto the `CompEvent` shape (including `event.drivers`). Pages using them are `force-dynamic`.
- `src/lib/rulesets.ts` — ruleset queries (`listRulesets`, `getRulesetById`, `rulesetLabels`); `src/lib/ruleset-rules.ts` validates the admin ruleset form.
- `src/lib/tech.ts` — option lists and the `RulesetTech` shape for construction/drivetrain/tyre/brake/aero/aid rules (`ruleset.tech`), plus `normaliseTech` and `DEFAULT_TECH`.
- `src/lib/result-rules.ts` — results editor validation (`parseResultsPayload`) and time parsing (`parseDuration`, `parseGap`), shared by client and server.
- `src/lib/event-rules.ts` — shared event-form validation (`parseEventForm`), `slugify`, header image choices.
- Admin: server actions in `src/app/actions/admin.ts` (`saveEvent`, `deleteEvent`, `createAccount`, `setRole`, `resetPassword`), `results.ts` (`saveRoundResults`), `rulesets.ts` (`saveRuleset`, `deleteRuleset`); components in `src/components/admin/` (`EventForm`, `ResultsEditor`, `RulesetForm`…).
- `src/lib/regs.ts` — pure regulation maths (power cap, tyre width, power-to-weight, eligibility). Keep it pure so server and client can share it.
- `src/lib/format.ts` — date/time formatting (fixed `en-GB`, UTC to avoid hydration mismatches), `today()` and `daysUntil()` (server-rendered code only).
- `src/lib/img.ts` — `cdn()` builds Netlify Image CDN URLs; always use it for `/public/img/*` instead of linking originals.
- `db/schema.ts` + `db/index.ts` — Drizzle on Netlify Database (`drizzle-orm@beta`). Change the schema, then `npx drizzle-kit generate --name <verb_thing>`; migrations live in `netlify/database/migrations/` and are applied by the platform on deploy.
- Accounts: `src/lib/auth.ts` (sessions, `getCurrentUser()`, `safeNext()`), `src/lib/password.ts` (scrypt), `src/lib/account-rules.ts` (shared validation), server actions in `src/app/actions/auth.ts`, pages `/sign-in`, `/sign-up`, `/account`, and `GET /api/auth/me` for the header.

## Conventions

- Pages are server components; they read `searchParams` (a Promise in Next 16) and pass initial state into client components, which are keyed on those params so in-app links re-initialise them.
- Styling is Tailwind v4 with theme tokens in `src/app/globals.css` (`ink`, `pit`, `garage`, `line`, `paper`, `dust`, `smoke`, `signal`, `amber`, `green`, `red`). Fonts: Big Shoulders (display, uppercase), Instrument Sans (body), JetBrains Mono (data/labels). Square corners, no rounded cards.
- Points: `pointsSystem` per event (endurance doubles), +1 fastest lap inside top ten. DNF scores 0.
- Results (`round_results`) are stored in finishing order with `time_ms`: the winner's total race time, everyone else's gap to the winner (or `laps_down`). Status is `finished`/`dnf`/`dsq`; DNF and DSQ score 0 and always sort after finishers. The fastest-lap holder carries `fastest_lap_ms`.

## Non-obvious decisions

- Next.js was chosen per the product brief; backend work should use Next route handlers / server components calling Netlify Database and Blobs — not a separate Netlify Server.
- Accounts are deliberately **username + password only** (no email, no Discord, no Netlify Identity). Usernames are stored lowercased (case-insensitive unique), display names as typed, passwords as scrypt hashes. Sessions are a random token in an httpOnly `ab_session` cookie; only its SHA-256 is stored in `sessions`. Use `getCurrentUser()` to gate server code.
- The header learns the signed-in user from `/api/auth/me` on each navigation instead of reading cookies in the root layout, so public pages stay static.
- Event registration and document downloads are still inert until milestones 5–6. Entry counts show 0 until registration exists.
- Roles: `users.role` is `'admin'` or `'user'`. Gate server code with `requireAdmin()` (redirects signed-out visitors to sign-in, 404s for non-admins) — the admin layout, every admin page and every admin action call it. Admins can create accounts (admin or competitor), promote/demote others and reset passwords, but never change their own role or the owner account.
- The owner account `EppsiAdmin` (display name "Eppsi") is reserved at sign-up and bootstrapped from the `EPPSI_ADMIN_PASSWORD` env var: signing in with that password creates it as an admin if missing, and restores its admin role/password if they drifted (see `syncOwnerAccount` in `src/lib/auth.ts`). Never log or inline that value.
- Nationality (`users.nationality`) is an optional flag code from `src/lib/countries.ts` (ISO alpha-2 plus `gb-eng`/`gb-sct`/`gb-wls`/`gb-nir`). Render it with `<Flag code>` from `ui.tsx` (flag-icons SVGs, not emoji). Lucide also exports `Flag`, so alias one when both are needed. Users edit their display name and nationality on `/account` (`updateProfile`); admins can edit others' via `updateAccountDetails`.
- Uploaded event header images live in Netlify Blobs (`src/lib/event-images.ts`): `POST /api/admin/event-image` stores them (admin-only, format sniffed from bytes, 4 MB max), `/media/event-headers/[key]` serves them, and `cdn()` resizes them like the built-in images. Production writes to `event-headers`; previews and dev write to `event-headers-preview` but can read production's. An upload is deleted once no event uses it.
- Rounds are updated in place on every event save (the form sends each round's row id), so results stay attached when rounds are renamed or reordered; removed rounds are deleted with their results. Kept rounds are parked on negative `round` numbers mid-transaction to dodge the `(event_id, round)` unique constraint. Round status is `scheduled`/`completed`; the "next" round of an `In progress` event is derived.
- Round results are a draft until published (`rounds.results_published`); only published rounds reach public pages. Publishing marks the round completed. Saving a round replaces its result rows wholesale.
- A result driver is either a linked account (`user_id`; shown with the account's current display name and nationality) or a typed name with an optional flag. Driver ids in `CompEvent` are `u<userId>` or `n:<lowercased name>` so career rankings merge across events. Teams are free-text names on each result (team standings group them case-insensitively, colour from `teamColor`). The entry list on event pages shows classified drivers until registration exists.
- Rulesets live in the `rulesets` table (id is a readable slug referenced by `events.ruleset_id`, no FK). Everything beyond the original columns lives in the `tech` jsonb column, read through `normaliseTech` so missing keys fall back to `DEFAULT_TECH` (all options allowed, optional limits off) — add new rule settings there instead of new columns. Optional limits (price cap, max power, specific tyre spec, aero score, required traction aids) are toggles that keep their values while off; the form marks their inputs `inert` rather than `disabled` so values still submit. Max aero score replaces the separate frontal-area/downforce limits while on. Drive types are the Automation AWD variants ("AWD Viscous"…); use `isAwd()`. The five original rulesets were seeded by the `add_rulesets_and_results` migration. Changing a ruleset's version label publishes a new version and requires a change note (prepended to `history`); a ruleset used by any event can't be deleted.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
