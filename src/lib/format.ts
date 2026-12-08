import type { EventStatus } from './fixtures'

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

/** Race time in seconds → h:mm:ss.sss */
export function fmtRaceTime(sec: number) {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = (sec % 60).toFixed(3).padStart(6, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

export const fmtGap = (gap: number | 'DNF', isWinner: boolean) =>
  gap === 'DNF' ? 'DNF' : isWinner ? fmtRaceTime(gap) : `+${gap.toFixed(3)}`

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
