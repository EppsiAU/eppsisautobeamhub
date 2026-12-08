'use server'

import { revalidatePath } from 'next/cache'
import { eq, inArray } from 'drizzle-orm'
import { db } from '../../../db'
import { events, roundResults, rounds, users } from '../../../db/schema'
import { requireEventManager, requireStaff } from '@/lib/auth'
import { isCountryCode } from '@/lib/countries'
import { parseResultsPayload } from '@/lib/result-rules'
import type { FormState } from './admin'

/**
 * Replace one round's results. `publish` makes them public (and marks the round completed);
 * otherwise they're kept as a draft only admins see. Called directly from the results editor.
 */
export async function saveRoundResults(payload: string): Promise<FormState> {
  await requireStaff()
  let raw: unknown
  try {
    raw = JSON.parse(payload)
  } catch {
    return { error: 'The results couldn’t be read — try again.' }
  }
  const parsed = parseResultsPayload(raw, isCountryCode)
  if (!parsed.value) return { error: parsed.error }
  const { roundId, publish, rows, fastestLap } = parsed.value

  const [round] = await db
    .select({ id: rounds.id, eventId: rounds.eventId, name: rounds.name })
    .from(rounds)
    .where(eq(rounds.id, roundId))
    .limit(1)
  if (!round) return { error: 'That round no longer exists — reload the page.' }
  // Organisers can only enter results for events they created.
  await requireEventManager(round.eventId)

  // Account rows store the account's current display name as a fallback.
  const ids = rows.flatMap((r) => (r.userId !== null ? [r.userId] : []))
  const accounts = ids.length
    ? await db.select({ id: users.id, displayName: users.displayName }).from(users).where(inArray(users.id, ids))
    : []
  const nameOf = new Map(accounts.map((a) => [a.id, a.displayName]))
  const missing = ids.find((id) => !nameOf.has(id))
  if (missing !== undefined) return { error: 'One of the selected accounts no longer exists — pick it again.' }

  await db.transaction(async (tx) => {
    await tx.delete(roundResults).where(eq(roundResults.roundId, roundId))
    if (rows.length)
      await tx.insert(roundResults).values(
        rows.map((r, i) => ({
          roundId,
          position: i + 1,
          userId: r.userId,
          driverName: r.userId !== null ? nameOf.get(r.userId)! : r.name,
          nationality: r.nationality,
          team: r.team,
          car: r.car,
          status: r.status,
          timeMs: r.status === 'finished' ? r.timeMs : null,
          lapsDown: r.status === 'finished' ? r.lapsDown : 0,
          fastestLapMs: fastestLap?.index === i ? fastestLap.timeMs : null,
        })),
      )
    const live = publish && rows.length > 0
    await tx
      .update(rounds)
      .set(live ? { resultsPublished: true, status: 'completed' } : { resultsPublished: false })
      .where(eq(rounds.id, roundId))
    // Bumping the event re-keys its edit form, so the "completed" ticks there stay current.
    await tx.update(events).set({ updatedAt: new Date() }).where(eq(events.id, round.eventId))
  })

  revalidatePath('/', 'layout')
  if (!rows.length) return { ok: `Cleared the results for ${round.name}.` }
  return publish
    ? { ok: `Published ${round.name} — ${rows.length} result${rows.length === 1 ? '' : 's'} are live.` }
    : { ok: `Saved ${round.name} as a draft. Only race control can see it until you publish.` }
}
