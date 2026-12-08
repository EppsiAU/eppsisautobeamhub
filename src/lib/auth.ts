import { cache } from 'react'
import { cookies } from 'next/headers'
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { notFound, redirect } from 'next/navigation'
import { and, eq, gt, lt } from 'drizzle-orm'
import { db } from '../../db'
import { events, sessions, users } from '../../db/schema'
import { hashPassword, verifyPassword } from './password'
import { canManageEvent, isStaff, OWNER_DISPLAY_NAME, OWNER_USERNAME, toRole, type Role } from './account-rules'

export const SESSION_COOKIE = 'ab_session'
const SESSION_DAYS = 30

export type SessionUser = {
  id: number
  username: string
  displayName: string
  nationality: string | null
  role: Role
  createdAt: Date
}

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

export async function startSession(userId: number) {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000)
  await db.insert(sessions).values({ id: hashToken(token), userId, expiresAt })
  // Opportunistic cleanup so the table doesn't grow forever.
  await db.delete(sessions).where(and(eq(sessions.userId, userId), lt(sessions.expiresAt, new Date())))

  const jar = await cookies()
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  })
}

export async function endSession() {
  const jar = await cookies()
  const token = jar.get(SESSION_COOKIE)?.value
  if (token) await db.delete(sessions).where(eq(sessions.id, hashToken(token)))
  jar.delete(SESSION_COOKIE)
}

/** The signed-in user for this request, or null. Deduplicated per request. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return null
  const [row] = await db
    .select({
      id: users.id,
      username: users.username,
      displayName: users.displayName,
      nationality: users.nationality,
      role: users.role,
      createdAt: users.createdAt,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.id, hashToken(token)), gt(sessions.expiresAt, new Date())))
    .limit(1)
  return row ? { ...row, role: toRole(row.role) } : null
})

/** Only allow same-site relative redirects after auth, never `//evil.com` or absolute URLs. */
export function safeNext(next: unknown, fallback = '/account') {
  return typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\')
    ? next
    : fallback
}

export const isAdmin = (u: SessionUser | null): u is SessionUser => u?.role === 'admin'

/** Gate admin pages and actions. Signed-out visitors go to sign-in; non-admins get a 404. */
export async function requireAdmin(next = '/admin'): Promise<SessionUser> {
  const user = await getCurrentUser()
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(next)}`)
  if (!isAdmin(user)) notFound()
  return user
}

/** Gate race control (/admin): admins and organisers. Signed-out visitors go to sign-in; others get a 404. */
export async function requireStaff(next = '/admin'): Promise<SessionUser> {
  const user = await getCurrentUser()
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(next)}`)
  if (!isStaff(user)) notFound()
  return user
}

/** Signed-in user, or a redirect to sign-in. */
export async function requireUser(next = '/account'): Promise<SessionUser> {
  const user = await getCurrentUser()
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(next)}`)
  return user
}

/**
 * Gate one event's admin pages and actions: admins, or the organiser who created it.
 * Everyone else gets a 404 (so event ids don't leak), as does an event that doesn't exist.
 */
export async function requireEventManager(eventId: number, next = '/admin'): Promise<SessionUser> {
  const user = await requireStaff(next)
  if (!Number.isInteger(eventId) || eventId <= 0) notFound()
  const [row] = await db.select({ createdBy: events.createdBy }).from(events).where(eq(events.id, eventId)).limit(1)
  if (!row || !canManageEvent(user, row.createdBy)) notFound()
  return user
}

const sameSecret = (a: string, b: string) => {
  const x = createHash('sha256').update(a).digest()
  const y = createHash('sha256').update(b).digest()
  return timingSafeEqual(x, y)
}

/**
 * The owner account (`EppsiAdmin`) is bootstrapped from the EPPSI_ADMIN_PASSWORD environment
 * variable: signing in with that password creates the account as an admin if it doesn't exist,
 * and restores its admin role and password if they've drifted. Called before the normal check.
 */
export async function syncOwnerAccount(username: string, password: string) {
  const secret = process.env.EPPSI_ADMIN_PASSWORD
  if (username !== OWNER_USERNAME || !secret || !sameSecret(password, secret)) return

  const [owner] = await db
    .select({ id: users.id, role: users.role, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.username, OWNER_USERNAME))
    .limit(1)

  if (!owner) {
    await db
      .insert(users)
      .values({
        username: OWNER_USERNAME,
        displayName: OWNER_DISPLAY_NAME,
        passwordHash: await hashPassword(password),
        role: 'admin',
      })
      .onConflictDoNothing({ target: users.username })
    return
  }
  if (owner.role !== 'admin' || !(await verifyPassword(password, owner.passwordHash))) {
    await db
      .update(users)
      .set({ role: 'admin', passwordHash: await hashPassword(password) })
      .where(eq(users.id, owner.id))
    // Anyone holding a session from before the password changed is signed out.
    await db.delete(sessions).where(eq(sessions.userId, owner.id))
  }
}
