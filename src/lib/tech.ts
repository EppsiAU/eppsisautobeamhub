/**
 * Construction, drivetrain, tyre, brake, aero and aid restrictions for a ruleset.
 *
 * Stored as one JSON document in `rulesets.tech`. Rulesets saved before a setting existed
 * read it from `DEFAULT_TECH` (everything allowed, optional limits off) through `normaliseTech`,
 * so new settings can be added without rewriting old rows. Pure: shared by server and client.
 */

export const PANEL_MATERIALS = [
  'Full Steel',
  'Treated Steel',
  'Fibre Glass',
  'Aluminium',
  'Partial Aluminium',
  'Partial Carbon Fibre',
  'Full Carbon Fibre',
]
export const CHASSIS_MATERIALS = ['Steel', 'Galvanised Steel', 'Corrosion Res. Steel', 'AHS Steel', 'Light AHS Steel']
export const CHASSIS_DESIGNS = ['Ladder', 'Heavy Duty Ladder', 'Monocoque', 'Space Frame', 'Semi Space Frame', 'Partial Monocoque']
export const ENGINE_PLACEMENTS = ['Front Transverse', 'Mid Transverse', 'Front Longitudinal', 'Mid Longitudinal', 'Rear Longitudinal']
export const SUSPENSIONS = [
  'Solid Axle Coil',
  'Solid Axle Leaf',
  'MacPherson Strut',
  'Semi Trailing Arm',
  'Torsion Beam',
  'Double Wishbone',
  'Multilink',
  'Pushrod',
]
export const BODY_TYPES = ['Hatchback', 'Sedan', 'Utility', 'Pickup', 'Wagon', 'Van', 'MPV', 'Other']
export const GEARBOXES = ['Manual', 'Automatic', 'Advanced Automatic', 'Auto Manual', 'Dual Clutch', 'Sequential', 'CVT']
export const MIN_GEARS = 2
export const MAX_GEARS = 10
export const DIFFERENTIALS = ['Open', 'Locking', 'Clutched LSD', 'Race Clutched LSD', 'Helical LSD', 'Viscous LSD', 'Electric LSD']
export const RIM_MATERIALS = ['Steel', 'Heavy Duty Steel', 'Alloy', 'Magnesium', 'Forged', 'Carbon Fibre']
export const BRAKE_TYPES = ['Drum (SLS)', 'Drum (2LS)', 'Solid Disc', 'Vented Disc', 'Carbon Disc']
export const TRACTION_AIDS = ['ABS', 'Traction Control', 'Stability Control']

/** Tyre types and the compounds each offers. A compound is stored as "<type> · <compound>". */
const ROAD = ['Sports', 'Medium', 'Semi-Slicks', 'All-Terrain', 'Offroad', 'Utility']
const RACE = ['Drag', 'Medium', 'Soft', 'Wet', 'Hard', 'Rally', 'Intermediate']
export const TYRE_TYPES: { type: string; compounds: string[] }[] = [
  { type: 'Radial', compounds: ROAD },
  { type: 'Crossply', compounds: ROAD },
  { type: 'Radial Race', compounds: RACE },
  { type: 'Crossply Race', compounds: RACE },
]
export const tyreCompound = (type: string, compound: string) => `${type} · ${compound}`
export const ALL_TYRE_COMPOUNDS = TYRE_TYPES.flatMap((t) => t.compounds.map((c) => tyreCompound(t.type, c)))

export type BrakeSpec = {
  types: string[]
  /** Largest disc or drum diameter, mm. Null = no limit. */
  maxDiameterMm: number | null
  /** Most caliper pistons. Null = no limit. */
  maxPistons: number | null
}

export type RulesetTech = {
  priceCapEnabled: boolean
  /** Absolute power ceiling on top of the power-to-weight cap. */
  maxPowerEnabled: boolean
  maxPowerHp: number
  panelMaterials: string[]
  chassisMaterials: string[]
  chassisDesigns: string[]
  enginePlacements: string[]
  frontSuspensions: string[]
  rearSuspensions: string[]
  bodyTypes: string[]
  gearboxes: string[]
  maxGears: number
  differentials: string[]
  /** Allowed share of torque to the front axle for AWD cars, percent. */
  powerSplit: { minFrontPct: number; maxFrontPct: number }
  tyreCompounds: string[]
  /** A fixed maximum tyre spec, replacing the weight-based width formula. */
  tyreSpecEnabled: boolean
  tyreSpec: { frontMaxMm: number; rearMaxMm: number; maxRimIn: number; minProfilePct: number }
  rimMaterials: string[]
  frontBrakes: BrakeSpec
  rearBrakes: BrakeSpec
  /** Aero score = total downforce (kg) ÷ frontal area (m²). When on, the separate limits below don't apply. */
  aeroScoreEnabled: boolean
  maxAeroScore: number
  maxFrontalAreaM2: number | null
  maxDownforceKg: number | null
  tractionAidsEnabled: boolean
  tractionAids: string[]
}

const anyBrake = (): BrakeSpec => ({ types: [...BRAKE_TYPES], maxDiameterMm: null, maxPistons: null })

