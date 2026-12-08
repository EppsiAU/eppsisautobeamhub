import { pgTable, serial, text, timestamp, integer, index, date, jsonb, unique, boolean } from 'drizzle-orm/pg-core'

// Accounts are username + password only — no email. Usernames are stored lowercased
// so uniqueness is case-insensitive; display names are free text shown on the site.
export const users = pgTable('users', {
  id: serial().primaryKey(),
  username: text().notNull().unique(),
  displayName: text('display_name').notNull(),
  passwordHash: text('password_hash').notNull(),
  // 'admin' can create/manage events and accounts; everyone else is 'user'.
  role: text().notNull().default('user'),
  /** Lowercase flag code from src/lib/countries.ts (ISO 3166-1 alpha-2, or a UK home nation). Optional. */
  nationality: text(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// The cookie holds a random token; only its SHA-256 is stored here, so a leaked
// table can't be replayed as live sessions.
export const sessions = pgTable(
  'sessions',
  {
    id: text().primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('sessions_user_id_idx').on(t.userId)],
)

export type User = typeof users.$inferSelect

// Events are created and edited by admins. Dates are plain calendar dates (no time zone).
export const events = pgTable('events', {
  id: serial().primaryKey(),
  slug: text().notNull().unique(),
  name: text().notNull(),
  series: text().notNull().default(''),
  discipline: text().notNull(),
  className: text('class_name').notNull().default(''),
  status: text().notNull().default('upcoming'),
  startDate: date('start_date', { mode: 'string' }).notNull(),
  endDate: date('end_date', { mode: 'string' }).notNull(),
  regOpens: date('reg_opens', { mode: 'string' }).notNull(),
  regCloses: date('reg_closes', { mode: 'string' }).notNull(),
  submissionDeadline: date('submission_deadline', { mode: 'string' }).notNull(),
  maxEntries: integer('max_entries').notNull(),
  rulesetId: text('ruleset_id').notNull(),
  venueSummary: text('venue_summary').notNull().default(''),
  image: text().notNull(),
  blurb: text().notNull().default(''),
  /** Paragraphs separated by blank lines. */
  description: text().notNull().default(''),
  organisers: jsonb().$type<string[]>().notNull().default([]),
  /** Multiplies the standard points table (2 = double points, e.g. endurance). */
  pointsMultiplier: integer('points_multiplier').notNull().default(1),
  createdBy: integer('created_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const rounds = pgTable(
  'rounds',
  {
    id: serial().primaryKey(),
    eventId: integer('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    round: integer().notNull(),
    name: text().notNull(),
    venue: text().notNull().default(''),
    date: date({ mode: 'string' }).notNull(),
    laps: integer(),
    /** 'scheduled' | 'completed' — the next round of a live event is derived. */
    status: text().notNull().default('scheduled'),
    /** Results are only shown publicly once published; until then they are a draft for admins. */
    resultsPublished: boolean('results_published').notNull().default(false),
  },
  (t) => [unique('rounds_event_round_key').on(t.eventId, t.round)],
)

// One classified (or retired) driver in a round. Rows are replaced wholesale when an admin saves the round.
export const roundResults = pgTable(
  'round_results',
  {
    id: serial().primaryKey(),
    roundId: integer('round_id')
      .notNull()
      .references(() => rounds.id, { onDelete: 'cascade' }),
    /** Finishing order, 1-based. Retirements and disqualifications sit after every finisher. */
    position: integer().notNull(),
    /** Linked account, if the driver has one. The name below is kept as a fallback. */
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    driverName: text('driver_name').notNull(),
    /** Flag code for drivers without an account (accounts use their own nationality). */
    nationality: text(),
    team: text().notNull().default(''),
    car: text().notNull().default(''),
    /** 'finished' | 'dnf' | 'dsq' */
    status: text().notNull().default('finished'),
    /** Winner: total race time. Everyone else: gap to the winner. Milliseconds. */
    timeMs: integer('time_ms'),
    /** Finishers a lap or more behind the winner. */
    lapsDown: integer('laps_down').notNull().default(0),
    /** Set only on the driver who set the round's fastest lap. */
    fastestLapMs: integer('fastest_lap_ms'),
  },
  (t) => [unique('round_results_round_position_key').on(t.roundId, t.position), index('round_results_user_id_idx').on(t.userId)],
)

// Technical rulesets. The id is a readable slug, referenced by events.ruleset_id.
export const rulesets = pgTable('rulesets', {
  id: text().primaryKey(),
  name: text().notNull(),
  version: text().notNull(),
  summary: text().notNull().default(''),
  maxHpPerTonne: integer('max_hp_per_tonne').notNull(),
  minWeightKg: integer('min_weight_kg').notNull(),
  maxDisplacementCc: integer('max_displacement_cc').notNull(),
  tyreFrontBaseMm: integer('tyre_front_base_mm').notNull(),
  tyreRearBaseMm: integer('tyre_rear_base_mm').notNull(),
  tyreRefWeightKg: integer('tyre_ref_weight_kg').notNull(),
  tyrePerHundredKgMm: integer('tyre_per_hundred_kg_mm').notNull(),
  tyreMaxMm: integer('tyre_max_mm').notNull(),
  modelYearMin: integer('model_year_min').notNull(),
  modelYearMax: integer('model_year_max').notNull(),
  drivetrains: jsonb().$type<string[]>().notNull().default([]),
  aspirations: jsonb().$type<string[]>().notNull().default([]),
  fuels: jsonb().$type<string[]>().notNull().default([]),
  maxQualityPoints: integer('max_quality_points').notNull(),
  maxPrice: integer('max_price').notNull(),
  gameVersion: text('game_version').notNull().default(''),
  /** Construction/drivetrain/tyre/brake/aero restrictions. Missing keys read as defaults (src/lib/tech.ts). */
  tech: jsonb().$type<Record<string, unknown>>().notNull().default({}),
  /** Newest first. */
  history: jsonb().$type<{ version: string; date: string; note: string }[]>().notNull().default([]),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export type EventRow = typeof events.$inferSelect
export type RoundRow = typeof rounds.$inferSelect
export type RoundResultRow = typeof roundResults.$inferSelect
export type RulesetRow = typeof rulesets.$inferSelect
