// Shared by the announcement form and its server action, so keep it free of server imports.

export const ANNOUNCEMENT_TAGS = ['General', 'Regulations', 'Registration', 'Schedule', 'Results', 'Series'] as const
export type AnnouncementTag = (typeof ANNOUNCEMENT_TAGS)[number]
export const toTag = (raw: unknown): AnnouncementTag =>
  ANNOUNCEMENT_TAGS.includes(raw as AnnouncementTag) ? (raw as AnnouncementTag) : 'General'

export const TITLE_MAX = 120
export const BODY_MAX = 5000

export type AnnouncementInput = {
  title: string
  body: string
  tag: AnnouncementTag
  eventId: number | null
  pinned: boolean
}

export function parseAnnouncementForm(get: (key: string) => string): { value?: AnnouncementInput; error?: string } {
  const title = get('title').trim().replace(/\s+/g, ' ')
  if (!title) return { error: 'Give the announcement a title.' }
  if (title.length > TITLE_MAX) return { error: `Titles must be ${TITLE_MAX} characters or fewer.` }
  const body = get('body').replace(/\r\n/g, '\n').trim()
  if (!body) return { error: 'Write the announcement.' }
  if (body.length > BODY_MAX) return { error: `Announcements must be ${BODY_MAX.toLocaleString('en-GB')} characters or fewer.` }
  const rawEvent = get('eventId')
  const eventId = rawEvent ? Number(rawEvent) : null
  if (eventId !== null && (!Number.isInteger(eventId) || eventId <= 0)) return { error: 'Choose an event from the list.' }
  return { value: { title, body, tag: toTag(get('tag')), eventId, pinned: get('pinned') === 'on' } }
}
