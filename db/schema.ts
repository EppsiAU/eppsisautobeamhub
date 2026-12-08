import { pgTable, serial, text, timestamp, integer, index, date, jsonb, unique, boolean } from 'drizzle-orm/pg-core'

// Accounts are username + password only — no email. Usernames are stored lowercased
// so uniqueness is case-insensitive; display names are free text shown on the site.
export const users = pgTable('users', {
  id: serial().primaryKey(),
  username: text().notNull().unique(),
  displayName: text('display_name').notNull(),
  passwordHash: text('password_hash').notNull(),
  // 'admin' runs everything; 'organiser' manages only the events they created; 'team_leader' can
  // create a team; everyone else is 'user' (see Role in src/lib/account-rules.ts).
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

// Teams are created by team leaders (or admins). The creator leads the team; leadership can be handed over.
export const teams = pgTable('teams', {
  id: serial().primaryKey(),
  slug: text().notNull().unique(),
  name: text().notNull(),
  /** Trimmed, lowercased name so team names are unique case-insensitively (and match result team names). */
  nameKey: text('name_key').notNull().unique(),
  /** Optional flag code from src/lib/countries.ts. */
  nationality: text(),
  description: text().notNull().default(''),
  leaderId: integer('leader_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

// A driver belongs to at most one team at a time (unique user_id). The leader is a member too.
export const teamMembers = pgTable(
  'team_members',
  {
    id: serial().primaryKey(),
    teamId: integer('team_id')
      .notNull()
      .references(() => teams.id, { onDelete: 'cascade' }),
    userId: integer('user_id')
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: 'cascade' }),
    joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('team_members_team_id_idx').on(t.teamId)],
)

// Leaders invite drivers by username; the driver accepts or declines from their account.
export const teamInvites = pgTable(
  'team_invites',
  {
    id: serial().primaryKey(),
    teamId: integer('team_id')
      .notNull()
      .references(() => teams.id, { onDelete: 'cascade' }),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    invitedBy: integer('invited_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique('team_invites_team_user_key').on(t.teamId, t.userId), index('team_invites_user_id_idx').on(t.userId)],
)

// Online event registration: one entry per driver per event, reviewed by the event's organiser.
export const eventEntries = pgTable(
  'event_entries',
  {
    id: serial().primaryKey(),
    eventId: integer('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** The team the driver entered for (null = privateer). The name is kept if the team is deleted. */
    teamId: integer('team_id').references(() => teams.id, { onDelete: 'set null' }),
    teamName: text('team_name').notNull().default(''),
    car: text().notNull(),
    notes: text().notNull().default(''),
    /** 'pending' | 'approved' | 'rejected'. Pending and approved entries take up a place. */
    status: text().notNull().default('pending'),
    /** Organiser's note to the driver, e.g. why an entry was rejected. */
    reviewNote: text('review_note').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique('event_entries_event_user_key').on(t.eventId, t.userId), index('event_entries_user_id_idx').on(t.userId)],
)

// Official announcements, written by admins. Optionally tied to an event (shown on its page too).
export const announcements = pgTable(
  'announcements',
  {
    id: serial().primaryKey(),
    title: text().notNull(),
    /** Paragraphs separated by blank lines. */
    body: text().notNull(),
    /** One of ANNOUNCEMENT_TAGS in src/lib/announcement-rules.ts. */
    tag: text().notNull().default('General'),
    eventId: integer('event_id').references(() => events.id, { onDelete: 'set null' }),
    /** Pinned announcements sit above the rest on the home page and archive. */
    pinned: boolean().notNull().default(false),
    authorId: integer('author_id').references(() => users.id, { onDelete: 'set null' }),
    publishedAt: timestamp('published_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('announcements_event_id_idx').on(t.eventId)],
)

// Vehicle files (Automation .car exports or BeamNG .zip mods) a driver uploads for their entry.
// The bytes live in Netlify Blobs as fixed-size chunks `<blob_key>/<n>` (see src/lib/vehicle-files.ts),
// so large mods fit under the per-request size limit. Every upload is kept as a revision.
export const vehicleFiles = pgTable(
  'vehicle_files',
  {
    id: serial().primaryKey(),
    entryId: integer('entry_id')
      .notNull()
      .references(() => eventEntries.id, { onDelete: 'cascade' }),
    eventId: integer('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    fileName: text('file_name').notNull(),
    /** 'car' (Automation) | 'zip' (BeamNG) */
    kind: text().notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    chunkSize: integer('chunk_size').notNull(),
    chunkCount: integer('chunk_count').notNull(),
    /** Random prefix for this file's chunks in the Blobs store. */
    blobKey: text('blob_key').notNull().unique(),
    /** 'uploading' | 'submitted' | 'approved' | 'changes' | 'rejected' */
    status: text().notNull().default('uploading'),
    reviewNote: text('review_note').notNull().default(''),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('vehicle_files_entry_id_idx').on(t.entryId), index('vehicle_files_event_id_idx').on(t.eventId)],
)

export type EventRow = typeof events.$inferSelect
export type RoundRow = typeof rounds.$inferSelect
export type RoundResultRow = typeof roundResults.$inferSelect
export type RulesetRow = typeof rulesets.$inferSelect
export type TeamRow = typeof teams.$inferSelect
export type EventEntryRow = typeof eventEntries.$inferSelect
export type AnnouncementRow = typeof announcements.$inferSelect
export type VehicleFileRow = typeof vehicleFiles.$inferSelect
