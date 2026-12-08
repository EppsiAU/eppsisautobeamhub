'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { db } from '../../../db'
import { users } from '../../../db/schema'
import { endSession, getCurrentUser, safeNext, startSession, syncOwnerAccount } from '@/lib/auth'
import { burnPasswordCheck, hashPassword, verifyPassword } from '@/lib/password'
import { checkDisplayName, checkNationality, checkPassword, checkUsername } from '@/lib/account-rules'

export type AuthState = {
  error?: string
  fields?: { username?: string; displayName?: string; nationality?: string }
}

export type ProfileState = { error?: string; ok?: string }

const str = (form: FormData, key: string) => {
  const v = form.get(key)
  return typeof v === 'string' ? v : ''
}

export async function signUp(_prev: AuthState, form: FormData): Promise<AuthState> {
  const rawUsername = str(form, 'username')
  const rawDisplay = str(form, 'displayName')
  const rawNationality = str(form, 'nationality')
  const fields = { username: rawUsername, displayName: rawDisplay, nationality: rawNationality }

  const username = checkUsername(rawUsername)
  if (username.error) return { error: username.error, fields }
  const displayName = checkDisplayName(rawDisplay)
  if (displayName.error) return { error: displayName.error, fields }
  const nationality = checkNationality(rawNationality)
  if (nationality.error) return { error: nationality.error, fields }
  const password = checkPassword(str(form, 'password'))
  if (password.error) return { error: password.error, fields }
  if (str(form, 'confirm') !== password.value) return { error: 'Passwords don’t match.', fields }

  const [created] = await db
    .insert(users)
    .values({
      username: username.value!,
      displayName: displayName.value!,
      nationality: nationality.value,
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

/** Signed-in users edit their own display name and nationality. Usernames never change. */
export async function updateProfile(_prev: ProfileState, form: FormData): Promise<ProfileState> {
  const user = await getCurrentUser()
  if (!user) redirect('/sign-in?next=/account')
  const displayName = checkDisplayName(str(form, 'displayName'))
  if (displayName.error) return { error: displayName.error }
  const nationality = checkNationality(str(form, 'nationality'))
  if (nationality.error) return { error: nationality.error }

  await db
    .update(users)
    .set({ displayName: displayName.value!, nationality: nationality.value })
    .where(eq(users.id, user.id))
  // Names and flags appear across the site (entry lists, results, admin), so refresh everything.
  revalidatePath('/', 'layout')
  return { ok: 'Profile saved.' }
}

export async function signOut() {
  await endSession()
  redirect('/')
}
