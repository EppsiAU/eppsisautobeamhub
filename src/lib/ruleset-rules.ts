// Shared by the admin ruleset form (hints) and the server action (validation), so keep it free of server imports.
import { ALL_ASPIRATIONS, ALL_DRIVETRAINS, ALL_FUELS } from './fixtures'
import { slugify } from './event-rules'
import {
  BODY_TYPES,
  BRAKE_TYPES,
  CHASSIS_DESIGNS,
  CHASSIS_MATERIALS,
  DEFAULT_TECH,
  DIFFERENTIALS,
  ENGINE_PLACEMENTS,
  GEARBOXES,
  MAX_GEARS,
  MIN_GEARS,
  PANEL_MATERIALS,
  RIM_MATERIALS,
  SUSPENSIONS,
  TRACTION_AIDS,
  ALL_TYRE_COMPOUNDS,
  type BrakeSpec,
  type RulesetTech,
} from './tech'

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
  tech: RulesetTech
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

  const priceCapEnabled = get('priceCapEnabled') === 'on'
  const maxPrice = readNumber(get, 'maxPrice', 'Price cap', 0, 100_000_000, priceCapEnabled, 50_000)
  if (typeof maxPrice === 'string') return { error: maxPrice }

  const tech = parseTech(get, getAll)
  if (typeof tech === 'string') return { error: tech }

  return {
    value: {
      id,
      name,
      version,
      summary,
      ...nums,
      maxPrice,
      drivetrains,
      aspirations,
      fuels,
      gameVersion: clean(get('gameVersion'), 60),
      tech,
      note,
    },
  }
}

const fmt = (n: number) => n.toLocaleString('en-GB')

/**
 * Read a number field. When `strict` is off (its toggle is disabled) a bad or blank value
 * falls back instead of failing, so switching a limit off never blocks saving.
 * Returns an error message string when invalid.
 */
function readNumber(
  get: (key: string) => string,
  key: string,
  label: string,
  min: number,
  max: number,
  strict: boolean,
  fallback: number,
  decimals = 0,
): number | string {
  const raw = get(key).trim()
  const n = Number(raw)
  const ok = raw !== '' && Number.isFinite(n) && n >= min && n <= max && (decimals ? true : Number.isInteger(n))
  if (ok) return decimals ? Math.round(n * 10 ** decimals) / 10 ** decimals : n
  if (!strict) return fallback
  return decimals
    ? `${label} must be a number between ${fmt(min)} and ${fmt(max)}.`
    : `${label} must be a whole number between ${fmt(min)} and ${fmt(max)}.`
}

/** An optional limit: blank means no limit (null). */
function readOptional(get: (key: string) => string, key: string, label: string, min: number, max: number, decimals = 0) {
  if (!get(key).trim()) return null
  return readNumber(get, key, label, min, max, true, 0, decimals)
}

