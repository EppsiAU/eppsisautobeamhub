import type { EventStatus, RaceResult } from './fixtures'

const TZ = { timeZone: 'UTC' } as const
const at = (iso: string) => new Date(iso + 'T12:00:00Z')

export const fmtDate = (iso: string) =>
  at(iso).toLocaleDateString('en-GB', { ...TZ, day: 'numeric', month: 'short', year: 'numeric' })

export const fmtDay = (iso: string) => at(iso).toLocaleDateString('en-GB', { ...TZ, day: '2-digit' })

export const fmtMonth = (iso: string) =>
  at(iso).toLocaleDateString('en-GB', { ...TZ, month: 'short' }).toUpperCase()

export const fmtWeekday = (iso: string) =>
  at(iso).toLocaleDateString('en-GB', { ...TZ, weekday: 'short', day: 'numeric', month: 'short' })

export function fmtRange(start: string, end: string) {
  if (start === end) return fmtDate(start)
  return `${fmtDate(start).replace(/ \d{4}$/, '')} – ${fmtDate(end)}`
}

/** Milliseconds → h:mm:ss.sss (or m:ss.sss under an hour). */
export function fmtRaceTime(ms: number) {
  const h = Math.floor(ms / 3_600_000)
  const m = Math.floor((ms % 3_600_000) / 60_000)
  const s = ((ms % 60_000) / 1000).toFixed(3).padStart(6, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

/** Gap to the winner: +12.345, +1:02.345 once it passes a minute. */
export function fmtGapMs(ms: number) {
  return `+${ms < 60_000 ? (ms / 1000).toFixed(3) : fmtRaceTime(ms)}`
}

/** What goes in the "Time / Gap" column for a result. */
export function fmtGap(r: RaceResult, isWinner: boolean) {
  if (r.status === 'dnf') return 'DNF'
  if (r.status === 'dsq') return 'DSQ'
  if (isWinner) return r.timeMs != null ? fmtRaceTime(r.timeMs) : '—'
  if (r.lapsDown > 0) return `+${r.lapsDown} lap${r.lapsDown === 1 ? '' : 's'}`
  return r.timeMs != null ? fmtGapMs(r.timeMs) : '—'
}

export const STATUS_LABEL: Record<EventStatus, string> = {
  registration: 'Registration open',
  upcoming: 'Upcoming',
  live: 'In progress',
  completed: 'Completed',
}

/** Today's date (UTC) as YYYY-MM-DD. Only call from server-rendered (dynamic) code. */
export const today = () => new Date().toISOString().slice(0, 10)

export function daysUntil(iso: string) {
  return Math.round((Date.parse(iso + 'T00:00:00Z') - Date.parse(today() + 'T00:00:00Z')) / 86400000)
}
