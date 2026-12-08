// Shared by the admin results editor (hints, previews) and the server action (validation),
// so keep it free of server imports.
import type { ResultStatus } from './fixtures'
import { fmtGapMs, fmtRaceTime } from './format'

export const RESULTS_MAX = 100
export const RESULT_STATUSES: { value: ResultStatus; label: string }[] = [
  { value: 'finished', label: 'Finished' },
  { value: 'dnf', label: 'DNF' },
  { value: 'dsq', label: 'DSQ' },
]

const DURATION = /^(?:(\d+):)?(?:(\d{1,2}):)?(\d{1,2}(?:\.\d{1,3})?)$/

/**
 * "1:23:45.678", "23:45.6", "45.678" or "83.2" → milliseconds. Returns null for anything else.
 * Plain seconds may exceed 59 ("83.2"); with colons, minutes and seconds must be under 60.
 */
export function parseDuration(input: string): number | null {
  const s = input.trim().replace(/^\+/, '').replace(',', '.')
  if (!s) return null
  if (/^\d+(?:\.\d{1,3})?$/.test(s)) return Math.round(Number(s) * 1000)
  const m = DURATION.exec(s)
  if (!m) return null
  // With one colon the first group is minutes; with two it's hours then minutes.
  const [h, min] = m[2] !== undefined ? [Number(m[1]), Number(m[2])] : [0, Number(m[1] ?? 0)]
  const sec = Number(m[3])
  if (sec >= 60 || (m[2] !== undefined && min >= 60)) return null
  return Math.round(((h * 60 + min) * 60 + sec) * 1000)
}

const LAPS = /^\+?\s*(\d{1,3})\s*(?:l|lap|laps)$/i

export type GapValue = { timeMs: number | null; lapsDown: number }

/** A finisher's time cell: race time for the winner; gap ("+12.345") or laps down ("+1 lap") for the rest. */
export function parseGap(input: string, isWinner: boolean): GapValue | 'invalid' {
  const s = input.trim()
  if (!s) return { timeMs: null, lapsDown: 0 }
  if (!isWinner) {
    const laps = LAPS.exec(s)
    if (laps) return Number(laps[1]) > 0 ? { timeMs: null, lapsDown: Number(laps[1]) } : 'invalid'
  }
  const ms = parseDuration(s)
  if (ms === null || ms > 2_000_000_000) return 'invalid'
  return { timeMs: ms, lapsDown: 0 }
}

/** The editor's text for a stored time. */
export function gapText(timeMs: number | null, lapsDown: number, isWinner: boolean) {
  if (!isWinner && lapsDown > 0) return `+${lapsDown} lap${lapsDown === 1 ? '' : 's'}`
  if (timeMs == null) return ''
  return isWinner ? fmtRaceTime(timeMs) : fmtGapMs(timeMs)
}

export type ResultRowInput = {
  userId: number | null
  name: string
  nationality: string | null
  team: string
  car: string
  status: ResultStatus
  timeMs: number | null
  lapsDown: number
}

export type RoundResultsInput = {
  roundId: number
  publish: boolean
  rows: ResultRowInput[]
  /** Index into `rows` (after sorting) of the fastest lap holder. */
  fastestLap: { index: number; timeMs: number } | null
}

const clean = (s: unknown, max: number) => (typeof s === 'string' ? s.trim().replace(/\s+/g, ' ').slice(0, max) : '')
const ORDER: Record<ResultStatus, number> = { finished: 0, dnf: 1, dsq: 2 }

type Result = { value: RoundResultsInput; error?: undefined } | { value?: undefined; error: string }

/**
 * Validate the results editor payload. Rows keep their order, except that retirements and
 * disqualifications are moved below every finisher (they can't outscore a classified car).
 * `isNationality` checks a flag code; `name` for account rows is filled in by the server.
 */
export function parseResultsPayload(raw: unknown, isNationality: (code: string) => boolean): Result {
  const p = raw as Record<string, unknown> | null
  const roundId = Number(p?.roundId)
  if (!Number.isInteger(roundId) || roundId < 1) return { error: 'That round no longer exists — reload the page.' }
  if (!Array.isArray(p?.rows)) return { error: 'The results couldn’t be read — try again.' }
  if (p.rows.length > RESULTS_MAX) return { error: `A round can have at most ${RESULTS_MAX} results.` }

  const seenUsers = new Set<number>()
  const seenNames = new Set<string>()
  const rows: { row: ResultRowInput; fl: boolean; i: number; time: string }[] = []

  for (const [i, r] of (p.rows as Record<string, unknown>[]).entries()) {
    const n = i + 1
    const status = (['finished', 'dnf', 'dsq'] as const).find((s) => s === r?.status)
    if (!status) return { error: `Row ${n}: pick finished, DNF or DSQ.` }

    const userId = r?.userId == null || r.userId === '' ? null : Number(r.userId)
    if (userId !== null && (!Number.isInteger(userId) || userId < 1)) return { error: `Row ${n}: pick a driver.` }
    const name = clean(r?.name, 61)
    if (userId === null && !name) return { error: `Row ${n}: pick an account or type the driver’s name.` }
    if (name.length > 60) return { error: `Row ${n}: the driver’s name is too long.` }

    if (userId !== null) {
      if (seenUsers.has(userId)) return { error: `Row ${n}: that driver is already in this round.` }
      seenUsers.add(userId)
    } else {
      const key = name.toLowerCase()
      if (seenNames.has(key)) return { error: `Row ${n}: ${name} is already in this round.` }
      seenNames.add(key)
    }

    const nat = clean(r?.nationality, 10).toLowerCase()
    if (nat && !isNationality(nat)) return { error: `Row ${n}: pick a nationality from the list.` }

    rows.push({
      row: {
        userId,
        name,
        nationality: userId === null && nat ? nat : null,
        team: clean(r?.team, 60),
        car: clean(r?.car, 80),
        status,
        timeMs: null,
        lapsDown: 0,
      },
      fl: r?.fastestLap === true,
      i,
      // Times are parsed after sorting, once we know who the winner is.
      time: typeof r?.time === 'string' ? r.time : '',
    })
  }

  rows.sort((a, b) => ORDER[a.row.status] - ORDER[b.row.status] || a.i - b.i)

  for (const [pos, { row: r, time }] of rows.entries()) {
    if (r.status !== 'finished') continue
    const gap = parseGap(time, pos === 0)
    if (gap === 'invalid')
      return {
        error:
          pos === 0
            ? `${r.name || 'The winner'}: enter the race time like 1:23:45.678 or 45:12.3, or leave it blank.`
            : `${r.name || `P${pos + 1}`}: enter the gap like +12.345, +1:02.5 or +1 lap, or leave it blank.`,
      }
    r.timeMs = gap.timeMs
    r.lapsDown = gap.lapsDown
  }

  let fastestLap: RoundResultsInput['fastestLap'] = null
  const flIndex = rows.findIndex((r) => r.fl)
  if (flIndex >= 0) {
    const ms = parseDuration(typeof p.fastestLapTime === 'string' ? p.fastestLapTime : '')
    if (ms === null || ms <= 0) return { error: 'Enter the fastest lap time like 1:42.318.' }
    fastestLap = { index: flIndex, timeMs: ms }
  }

  return {
    value: {
      roundId,
      publish: p.publish === true,
      rows: rows.map((r) => r.row),
      fastestLap,
    },
  }
}