/** Validate the construction, drivetrain, tyre, brake, aero and aid section of the ruleset form. */
export function parseTech(get: (key: string) => string, getAll: (key: string) => string[]): RulesetTech | string {
  const pick = (key: string, allowed: string[], label: string) => {
    const chosen = allowed.filter((o) => getAll(key).includes(o))
    return chosen.length ? chosen : `Allow at least one ${label}.`
  }
  const on = (key: string) => get(key) === 'on'

  const lists = {
    panelMaterials: pick('panelMaterials', PANEL_MATERIALS, 'panel material'),
    chassisMaterials: pick('chassisMaterials', CHASSIS_MATERIALS, 'chassis material'),
    chassisDesigns: pick('chassisDesigns', CHASSIS_DESIGNS, 'chassis design'),
    enginePlacements: pick('enginePlacements', ENGINE_PLACEMENTS, 'engine placement'),
    frontSuspensions: pick('frontSuspensions', SUSPENSIONS, 'front suspension design'),
    rearSuspensions: pick('rearSuspensions', SUSPENSIONS, 'rear suspension design'),
    bodyTypes: pick('bodyTypes', BODY_TYPES, 'body type'),
    gearboxes: pick('gearboxes', GEARBOXES, 'gearbox type'),
    differentials: pick('differentials', DIFFERENTIALS, 'differential type'),
    tyreCompounds: pick('tyreCompounds', ALL_TYRE_COMPOUNDS, 'tyre compound'),
    rimMaterials: pick('rimMaterials', RIM_MATERIALS, 'rim material'),
  }
  for (const v of Object.values(lists)) if (typeof v === 'string') return v

  const maxPowerEnabled = on('maxPowerEnabled')
  const maxPowerHp = readNumber(get, 'maxPowerHp', 'Maximum power', 1, 5000, maxPowerEnabled, DEFAULT_TECH.maxPowerHp)
  if (typeof maxPowerHp === 'string') return maxPowerHp

  const maxGears = readNumber(get, 'maxGears', 'Maximum gears', MIN_GEARS, MAX_GEARS, true, MAX_GEARS)
  if (typeof maxGears === 'string') return maxGears

  const minFrontPct = readNumber(get, 'splitMinFront', 'Minimum front power split', 0, 100, true, 0)
  if (typeof minFrontPct === 'string') return minFrontPct
  const maxFrontPct = readNumber(get, 'splitMaxFront', 'Maximum front power split', 0, 100, true, 100)
  if (typeof maxFrontPct === 'string') return maxFrontPct
  if (maxFrontPct < minFrontPct) return 'The maximum front power split can’t be below the minimum.'

  const tyreSpecEnabled = on('tyreSpecEnabled')
  const d = DEFAULT_TECH.tyreSpec
  const frontMaxMm = readNumber(get, 'tyreSpecFrontMm', 'Front max tyre width', 50, 600, tyreSpecEnabled, d.frontMaxMm)
  if (typeof frontMaxMm === 'string') return frontMaxMm
  const rearMaxMm = readNumber(get, 'tyreSpecRearMm', 'Rear max tyre width', 50, 600, tyreSpecEnabled, d.rearMaxMm)
  if (typeof rearMaxMm === 'string') return rearMaxMm
  const maxRimIn = readNumber(get, 'tyreSpecRimIn', 'Maximum rim diameter', 10, 30, tyreSpecEnabled, d.maxRimIn)
  if (typeof maxRimIn === 'string') return maxRimIn
  const minProfilePct = readNumber(get, 'tyreSpecProfilePct', 'Minimum tyre profile', 10, 100, tyreSpecEnabled, d.minProfilePct)
  if (typeof minProfilePct === 'string') return minProfilePct

  const brakes = (axle: 'front' | 'rear'): BrakeSpec | string => {
    const name = axle === 'front' ? 'Front' : 'Rear'
    const types = pick(`${axle}BrakeTypes`, BRAKE_TYPES, `${axle} brake type`)
    if (typeof types === 'string') return types
    const maxDiameterMm = readOptional(get, `${axle}BrakeMaxMm`, `${name} brake max diameter`, 100, 600)
    if (typeof maxDiameterMm === 'string') return maxDiameterMm
    const maxPistons = readOptional(get, `${axle}BrakeMaxPistons`, `${name} brake max pistons`, 1, 12)
    if (typeof maxPistons === 'string') return maxPistons
    return { types, maxDiameterMm, maxPistons }
  }
  const frontBrakes = brakes('front')
  if (typeof frontBrakes === 'string') return frontBrakes
  const rearBrakes = brakes('rear')
  if (typeof rearBrakes === 'string') return rearBrakes

  const aeroScoreEnabled = on('aeroScoreEnabled')
  const maxAeroScore = readNumber(get, 'maxAeroScore', 'Max aero score', 0, 10_000, aeroScoreEnabled, DEFAULT_TECH.maxAeroScore, 2)
  if (typeof maxAeroScore === 'string') return maxAeroScore
  // Both separate limits are inactive while the aero score is on, so don't block saving on them then.
  const maxFrontalAreaM2 = aeroScoreEnabled
    ? optionalLenient(get, 'maxFrontalAreaM2', 0.1, 20, 2)
    : readOptional(get, 'maxFrontalAreaM2', 'Max frontal area', 0.1, 20, 2)
  if (typeof maxFrontalAreaM2 === 'string') return maxFrontalAreaM2
  const maxDownforceKg = aeroScoreEnabled
    ? optionalLenient(get, 'maxDownforceKg', 0, 20_000)
    : readOptional(get, 'maxDownforceKg', 'Max total downforce', 0, 20_000)
  if (typeof maxDownforceKg === 'string') return maxDownforceKg

  const tractionAidsEnabled = on('tractionAidsEnabled')
  const tractionAids = TRACTION_AIDS.filter((o) => getAll('tractionAids').includes(o))
  if (tractionAidsEnabled && !tractionAids.length) return 'Pick at least one required traction aid, or switch the requirement off.'

  return {
    priceCapEnabled: on('priceCapEnabled'),
    maxPowerEnabled,
    maxPowerHp,
    ...(lists as { [K in keyof typeof lists]: string[] }),
    maxGears,
    powerSplit: { minFrontPct, maxFrontPct },
    tyreSpecEnabled,
    tyreSpec: { frontMaxMm, rearMaxMm, maxRimIn, minProfilePct },
    frontBrakes,
    rearBrakes,
    aeroScoreEnabled,
    maxAeroScore,
    maxFrontalAreaM2,
    maxDownforceKg,
    tractionAidsEnabled,
    tractionAids,
  }
}

function optionalLenient(get: (key: string) => string, key: string, min: number, max: number, decimals = 0) {
  const v = readOptional(get, key, '', min, max, decimals)
  return typeof v === 'string' ? null : v
}
