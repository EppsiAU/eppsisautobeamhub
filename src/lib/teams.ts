import { asc, count, desc, eq, inArray } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { db } from '../../db'
import { eventEntries, events, teamInvites, teamMembers, teams, users, type TeamRow } from '../../db/schema'
import type { Role } from './account-rules'

export type TeamPerson = { id: number; username: string; displayName: string; nationality: string | null }

export type TeamSummary = {
  id: number
  slug: string
  name: string
  nationality: string | null
  description: string
  leader: TeamPerson | null
  memberCount: number
  members: TeamPerson[]
}

const person = {
  id: users.id,
  username: users.username,
  displayName: users.displayName,
  nationality: users.nationality,
}

/** Admins manage every team; otherwise only its leader does. */
export const canManageTeam = (u: { id: number; role: Role } | null | undefined, team: Pick<TeamRow, 'leaderId'>) =>
  !!u && (u.role === 'admin' || team.leaderId === u.id)

export async function listTeams(): Promise<TeamSummary[]> {
  const rows = await db.select().from(teams).orderBy(asc(teams.name))
  if (!rows.length) return []
  const members = await db
    .select({ teamId: teamMembers.teamId, ...person })
    .from(teamMembers)
    .innerJoin(users, eq(teamMembers.userId, users.id))
    .where(inArray(teamMembers.teamId, rows.map((t) => t.id)))
    .orderBy(asc(teamMembers.joinedAt))
  return rows.map((t) => {
    const own = members.filter((m) => m.teamId === t.id).map(({ teamId: _, ...p }) => p)
    return {
      id: t.id,
      slug: t.slug,
      name: t.name,
      nationality: t.nationality,
      description: t.description,
      leader: own.find((m) => m.id === t.leaderId) ?? null,
      memberCount: own.length,
      members: own,
    }
  })
}

export async function getTeamBySlug(slug: string) {
  const [team] = await db.select().from(teams).where(eq(teams.slug, slug)).limit(1)
  if (!team) return undefined
  const inviter = alias(users, 'inviter')
  const [members, invites, entries] = await Promise.all([
    db
      .select({ ...person, joinedAt: teamMembers.joinedAt })
      .from(teamMembers)
      .innerJoin(users, eq(teamMembers.userId, users.id))
      .where(eq(teamMembers.teamId, team.id))
      .orderBy(asc(teamMembers.joinedAt)),
    db
      .select({ inviteId: teamInvites.id, createdAt: teamInvites.createdAt, invitedBy: inviter.displayName, ...person })
      .from(teamInvites)
      .innerJoin(users, eq(teamInvites.userId, users.id))
      .leftJoin(inviter, eq(teamInvites.invitedBy, inviter.id))
      .where(eq(teamInvites.teamId, team.id))
      .orderBy(desc(teamInvites.createdAt)),
    // Events the team's drivers have entered under the team (pending or approved).
    db
      .select({
        eventId: events.id,
        slug: events.slug,
        name: events.name,
        startDate: events.startDate,
        endDate: events.endDate,
        status: events.status,
        entryStatus: eventEntries.status,
        driver: users.displayName,
        car: eventEntries.car,
      })
      .from(eventEntries)
      .innerJoin(events, eq(eventEntries.eventId, events.id))
      .innerJoin(users, eq(eventEntries.userId, users.id))
      .where(eq(eventEntries.teamId, team.id))
      .orderBy(desc(events.startDate)),
  ])
  return {
    team,
    leader: members.find((m) => m.id === team.leaderId) ?? null,
    members,
    invites,
    entries: entries.filter((e) => e.entryStatus !== 'rejected'),
  }
}

/** The team a user belongs to, if any. */
export async function getMembership(userId: number) {
  const [row] = await db
    .select({ teamId: teams.id, slug: teams.slug, name: teams.name, leaderId: teams.leaderId })
    .from(teamMembers)
    .innerJoin(teams, eq(teamMembers.teamId, teams.id))
    .where(eq(teamMembers.userId, userId))
    .limit(1)
  return row ? { ...row, isLeader: row.leaderId === userId } : null
}

/** Pending invitations for a user, newest first. */
export async function invitesFor(userId: number) {
  const rows = await db
    .select({
      id: teamInvites.id,
      teamId: teams.id,
      slug: teams.slug,
      name: teams.name,
      nationality: teams.nationality,
      invitedBy: users.displayName,
      createdAt: teamInvites.createdAt,
    })
    .from(teamInvites)
    .innerJoin(teams, eq(teamInvites.teamId, teams.id))
    .leftJoin(users, eq(teamInvites.invitedBy, users.id))
    .where(eq(teamInvites.userId, userId))
    .orderBy(desc(teamInvites.createdAt))
  if (!rows.length) return []
  const sizes = await db
    .select({ teamId: teamMembers.teamId, n: count() })
    .from(teamMembers)
    .where(inArray(teamMembers.teamId, rows.map((r) => r.teamId)))
    .groupBy(teamMembers.teamId)
  return rows.map((r) => ({ ...r, members: sizes.find((s) => s.teamId === r.teamId)?.n ?? 0 }))
}

/** Registered team names, for result-entry suggestions. */
export async function teamNames() {
  return (await db.select({ name: teams.name }).from(teams).orderBy(asc(teams.name))).map((t) => t.name)
}
