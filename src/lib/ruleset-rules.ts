// Shared by the admin ruleset form (hints) and the server action (validation), so keep it free of server imports.
import { ALL_ASPIRATIONS, ALL_DRIVETRAINS, ALL_FUELS } from './fixtures'
import { slugify } from './event-rules'

export type RulesetInput = {
  id: string
  name: string
  version: string
  summary: string
  maxHpPerTonne: number
  minWeightKg: number
  maxDisplacementCc: number
  tyreFrontBaseMm: number
  tyreRearBaseMm: number
  tyreRefWeightKg: number
  tyrePerHundredKgMm: number
  tyreMaxMm: number
  modelYearMin: number
  modelYearMax: number
  drivetrains: string[]
  aspirations: string[]
  fuels: string[]
  maxQualityPoints: number
  maxPrice: number
  gameVersion: string
  /** Change note for the version history (required when publishing a new version). */
  note: string
}

/** Numeric limits: [field, label, min, max]. */
export const RULESET_NUMBERS = [
  ['maxHpPerTonne', 'Power cap (hp per tonne)', 1, 5000],
  ['minWeightKg', 'Minimum weight', 100, 10000],
  ['maxDisplacementCc', 'Maximum displacement', 50, 20000],
  ['tyreFrontBaseMm', 'Front tyre base width', 50, 600],
  ['tyreRearBaseMm', 'Rear tyre base width', 50, 600],
  ['tyreRefWeightKg', 'Tyre reference weight', 100, 10000],
  ['tyrePerHundredKgMm', 'Tyre width per 100 kg', 0, 100],
  ['tyreMaxMm', 'Maximum tyre width', 50, 600],
  ['modelYearMin', 'Earliest model year', 1900, 2100],
  ['modelYearMax', 'Latest model year', 1900, 2100],
  ['maxQualityPoints', 'Maximum quality points', -15, 15],
  ['maxPrice', 'Price cap', 0, 100_000_000],
] as const

type NumberKey = (typeof RULESET_NUMBERS)[number][0]

const clean = (s: string, max: number) => s.trim().replace(/[ \t]+/g, ' ').slice(0, max)

type Result = { value: RulesetInput; error?: undefined } | { value?: undefined; error: string }

/**
 * Validate the admin ruleset form. `get` reads one field, `getAll` reads a checkbox group.
 * A new ruleset's id comes from the `id` field (or its name); an existing id never changes.
 */
export function parseRulesetForm(get: (key: string) => string, getAll: (key: string) => string[]): Result {
  const name = clean(get('name'), 61)
  if (!name) return { error: 'Give the ruleset a name.' }
  if (name.length > 60) return { error: 'The name must be 60 characters or fewer.' }

  const id = slugify(get('id') || name)
  if (!id) return { error: 'The ruleset ID needs at least one letter or number.' }

  const version = clean(get('version'), 21)
  if (!version) return { error: 'Give the ruleset a version, e.g. “rev A”.' }
  if (version.length > 20) return { error: 'The version must be 20 characters or fewer.' }

  const summary = clean(get('summary'), 401)
  if (summary.length > 400) return { error: 'The summary must be 400 characters or fewer.' }

  const nums = {} as Record<NumberKey, number>
  for (const [key, label, min, max] of RULESET_NUMBERS) {
    const raw = get(key).trim()
    const n = Number(raw)
    if (!raw || !Number.isInteger(n) || n < min || n > max)
      return { error: `${label} must be a whole number between ${min.toLocaleString('en-GB')} and ${max.toLocaleString('en-GB')}.` }
    nums[key] = n
  }
  if (nums.modelYearMax < nums.modelYearMin) return { error: 'The latest model year can’t be before the earliest.' }
  if (nums.tyreMaxMm < Math.max(nums.tyreFrontBaseMm, nums.tyreRearBaseMm))
    return { error: 'The maximum tyre width can’t be narrower than the base widths.' }

  const pick = (key: string, allowed: string[], label: string) => {
    const chosen = allowed.filter((o) => getAll(key).includes(o))
    return chosen.length ? chosen : `Allow at least one ${label}.`
  }
  const drivetrains = pick('drivetrains', ALL_DRIVETRAINS, 'drivetrain')
  if (typeof drivetrains === 'string') return { error: drivetrains }
  const aspirations = pick('aspirations', ALL_ASPIRATIONS, 'aspiration')
  if (typeof aspirations === 'string') return { error: aspirations }
  const fuels = pick('fuels', ALL_FUELS, 'fuel')
  if (typeof fuels === 'string') return { error: fuels }

  const note = clean(get('note'), 401)
  if (note.length > 400) return { error: 'The change note must be 400 characters or fewer.' }

  return {
    value: {
      id,
      name,
      version,
      summary,
      ...nums,
      drivetrains,
      aspirations,
      fuels,
      gameVersion: clean(get('gameVersion'), 60),
      note,
    },
  }
}
