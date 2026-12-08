# Auto-Beam

The competition hub for Auto-Beam — community events for cars designed in **Automation** and raced in **BeamNG.drive**. It replaces scattered spreadsheets, documents and Discord pins with one site for events, regulations, results and tools.

## What's live

- **Home**: next round countdown, in-progress championship standings, upcoming and recently completed events, announcements.
- **Events** (`/events`, `/events/[slug]`): filterable directory and full event pages (schedule, classification, regulations, entry list, registration info, documents).
- **Results** (`/results`): driver and team championship standings, per-round race results, all-time rankings.
- **Tools** (`/tools`): maximum horsepower, maximum tyre width, power-to-weight and vehicle eligibility check per ruleset.

Data is currently stubbed in `src/lib/fixtures.ts`.

## Tech

- Next.js 16 (App Router) + React 19, TypeScript
- Tailwind CSS v4
- Hosted on Netlify; images served through the Netlify Image CDN
- Planned: Netlify Database (Postgres + Drizzle), Netlify Blobs, Netlify Identity

## Run locally

```bash
npm install
netlify dev   # or: npm run dev
```

`netlify dev` is recommended so `/.netlify/images` URLs resolve locally.

## Roadmap

See [PLAN.md](./PLAN.md). Next up: moving the data model onto Netlify Database, then the regulations library, driver/team profiles, accounts, registration, vehicle submissions and the organiser dashboard.
