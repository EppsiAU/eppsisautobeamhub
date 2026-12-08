# Eppsi's Autobeam Hub roadmap

Eppsi's Autobeam Hub is one website where competitors find everything about Automation × BeamNG.drive events, manage their participation and follow results, and where organisers run whole competitions without spreadsheets.

The work is staged so each milestone ships something usable on its own. Milestone 1 is the public product surface running on stubbed data; later milestones replace the stubs with real persistence and add accounts and organiser tooling.

## 1. Public product surface — done
- Homepage: next round countdown, in-progress championship with live standings, upcoming events, recently completed podiums, announcements, Discord and tools shortcuts.
- Event directory with status/discipline filters and search.
- Event pages: overview, schedule, latest classification, regulation summary and version history, entry list, registration panel, document list.
- Results & leaderboards: per-event driver/team standings, per-round race results, all-time driver and team rankings.
- Calculators: max horsepower, max tyre width, power-to-weight and full vehicle eligibility check, driven by rulesets.
- All data comes from `src/lib/fixtures.ts`.

## 2. Data model on Netlify Database — partly done
- Done: `users.role`, `events`, `rounds`, `round_results`, `rulesets` tables; public pages read from the database. All sample fixture data (events, drivers, teams, results, announcements) was removed at the owner's request, so there is nothing to seed.
- Drizzle schema in `db/schema.ts`: `rulesets` + `ruleset_versions`, `events`, `rounds`, `round_results`, `drivers`, `teams`, `team_members`, `announcements`, `documents`, `event_entries`.
- Seed script that loads the current fixtures.
- Swap `src/lib/fixtures.ts` exports for server-side queries (React Server Components / route handlers). Keep standings and ranking calculations in `src/lib` so they run on query results.

## 3. Remaining public screens
- Technical regulations library: public ruleset pages (rulesets and version history are already in the database), event-specific overrides, downloadable PDFs.
- Driver directory and driver profiles (team, history, results).
- Done: team directory (`/teams`) and team profiles (description, base country, members, results by event, entries). Logos still to come.
- Documents & announcements hub: central repository filtered by event and type, official announcements archive, Discord links.

## 4. User accounts (username + password on Netlify Database)
- Registration and login — done: `/sign-up`, `/sign-in`, `/account`, sign-out. No email or Discord by design, so there is no self-service password recovery; an admin reset can come with milestone 9.
- Done: users edit their display name and nationality on `/account`; flags show on leaderboards and entry lists.
- Link an account to a driver profile; remaining profile fields (number, bio).
- Header "Sign in" becomes live — done.

## 5. Event registration — done
- Done: register from the event page while registration is open (car, team or privateer, notes); entries are reviewed by the event's organiser (pending → approved / rejected with a note).
- Done: "My entries" screen (`/my-entries`) to see status and withdraw; change car/team on the event page while the window is open; capacity and window enforcement.
- Later: waiting list when full, race numbers, automatic opening by date.

## 6. Vehicle submissions (Netlify Blobs)
- Direct upload of Automation/BeamNG export files to a private Blobs store, or an external download link.
- Revision history per entry; status: submitted → under review → approved / changes requested / rejected.
- Pre-submission eligibility check reusing the calculators.

## 7. Team management — mostly done
- Done: team leaders (role) create teams and edit name/country/description; invite by username, accept/decline, leave, remove members, hand over leadership, delete.
- Still to do: team logos (Blobs), invite links.

## 8. Organiser dashboard
- Done: admins create, edit and delete events and their round schedules at `/admin` (double-points toggle for scoring), with built-in or uploaded header images (Blobs).
- Done: manage registrations per event at `/admin/events/[id]/entries` (approve, reject with note, back to pending, remove).
- Approve or reject vehicle submissions with notes.
- Publish announcements; upload documents.
- Done: enter results manually per round at `/admin/events/[id]/results` (accounts or typed names, team, car, time/gap, DNF/DSQ, fastest lap) and publish them (draft → published).
- Done: create, edit, duplicate and delete rulesets at `/admin/rulesets`; changing the version publishes a new revision with a change note.
- Done: detailed technical rules per ruleset (body/chassis/panel materials, engine placement, drive type and AWD power split, gearbox and max gears, differentials, suspension per axle, tyre compounds, specific max tyre spec, rim materials, brakes per axle, aero score or frontal area/downforce limits, max power, price cap and required traction aids), shown on event pages and checked by the eligibility calculator.

## 9. Administration & security
- Done: `admin` vs `user` role on `users`, admin account management at `/admin/users` (create accounts, promote/demote, reset passwords).
- Done: organiser role (creates events and manages only their own) and team leader role (can create a team).
- Still to do: steward role, handing an event to another organiser.
- Activity log of every organiser action.
- Private Blob storage for vehicles and restricted documents, served through authorised server routes.

## 10. Polish
- Discord webhook for new announcements and published results.
- Social share images for events and results, site-wide search.
