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

export type Role = 'admin' | 'user'
export const ROLES: Role[] = ['user', 'admin']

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
