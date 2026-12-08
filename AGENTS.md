# AGENTS.md

Eppsi's Autobeam Hub is a Next.js 16 App Router site on Netlify for running Automation × BeamNG.drive competitions. **Continue from [PLAN.md](./PLAN.md)** — the public surface, accounts and roles, event management, race results, rulesets, teams and online registration are done and live in the database; driver profiles, vehicle submissions and announcements are still to come.

## Layout

- `src/app/` — routes: `/` (home), `/events`, `/events/[slug]`, `/results`, `/tools`, `/teams`, `/teams/new`, `/teams/[slug]`, `/teams/[slug]/manage`, `/my-entries`, `not-found`, and race control (admins + organisers) `/admin` (events list), `/admin/events/new`, `/admin/events/[id]`, `/admin/events/[id]/results`, `/admin/events/[id]/entries`; admin-only `/admin/rulesets` (+ `/new`, `/[id]`), `/admin/users`.
- `src/components/` — `SiteHeader`/`SiteFooter`, shared primitives in `ui.tsx` (StatusBadge, EventCard, PosCell, SectionHeading…), `EntryStatusBadge`, `ConfirmButton` (submit with a confirm prompt), and the interactive client components `EventDirectory`, `ResultsBoard`, `Toolbox`, `EntryPanel` (event-page registration box); team forms/invite cards in `src/components/teams/`.
- `src/lib/fixtures.ts` — shared types, the empty `announcements` placeholder, option lists for rulesets (`ALL_DRIVETRAINS`…), and derived helpers (`driverStandings`, `teamStandings`, `careerRankings(events)`, `getDriver(event, id)`, `driverAcross`, `teamColor`). No sample data.
- `src/lib/events.ts` — server-side event queries (`listEvents`, `getEventBySlug`, `getEventForEdit`, `getEventResultsForEdit`) mapping `events` + `rounds` + published `round_results` + active `event_entries` onto the `CompEvent` shape (`event.drivers`, `event.entrants` = approved entries, `registration.entries`/`approved`, `ownerId`). Pages using them are `force-dynamic`.
- `src/lib/teams.ts` — team queries (`listTeams`, `getTeamBySlug`, `getMembership`, `invitesFor`, `teamNames`) and `canManageTeam`; `src/lib/team-rules.ts` validates the team form (`parseTeamForm`, `teamNameKey`).
- `src/lib/entries.ts` — registration queries (`activeEntriesFor`, `entriesForEvent`, `entryFor`, `entriesForUser`, `pendingCounts`); `src/lib/entry-rules.ts` holds `registrationState`, `canEditEntry`, `parseEntryForm` and entry statuses (shared by client and server).
- `src/lib/rulesets.ts` — ruleset queries (`listRulesets`, `getRulesetById`, `rulesetLabels`); `src/lib/ruleset-rules.ts` validates the admin ruleset form.
- `src/lib/tech.ts` — option lists and the `RulesetTech` shape for construction/drivetrain/tyre/brake/aero/aid rules (`ruleset.tech`), plus `normaliseTech` and `DEFAULT_TECH`.
- `src/lib/result-rules.ts` — results editor validation (`parseResultsPayload`) and time parsing (`parseDuration`, `parseGap`), shared by client and server.
- `src/lib/event-rules.ts` — shared event-form validation (`parseEventForm`), `slugify`, header image choices.
- Admin: server actions in `src/app/actions/admin.ts` (`saveEvent`, `deleteEvent`, `createAccount`, `setRole`, `resetPassword`), `results.ts` (`saveRoundResults`), `rulesets.ts` (`saveRuleset`, `deleteRuleset`); components in `src/components/admin/` (`EventForm`, `ResultsEditor`, `RulesetForm`…).
- Teams and registration actions: `src/app/actions/teams.ts` (`createTeam`, `updateTeam`, `deleteTeam`, `inviteMember`, `cancelInvite`, `respondToInvite`, `leaveTeam`, `removeMember`, `transferLeadership`) and `src/app/actions/entries.ts` (`registerForEvent`, `updateEntry`, `withdrawEntry`, `reviewEntry`, `removeEntry`).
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
- Online registration: one `event_entries` row per driver per event (`pending` → `approved`/`rejected`, reviewed on `/admin/events/[id]/entries`). New entries need status `registration` **and** today inside `reg_opens`–`reg_closes` **and** a free place; pending + approved entries take a place (checked under a `FOR UPDATE` lock on the event row). Drivers can change car/team while the window is open and withdraw (delete) until the event is completed; rejected entries stay so the driver sees the note and can't re-enter unless the organiser removes the entry. The public entry list shows approved entries plus anyone classified in published results. Entries store `team_id` plus a `team_name` snapshot (shown when the team is gone). Document downloads are still inert.
- Roles (`users.role`, see `Role`/`ROLE_LABEL` in `src/lib/account-rules.ts`): `admin` (everything), `organiser` (creates events and manages only events with `events.created_by` = them — schedule, entries, results, delete; no rulesets or accounts), `team_leader` (may create a team), `user` (competitor). Gates in `src/lib/auth.ts`: `requireAdmin()` for rulesets/accounts, `requireStaff()` for race control (admin layout, new event, `saveEvent`), `requireEventManager(eventId)` for every per-event page and action (404s for anyone else), `requireUser()` for signed-in pages. Use the pure `isStaff`/`canManageEvent`/`canCreateTeam` helpers for UI decisions. Admins can create accounts with any role and change others' roles, but never their own or the owner account.
- Teams: `teams` (unique case-insensitive `name_key`), `team_members` (unique `user_id` — one team per driver; the leader is a member), `team_invites`. `teams.leader_id` is the team-level leader (can be handed to any member, who needn't hold the team_leader role); `canManageTeam` = that leader or an admin. Drivers join only by accepting an invite (on `/account` or `/teams`). The leader can't leave — they hand over or delete the team. Team results are matched by name against free-text result teams (`teamNameKey`), so renaming a team doesn't carry earlier results over.
- The owner account `EppsiAdmin` (display name "Eppsi") is reserved at sign-up and bootstrapped from the `EPPSI_ADMIN_PASSWORD` env var: signing in with that password creates it as an admin if missing, and restores its admin role/password if they drifted (see `syncOwnerAccount` in `src/lib/auth.ts`). Never log or inline that value.
- Nationality (`users.nationality`) is an optional flag code from `src/lib/countries.ts` (ISO alpha-2 plus `gb-eng`/`gb-sct`/`gb-wls`/`gb-nir`). Render it with `<Flag code>` from `ui.tsx` (flag-icons SVGs, not emoji). Lucide also exports `Flag`, so alias one when both are needed. Users edit their display name and nationality on `/account` (`updateProfile`); admins can edit others' via `updateAccountDetails`.
- Built-in event header images are BeamNG.drive screenshots in `public/img/*.jpg` (`EVENT_IMAGES` in `src/lib/event-rules.ts`); the home hero uses `street-jump.jpg`. Uploaded event header images live in Netlify Blobs (`src/lib/event-images.ts`): `POST /api/admin/event-image` stores them (admins and organisers, format sniffed from bytes, 4 MB max), `/media/event-headers/[key]` serves them, and `cdn()` resizes them like the built-in images. Production writes to `event-headers`; previews and dev write to `event-headers-preview` but can read production's. An upload is deleted once no event uses it.
- Rounds are updated in place on every event save (the form sends each round's row id), so results stay attached when rounds are renamed or reordered; removed rounds are deleted with their results. Kept rounds are parked on negative `round` numbers mid-transaction to dodge the `(event_id, round)` unique constraint. Round status is `scheduled`/`completed`; the "next" round of an `In progress` event is derived.
- Round results are a draft until published (`rounds.results_published`); only published rounds reach public pages. Publishing marks the round completed. Saving a round replaces its result rows wholesale.
- A result driver is either a linked account (`user_id`; shown with the account's current display name and nationality) or a typed name with an optional flag. Driver ids in `CompEvent` are `u<userId>` or `n:<lowercased name>` so career rankings merge across events. Teams are free-text names on each result (team standings group them case-insensitively, colour from `teamColor`). The results editor can load a round's rows from the approved entry list.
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
