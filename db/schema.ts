import { pgTable, serial, text, timestamp, integer, index, date, jsonb, unique } from 'drizzle-orm/pg-core'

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
  },
  (t) => [unique('rounds_event_round_key').on(t.eventId, t.round)],
)

export type EventRow = typeof events.$inferSelect
export type RoundRow = typeof rounds.$inferSelect
