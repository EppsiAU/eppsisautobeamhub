// Shared by the registration panel and the server actions, so keep it free of server imports.
import type { EventStatus } from './fixtures'

export const CAR_MAX = 80
export const NOTES_MAX = 500
export const REVIEW_NOTE_MAX = 300

export type EntryStatus = 'pending' | 'approved' | 'rejected'
export const ENTRY_STATUSES: EntryStatus[] = ['pending', 'approved', 'rejected']
export const toEntryStatus = (raw: unknown): EntryStatus =>
  ENTRY_STATUSES.includes(raw as EntryStatus) ? (raw as EntryStatus) : 'pending'
/** Entries that take up a place on the grid. */
export const ACTIVE_ENTRY_STATUSES: EntryStatus[] = ['pending', 'approved']

export const ENTRY_STATUS_LABEL: Record<EntryStatus, string> = {
  pending: 'Awaiting approval',
  approved: 'Approved',
  rejected: 'Not accepted',
}

/**
 * Whether new entries are accepted. The event must be set to "Registration open" and today must fall
 * inside its registration window; pending and approved entries count towards the entry limit.
 */
export type RegistrationState = 'open' | 'full' | 'not-yet' | 'closed'

export function registrationState(
  e: { status: EventStatus; regOpens: string; regCloses: string; maxEntries: number },
  taken: number,
  today: string,
): RegistrationState {
  if (e.status === 'live' || e.status === 'completed') return 'closed'
  if (e.status === 'upcoming' || today < e.regOpens) return 'not-yet'
  if (today > e.regCloses) return 'closed'
  if (taken >= e.maxEntries) return 'full'
  return 'open'
}

/** Drivers can change their car or team while the registration window is open (even when the grid is full). */
export const canEditEntry = (state: RegistrationState) => state === 'open' || state === 'full'

export type EntryInput = { car: string; withTeam: boolean; notes: string }

export function parseEntryForm(get: (key: string) => string): { value?: EntryInput; error?: string } {
  const car = get('car').trim().replace(/\s+/g, ' ')
  if (!car) return { error: 'Enter the car you’re entering.' }
  if (car.length > CAR_MAX) return { error: `Car name must be ${CAR_MAX} characters or fewer.` }
  const notes = get('notes').trim().replace(/\r\n/g, '\n')
  if (notes.length > NOTES_MAX) return { error: `Notes must be ${NOTES_MAX} characters or fewer.` }
  return { value: { car, withTeam: get('team') === 'team', notes } }
}
