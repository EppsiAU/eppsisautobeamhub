// Shared by the admin event form (hints) and the server action (validation), so keep it free of server imports.
import { DISCIPLINES, EVENT_STATUSES, type Discipline, type EventStatus } from './fixtures'

export const EVENT_IMAGES = [
  { src: '/img/street-jump.jpg', label: 'Street jump' },
  { src: '/img/mountain-road.jpg', label: 'Mountain road' },
  { src: '/img/garage.jpg', label: 'Garage' },
  { src: '/img/test-grid.jpg', label: 'Test grid' },
] as const

/** Admin-uploaded header images are stored in Netlify Blobs and served from this path. */
export const UPLOADED_IMAGE_PREFIX = '/media/event-headers/'
export const IMAGE_MAX_BYTES = 4 * 1024 * 1024
/** Longest edge the browser downsizes big uploads to before sending them. */
export const IMAGE_MAX_EDGE = 2560
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'] as const

const UPLOADED_KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|avif)$/

/** The Blobs key of an uploaded header image path, or null for built-in images and anything malformed. */
export function uploadedImageKey(src: string) {
  if (!src.startsWith(UPLOADED_IMAGE_PREFIX)) return null
  const key = src.slice(UPLOADED_IMAGE_PREFIX.length)
  return UPLOADED_KEY.test(key) ? key : null
}

export const isPresetImage = (src: string) => EVENT_IMAGES.some((i) => i.src === src)

export const NAME_MAX = 80
export const BLURB_MAX = 240
export const DESCRIPTION_MAX = 6000
export const ROUNDS_MAX = 30

/** `id` is the existing round's row id (null for a new round), so saving keeps its results attached. */
export type RoundInput = { id: number | null; name: string; venue: string; date: string; laps: number | null; completed: boolean }

export type EventInput = {
  name: string
  slug: string
  series: string
  discipline: Discipline
  className: string
  status: EventStatus
  startDate: string
  endDate: string
  regOpens: string
  regCloses: string
  submissionDeadline: string
  maxEntries: number
  rulesetId: string
  venueSummary: string
  image: string
  blurb: string
  description: string
  organisers: string[]
  pointsMultiplier: number
  rounds: RoundInput[]
}

export function slugify(s: string) {
  return s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '')
}

const ISO = /^\d{4}-\d{2}-\d{2}$/
const isDate = (s: string) => ISO.test(s) && !Number.isNaN(Date.parse(s + 'T00:00:00Z'))
const clean = (s: unknown, max: number) => (typeof s === 'string' ? s.trim().replace(/[ \t]+/g, ' ').slice(0, max) : '')

type Result = { value: EventInput; error?: undefined } | { value?: undefined; error: string }

/** Validate the admin event form. `get` reads a single form field as a string. */
export function parseEventForm(get: (key: string) => string): Result {
  const name = clean(get('name'), NAME_MAX + 1)
  if (!name) return { error: 'Give the event a name.' }
  if (name.length > NAME_MAX) return { error: `Event name must be ${NAME_MAX} characters or fewer.` }

  const slug = slugify(get('slug') || name)
  if (!slug) return { error: 'The URL slug needs at least one letter or number.' }

  const discipline = get('discipline') as Discipline
  if (!DISCIPLINES.includes(discipline)) return { error: 'Pick a discipline.' }
  const status = get('status') as EventStatus
  if (!EVENT_STATUSES.includes(status)) return { error: 'Pick a status.' }

  const dates = {
    startDate: get('startDate'),
    endDate: get('endDate'),
    regOpens: get('regOpens'),
    regCloses: get('regCloses'),
    submissionDeadline: get('submissionDeadline'),
  }
  const labels: Record<keyof typeof dates, string> = {
    startDate: 'start date',
    endDate: 'end date',
    regOpens: 'registration opening date',
    regCloses: 'registration closing date',
    submissionDeadline: 'vehicle file deadline',
  }
  for (const [k, v] of Object.entries(dates) as [keyof typeof dates, string][]) {
    if (!isDate(v)) return { error: `Enter a valid ${labels[k]}.` }
  }
  if (dates.endDate < dates.startDate) return { error: 'The end date can’t be before the start date.' }
  if (dates.regCloses < dates.regOpens) return { error: 'Registration can’t close before it opens.' }

  const maxEntries = Number(get('maxEntries'))
  if (!Number.isInteger(maxEntries) || maxEntries < 1 || maxEntries > 500)
    return { error: 'Maximum entries must be a whole number between 1 and 500.' }

  // Whether the ruleset exists is checked against the database by the server action.
  const rulesetId = get('rulesetId')
  if (!rulesetId || slugify(rulesetId) !== rulesetId) return { error: 'Pick a ruleset.' }

  const image = get('image')
  if (!isPresetImage(image) && !uploadedImageKey(image)) return { error: 'Pick or upload a header image.' }

  const blurb = clean(get('blurb'), BLURB_MAX + 1)
  if (blurb.length > BLURB_MAX) return { error: `The short summary must be ${BLURB_MAX} characters or fewer.` }
  const description = get('description').trim().replace(/\r\n/g, '\n')
  if (description.length > DESCRIPTION_MAX)
    return { error: `The description must be ${DESCRIPTION_MAX} characters or fewer.` }

  const organisers = get('organisers')
    .split(/[\n,]/)
    .map((s) => clean(s, 80))
    .filter(Boolean)
    .slice(0, 20)

  let rawRounds: unknown
  try {
    rawRounds = JSON.parse(get('rounds') || '[]')
  } catch {
    return { error: 'The schedule couldn’t be read — try again.' }
  }
  if (!Array.isArray(rawRounds) || rawRounds.length === 0) return { error: 'Add at least one round to the schedule.' }
  if (rawRounds.length > ROUNDS_MAX) return { error: `An event can have at most ${ROUNDS_MAX} rounds.` }
  const rounds: RoundInput[] = []
  for (const [i, r] of rawRounds.entries()) {
    const n = i + 1
    const rName = clean(r?.name, 81)
    if (!rName) return { error: `Round ${n} needs a name.` }
    if (rName.length > 80) return { error: `Round ${n}’s name is too long.` }
    const rDate = typeof r?.date === 'string' ? r.date : ''
    if (!isDate(rDate)) return { error: `Round ${n} needs a valid date.` }
    const lapsRaw = r?.laps === '' || r?.laps == null ? null : Number(r.laps)
    if (lapsRaw !== null && (!Number.isInteger(lapsRaw) || lapsRaw < 1 || lapsRaw > 10000))
      return { error: `Round ${n}’s laps must be a whole number, or left blank.` }
    const rid = Number(r?.id)
    rounds.push({ id: Number.isInteger(rid) && rid > 0 ? rid : null, name: rName, venue: clean(r?.venue, 120), date: rDate, laps: lapsRaw, completed: r?.completed === true })
  }

  return {
    value: {
      name,
      slug,
      series: clean(get('series'), 80),
      discipline,
      className: clean(get('className'), 40),
      status,
      ...dates,
      maxEntries,
      rulesetId,
      venueSummary: clean(get('venueSummary'), 160),
      image,
      blurb,
      description,
      organisers,
      pointsMultiplier: get('doublePoints') === 'on' ? 2 : 1,
      rounds,
    },
  }
}
