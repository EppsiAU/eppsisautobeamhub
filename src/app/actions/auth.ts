'use server'

import { redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { db } from '../../../db'
import { users } from '../../../db/schema'
import { endSession, safeNext, startSession, syncOwnerAccount } from '@/lib/auth'
import { burnPasswordCheck, hashPassword, verifyPassword } from '@/lib/password'
import { checkDisplayName, checkPassword, checkUsername } from '@/lib/account-rules'

export type AuthState = {
  error?: string
  fields?: { username?: string; displayName?: string }
}

const str = (form: FormData, key: string) => {
  const v = form.get(key)
  return typeof v === 'string' ? v : ''
}

export async function signUp(_prev: AuthState, form: FormData): Promise<AuthState> {
  const rawUsername = str(form, 'username')
  const rawDisplay = str(form, 'displayName')
  const fields = { username: rawUsername, displayName: rawDisplay }

  const username = checkUsername(rawUsername)
  if (username.error) return { error: username.error, fields }
  const displayName = checkDisplayName(rawDisplay)
  if (displayName.error) return { error: displayName.error, fields }
  const password = checkPassword(str(form, 'password'))
  if (password.error) return { error: password.error, fields }
  if (str(form, 'confirm') !== password.value) return { error: 'Passwords don’t match.', fields }

  const [created] = await db
    .insert(users)
    .values({
      username: username.value!,
      displayName: displayName.value!,
      passwordHash: await hashPassword(password.value!),
    })
    .onConflictDoNothing({ target: users.username })
    .returning({ id: users.id })

  if (!created) return { error: 'That username is taken — try another.', fields }

  await startSession(created.id)
  redirect(safeNext(str(form, 'next')))
}

export async function signIn(_prev: AuthState, form: FormData): Promise<AuthState> {
  const rawUsername = str(form, 'username')
  const password = str(form, 'password')
  const fields = { username: rawUsername }
  const fail = { error: 'Username or password is incorrect.', fields }

  const username = rawUsername.trim().toLowerCase()
  if (!username || !password || password.length > 1024) return fail
  await syncOwnerAccount(username, password)

  const [user] = await db
    .select({ id: users.id, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.username, username))
    .limit(1)

  if (!user) {
    await burnPasswordCheck(password)
    return fail
  }
  if (!(await verifyPassword(password, user.passwordHash))) return fail

  await startSession(user.id)
  redirect(safeNext(str(form, 'next')))
}

export async function signOut() {
  await endSession()
  redirect('/')
}
