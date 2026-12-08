import { isCountryCode } from './countries'

// Shared by the server actions and the forms (for input hints), so keep it free of server imports.
export const USERNAME_MIN = 3
export const USERNAME_MAX = 24
export const USERNAME_PATTERN = '[A-Za-z0-9_\\-]+'
export const DISPLAY_MAX = 40
export const PASSWORD_MIN = 8
export const PASSWORD_MAX = 128

/** The site owner's admin account. Reserved: nobody can sign up with it; its password comes from EPPSI_ADMIN_PASSWORD. */
export const OWNER_USERNAME = 'eppsiadmin'
export const OWNER_DISPLAY_NAME = 'Eppsi'

/**
 * - admin: everything (all events, rulesets, accounts and teams).
 * - organiser: creates events and manages only the events they created (schedule, results, entries).
 * - team_leader: can create a team (and then runs it).
 * - user: a competitor — registers for events and joins teams by invite.
 */
export type Role = 'admin' | 'organiser' | 'team_leader' | 'user'
export const ROLES: Role[] = ['user', 'team_leader', 'organiser', 'admin']

export const ROLE_LABEL: Record<Role, string> = {
  admin: 'Admin',
  organiser: 'Organiser',
  team_leader: 'Team leader',
  user: 'Competitor',
}

export const ROLE_HINT: Record<Role, string> = {
  admin: 'Manages every event, ruleset, account and team',
  organiser: 'Creates events and manages only their own',
  team_leader: 'Can create and run a team',
  user: 'Registers for events and joins teams',
}

export const toRole = (raw: unknown): Role => (ROLES.includes(raw as Role) ? (raw as Role) : 'user')

type HasRole = { role: Role } | null | undefined
/** Admins and organisers can open race control (/admin). */
export const isStaff = (u: HasRole) => u?.role === 'admin' || u?.role === 'organiser'
export const canCreateTeam = (u: HasRole) => u?.role === 'admin' || u?.role === 'team_leader'
/** Admins manage every event; organisers only the ones they created. */
export const canManageEvent = (u: ({ id: number } & { role: Role }) | null | undefined, ownerId: number | null) =>
  u?.role === 'admin' || (u?.role === 'organiser' && ownerId !== null && ownerId === u.id)

export function checkUsername(raw: string) {
  const u = raw.trim().toLowerCase()
  if (u.length < USERNAME_MIN || u.length > USERNAME_MAX)
    return { error: `Username must be ${USERNAME_MIN}–${USERNAME_MAX} characters.` }
  if (!/^[a-z0-9_-]+$/.test(u)) return { error: 'Username can only use letters, numbers, - and _.' }
  if (u === OWNER_USERNAME) return { error: 'That username is reserved — try another.' }
  return { value: u }
}

export function checkDisplayName(raw: string) {
  const d = raw.trim().replace(/\s+/g, ' ')
  if (!d) return { error: 'Enter a display name.' }
  if (d.length > DISPLAY_MAX) return { error: `Display name must be ${DISPLAY_MAX} characters or fewer.` }
  return { value: d }
}

export function checkPassword(pw: string) {
  if (pw.length < PASSWORD_MIN) return { error: `Password must be at least ${PASSWORD_MIN} characters.` }
  if (pw.length > PASSWORD_MAX) return { error: `Password must be ${PASSWORD_MAX} characters or fewer.` }
  return { value: pw }
}

/** Nationality is optional: an empty value clears it, anything else must be a known flag code. */
export function checkNationality(raw: string) {
  const n = raw.trim().toLowerCase()
  if (!n) return { value: null }
  if (!isCountryCode(n)) return { error: 'Pick a nationality from the list.' }
  return { value: n }
}