export const DEFAULT_TECH: RulesetTech = {
  priceCapEnabled: true,
  maxPowerEnabled: false,
  maxPowerHp: 400,
  panelMaterials: [...PANEL_MATERIALS],
  chassisMaterials: [...CHASSIS_MATERIALS],
  chassisDesigns: [...CHASSIS_DESIGNS],
  enginePlacements: [...ENGINE_PLACEMENTS],
  frontSuspensions: [...SUSPENSIONS],
  rearSuspensions: [...SUSPENSIONS],
  bodyTypes: [...BODY_TYPES],
  gearboxes: [...GEARBOXES],
  maxGears: MAX_GEARS,
  differentials: [...DIFFERENTIALS],
  powerSplit: { minFrontPct: 0, maxFrontPct: 100 },
  tyreCompounds: [...ALL_TYRE_COMPOUNDS],
  tyreSpecEnabled: false,
  tyreSpec: { frontMaxMm: 245, rearMaxMm: 265, maxRimIn: 18, minProfilePct: 35 },
  rimMaterials: [...RIM_MATERIALS],
  frontBrakes: anyBrake(),
  rearBrakes: anyBrake(),
  aeroScoreEnabled: false,
  maxAeroScore: 100,
  maxFrontalAreaM2: null,
  maxDownforceKg: null,
  tractionAidsEnabled: false,
  tractionAids: [],
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const list = (v: unknown, allowed: string[], fallback: string[]) =>
  Array.isArray(v) ? allowed.filter((o) => v.includes(o)) : [...fallback]
const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback)
const optNum = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const bool = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback)

function brake(v: unknown): BrakeSpec {
  const b = isObj(v) ? v : {}
  return { types: list(b.types, BRAKE_TYPES, BRAKE_TYPES), maxDiameterMm: optNum(b.maxDiameterMm), maxPistons: optNum(b.maxPistons) }
}

/** Read a stored `tech` document, filling anything missing from the defaults. */
export function normaliseTech(raw: unknown): RulesetTech {
  const t = isObj(raw) ? raw : {}
  const d = DEFAULT_TECH
  const split = isObj(t.powerSplit) ? t.powerSplit : {}
  const spec = isObj(t.tyreSpec) ? t.tyreSpec : {}
  return {
    priceCapEnabled: bool(t.priceCapEnabled, d.priceCapEnabled),
    maxPowerEnabled: bool(t.maxPowerEnabled, d.maxPowerEnabled),
    maxPowerHp: num(t.maxPowerHp, d.maxPowerHp),
    panelMaterials: list(t.panelMaterials, PANEL_MATERIALS, d.panelMaterials),
    chassisMaterials: list(t.chassisMaterials, CHASSIS_MATERIALS, d.chassisMaterials),
    chassisDesigns: list(t.chassisDesigns, CHASSIS_DESIGNS, d.chassisDesigns),
    enginePlacements: list(t.enginePlacements, ENGINE_PLACEMENTS, d.enginePlacements),
    frontSuspensions: list(t.frontSuspensions, SUSPENSIONS, d.frontSuspensions),
    rearSuspensions: list(t.rearSuspensions, SUSPENSIONS, d.rearSuspensions),
    bodyTypes: list(t.bodyTypes, BODY_TYPES, d.bodyTypes),
    gearboxes: list(t.gearboxes, GEARBOXES, d.gearboxes),
    maxGears: num(t.maxGears, d.maxGears),
    differentials: list(t.differentials, DIFFERENTIALS, d.differentials),
    powerSplit: { minFrontPct: num(split.minFrontPct, 0), maxFrontPct: num(split.maxFrontPct, 100) },
    tyreCompounds: list(t.tyreCompounds, ALL_TYRE_COMPOUNDS, d.tyreCompounds),
    tyreSpecEnabled: bool(t.tyreSpecEnabled, d.tyreSpecEnabled),
    tyreSpec: {
      frontMaxMm: num(spec.frontMaxMm, d.tyreSpec.frontMaxMm),
      rearMaxMm: num(spec.rearMaxMm, d.tyreSpec.rearMaxMm),
      maxRimIn: num(spec.maxRimIn, d.tyreSpec.maxRimIn),
      minProfilePct: num(spec.minProfilePct, d.tyreSpec.minProfilePct),
    },
    rimMaterials: list(t.rimMaterials, RIM_MATERIALS, d.rimMaterials),
    frontBrakes: brake(t.frontBrakes),
    rearBrakes: brake(t.rearBrakes),
    aeroScoreEnabled: bool(t.aeroScoreEnabled, d.aeroScoreEnabled),
    maxAeroScore: num(t.maxAeroScore, d.maxAeroScore),
    maxFrontalAreaM2: optNum(t.maxFrontalAreaM2),
    maxDownforceKg: optNum(t.maxDownforceKg),
    tractionAidsEnabled: bool(t.tractionAidsEnabled, d.tractionAidsEnabled),
    tractionAids: list(t.tractionAids, TRACTION_AIDS, d.tractionAids),
  }
}

/** "Any" when every option is allowed, otherwise the allowed options joined. */
export function allowedLabel(chosen: string[], all: string[], sep = ', ') {
  return chosen.length >= all.length ? 'Any' : chosen.join(sep)
}

/** Allowed compounds grouped by tyre type, for display. Types with none allowed are left out. */
export function compoundsByType(chosen: string[]) {
  return TYRE_TYPES.map((t) => ({
    type: t.type,
    compounds: t.compounds.filter((c) => chosen.includes(tyreCompound(t.type, c))),
    all: t.compounds.length,
  })).filter((g) => g.compounds.length)
}

export const isAwd = (drivetrain: string) => drivetrain.startsWith('AWD')
