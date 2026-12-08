import { pgTable, serial, text, timestamp, integer, index } from 'drizzle-orm/pg-core'

// Accounts are username + password only — no email. Usernames are stored lowercased
// so uniqueness is case-insensitive; display names are free text shown on the site.
export const users = pgTable('users', {
  id: serial().primaryKey(),
  username: text().notNull().unique(),
  displayName: text('display_name').notNull(),
  passwordHash: text('password_hash').notNull(),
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
