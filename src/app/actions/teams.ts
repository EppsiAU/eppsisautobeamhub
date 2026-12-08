'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { and, count, eq, like, ne, or } from 'drizzle-orm'
import { db } from '../../../db'
import { teamInvites, teamMembers, teams, users } from '../../../db/schema'
import { requireUser } from '@/lib/auth'
import { canCreateTeam } from '@/lib/account-rules'
import { canManageTeam } from '@/lib/teams'
import { slugify } from '@/lib/event-rules'
import { parseTeamForm, TEAM_MAX_MEMBERS } from '@/lib/team-rules'
import type { FormState } from './admin'

const str = (form: FormData, key: string) => {
  const v = form.get(key)
  return typeof v === 'string' ? v : ''
}
const num = (form: FormData, key: string) => {
  const n = Number(str(form, key))
  return Number.isInteger(n) && n > 0 ? n : null
}

const refresh = () => revalidatePath('/', 'layout')

/** First free slug: `base`, `base-2`, `base-3`… ignoring the team being edited. */
async function uniqueSlug(name: string, ignoreId?: number) {
  const base = slugify(name) || 'team'
  const taken = await db
    .select({ slug: teams.slug })
    .from(teams)
    .where(and(or(eq(teams.slug, base), like(teams.slug, `${base}-%`)), ignoreId ? ne(teams.id, ignoreId) : undefined))
  const set = new Set(taken.map((t) => t.slug))
  if (!set.has(base)) return base
  for (let i = 2; ; i++) if (!set.has(`${base}-${i}`)) return `${base}-${i}`
}

/** Load a team the signed-in user may manage (its leader, or an admin). */
async function managedTeam(teamId: number | null, next: string) {
  const user = await requireUser(next)
  if (!teamId) return { user, team: null }
  const [team] = await db.select().from(teams).where(eq(teams.id, teamId)).limit(1)
  return { user, team: team && canManageTeam(user, team) ? team : null }
}

const isUniqueViolation = (e: unknown): boolean =>
  typeof e === 'object' && e !== null && ('code' in e ? e.code === '23505' : isUniqueViolation((e as { cause?: unknown }).cause))

export async function createTeam(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser('/teams/new')
  if (!canCreateTeam(user)) return { error: 'Only team leaders can create teams. Ask an admin for the team leader role.' }
  const parsed = parseTeamForm((k) => str(form, k))
  if (!parsed.value) return { error: parsed.error }

  const [member] = await db.select({ id: teamMembers.id }).from(teamMembers).where(eq(teamMembers.userId, user.id)).limit(1)
  if (member) return { error: 'You’re already in a team. Leave it (or delete it) before starting a new one.' }

  const slug = await uniqueSlug(parsed.value.name)
  let created: { slug: string } | undefined
  try {
    created = await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(teams)
        .values({ ...parsed.value!, slug, leaderId: user.id })
        .returning({ id: teams.id, slug: teams.slug })
      await tx.insert(teamMembers).values({ teamId: row.id, userId: user.id })
      // Joining a team makes any other invitations moot.
      await tx.delete(teamInvites).where(eq(teamInvites.userId, user.id))
      return row
    })
  } catch (e) {
    if (isUniqueViolation(e)) return { error: 'A team with that name already exists — pick another.' }
    throw e
  }
  refresh()
  redirect(`/teams/${created.slug}?created=1`)
}

export async function updateTeam(_prev: FormState, form: FormData): Promise<FormState> {
  const { team } = await managedTeam(num(form, 'teamId'), '/teams')
  if (!team) return { error: 'You can’t edit this team.' }
  const parsed = parseTeamForm((k) => str(form, k))
  if (!parsed.value) return { error: parsed.error }

  const slug = parsed.value.nameKey === team.nameKey ? team.slug : await uniqueSlug(parsed.value.name, team.id)
  try {
    await db
      .update(teams)
      .set({ ...parsed.value, slug, updatedAt: new Date() })
      .where(eq(teams.id, team.id))
  } catch (e) {
    if (isUniqueViolation(e)) return { error: 'A team with that name already exists — pick another.' }
    throw e
  }
  refresh()
  if (slug !== team.slug) redirect(`/teams/${slug}/manage?saved=1`)
  return { ok: 'Team details saved.' }
}

export async function deleteTeam(form: FormData) {
  const { team } = await managedTeam(num(form, 'teamId'), '/teams')
  // Members and invitations go with the team; event entries keep the team's name.
  if (team) await db.delete(teams).where(eq(teams.id, team.id))
  refresh()
  redirect('/teams?deleted=1')
}

export async function inviteMember(_prev: FormState, form: FormData): Promise<FormState> {
  const { user, team } = await managedTeam(num(form, 'teamId'), '/teams')
  if (!team) return { error: 'You can’t invite drivers to this team.' }
  const username = str(form, 'username').trim().replace(/^@/, '').toLowerCase()
  if (!username) return { error: 'Enter the driver’s username.' }

  const [target] = await db
    .select({ id: users.id, displayName: users.displayName })
    .from(users)
    .where(eq(users.username, username))
    .limit(1)
  if (!target) return { error: `There’s no account called @${username}.` }

  const [existing] = await db
    .select({ teamId: teamMembers.teamId })
    .from(teamMembers)
    .where(eq(teamMembers.userId, target.id))
    .limit(1)
  if (existing?.teamId === team.id) return { error: `${target.displayName} is already in the team.` }
  if (existing) return { error: `${target.displayName} is already in another team. They need to leave it first.` }

  const [{ n }] = await db.select({ n: count() }).from(teamMembers).where(eq(teamMembers.teamId, team.id))
  if (n >= TEAM_MAX_MEMBERS) return { error: `Teams can have up to ${TEAM_MAX_MEMBERS} members.` }

  const [invite] = await db
    .insert(teamInvites)
    .values({ teamId: team.id, userId: target.id, invitedBy: user.id })
    .onConflictDoNothing()
    .returning({ id: teamInvites.id })
  if (!invite) return { error: `${target.displayName} has already been invited.` }
  revalidatePath(`/teams/${team.slug}/manage`)
  return { ok: `Invited ${target.displayName} (@${username}). They can accept from their account page or the teams page.` }
}

export async function cancelInvite(form: FormData) {
  const { team } = await managedTeam(num(form, 'teamId'), '/teams')
  const inviteId = num(form, 'inviteId')
  if (team && inviteId) await db.delete(teamInvites).where(and(eq(teamInvites.id, inviteId), eq(teamInvites.teamId, team.id)))
  revalidatePath('/', 'layout')
}

/** Accept or decline an invitation sent to the signed-in user. */
export async function respondToInvite(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser('/account')
  const inviteId = num(form, 'inviteId')
  const accept = str(form, 'answer') === 'accept'
  const [invite] = inviteId
    ? await db
        .select({ id: teamInvites.id, teamId: teamInvites.teamId, slug: teams.slug, name: teams.name })
        .from(teamInvites)
        .innerJoin(teams, eq(teamInvites.teamId, teams.id))
        .where(and(eq(teamInvites.id, inviteId), eq(teamInvites.userId, user.id)))
        .limit(1)
    : []
  if (!invite) return { error: 'That invitation has been withdrawn.' }

  if (!accept) {
    await db.delete(teamInvites).where(eq(teamInvites.id, invite.id))
    refresh()
    return { ok: `Declined the invitation from ${invite.name}.` }
  }

  const [{ n }] = await db.select({ n: count() }).from(teamMembers).where(eq(teamMembers.teamId, invite.teamId))
  if (n >= TEAM_MAX_MEMBERS) return { error: `${invite.name} is full (${TEAM_MAX_MEMBERS} members).` }
  try {
    await db.transaction(async (tx) => {
      await tx.insert(teamMembers).values({ teamId: invite.teamId, userId: user.id })
      await tx.delete(teamInvites).where(eq(teamInvites.userId, user.id))
    })
  } catch (e) {
    if (isUniqueViolation(e)) return { error: 'You’re already in a team. Leave it before joining another.' }
    throw e
  }
  refresh()
  redirect(`/teams/${invite.slug}?joined=1`)
}

export async function leaveTeam(form: FormData) {
  const user = await requireUser('/teams')
  const teamId = num(form, 'teamId')
  if (teamId) {
    const [team] = await db.select({ leaderId: teams.leaderId, slug: teams.slug }).from(teams).where(eq(teams.id, teamId)).limit(1)
    // The leader hands the team over (or deletes it) instead of leaving.
    if (team?.leaderId === user.id) redirect(`/teams/${team.slug}/manage`)
    if (team) await db.delete(teamMembers).where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.userId, user.id)))
  }
  refresh()
  redirect('/teams?left=1')
}

export async function removeMember(form: FormData) {
  const { team } = await managedTeam(num(form, 'teamId'), '/teams')
  const userId = num(form, 'userId')
  if (team && userId && userId !== team.leaderId)
    await db.delete(teamMembers).where(and(eq(teamMembers.teamId, team.id), eq(teamMembers.userId, userId)))
  refresh()
}

/** Hand the team to another member. The new leader doesn't need the team leader role to run an existing team. */
export async function transferLeadership(form: FormData) {
  const { team } = await managedTeam(num(form, 'teamId'), '/teams')
  const userId = num(form, 'userId')
  if (!team || !userId) return
  const [member] = await db
    .select({ id: teamMembers.id })
    .from(teamMembers)
    .where(and(eq(teamMembers.teamId, team.id), eq(teamMembers.userId, userId)))
    .limit(1)
  if (member) await db.update(teams).set({ leaderId: userId, updatedAt: new Date() }).where(eq(teams.id, team.id))
  refresh()
  redirect(`/teams/${team.slug}?transferred=1`)
}
