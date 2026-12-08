import { ALL_DRIVETRAINS, ALL_ASPIRATIONS, ALL_FUELS, type Ruleset } from './fixtures'
import {
  ALL_TYRE_COMPOUNDS,
  BODY_TYPES,
  BRAKE_TYPES,
  CHASSIS_DESIGNS,
  CHASSIS_MATERIALS,
  DIFFERENTIALS,
  ENGINE_PLACEMENTS,
  GEARBOXES,
  isAwd,
  PANEL_MATERIALS,
  RIM_MATERIALS,
  SUSPENSIONS,
  type BrakeSpec,
} from './tech'

export const HP_TO_KW = 0.7457

/**
 * Power cap scales with weight; cars below minimum weight are capped as if at minimum.
 * An absolute maximum power, when switched on, caps it further.
 */
export function maxHorsepower(rs: Ruleset, weightKg: number) {
  const counted = Math.max(weightKg, rs.minWeightKg)
  const byWeight = Math.floor((rs.maxHpPerTonne * counted) / 1000)
  return rs.tech.maxPowerEnabled ? Math.min(byWeight, rs.tech.maxPowerHp) : byWeight
}

/** True when the absolute maximum power is what limits a car of this weight. */
export function powerCappedAbsolute(rs: Ruleset, weightKg: number) {
  const counted = Math.max(weightKg, rs.minWeightKg)
  return rs.tech.maxPowerEnabled && rs.tech.maxPowerHp < Math.floor((rs.maxHpPerTonne * counted) / 1000)
}

/** Tyre allowance grows with weight above the reference, floored to 5 mm steps and clamped. */
export function maxTyreWidth(rs: Ruleset, weightKg: number, axle: 'front' | 'rear') {
  if (rs.tech.tyreSpecEnabled) return axle === 'front' ? rs.tech.tyreSpec.frontMaxMm : rs.tech.tyreSpec.rearMaxMm
  const base = axle === 'front' ? rs.tyre.frontBaseMm : rs.tyre.rearBaseMm
  const extra = ((weightKg - rs.tyre.refWeightKg) / 100) * rs.tyre.perHundredKgMm
  const raw = base + Math.max(0, extra)
  return Math.min(rs.tyre.maxMm, Math.floor(raw / 5) * 5)
}

export function powerToWeight(hp: number, weightKg: number) {
  if (!hp || !weightKg) return { hpPerTonne: 0, kgPerHp: 0, wPerKg: 0 }
  return {
    hpPerTonne: (hp / weightKg) * 1000,
    kgPerHp: weightKg / hp,
    wPerKg: (hp * HP_TO_KW * 1000) / weightKg,
  }
}

export interface VehicleSpec {
  weightKg: number
  hp: number
  displacementCc: number
  modelYear: number
  drivetrain: string
  aspiration: string
  fuel: string
  frontTyreMm: number
  rearTyreMm: number
  qualityPoints: number
  price: number
  bodyType: string
  chassisDesign: string
  chassisMaterial: string
  panelMaterial: string
  enginePlacement: string
  frontSuspension: string
  rearSuspension: string
  gearbox: string
  gears: number
  differential: string
  /** Share of torque to the front axle, percent (AWD only). */
  frontSplitPct: number
  tyreCompound: string
  rimMaterial: string
  /** Largest rim diameter on the car, inches. */
  rimIn: number
  /** Lowest tyre profile (aspect ratio) on the car, percent. */
  profilePct: number
  frontBrake: string
  frontBrakeMm: number
  frontPistons: number
  rearBrake: string
  rearBrakeMm: number
  rearPistons: number
  downforceKg: number
  frontalAreaM2: number
  aids: string[]
}

/** Total downforce per square metre of frontal area. */
export function aeroScore(downforceKg: number, frontalAreaM2: number) {
  return frontalAreaM2 > 0 ? downforceKg / frontalAreaM2 : downforceKg > 0 ? Infinity : 0
}

export interface Check {
  label: string
  pass: boolean
  detail: string
}

export function eligibility(rs: Ruleset, v: VehicleSpec): Check[] {
  const t = rs.tech
  const maxHp = maxHorsepower(rs, v.weightKg)
  const maxF = maxTyreWidth(rs, v.weightKg, 'front')
  const maxR = maxTyreWidth(rs, v.weightKg, 'rear')
  const usd = (n: number) => `$${n.toLocaleString('en-US')}`
  const pick = (label: string, value: string, allowed: string[], all: string[]): Check => ({
    label,
    pass: allowed.includes(value),
    detail: `${value} · allowed ${allowed.length >= all.length ? 'any' : allowed.join(', ')}`,
  })
  const brake = (axle: string, type: string, mm: number, pistons: number, b: BrakeSpec): Check => {
    const limits = [b.maxDiameterMm != null && `≤ ${b.maxDiameterMm} mm`, b.maxPistons != null && `≤ ${b.maxPistons} pistons`].filter(Boolean)
    return {
      label: `${axle} brakes`,
      pass: b.types.includes(type) && (b.maxDiameterMm == null || mm <= b.maxDiameterMm) && (b.maxPistons == null || pistons <= b.maxPistons),
      detail: `${type}, ${mm} mm, ${pistons} piston${pistons === 1 ? '' : 's'} · allowed ${
        b.types.length >= BRAKE_TYPES.length ? 'any type' : b.types.join(', ')
      }${limits.length ? `, ${limits.join(', ')}` : ''}`,
    }
  }

  const checks: Check[] = [
    { label: 'Minimum weight', pass: v.weightKg >= rs.minWeightKg, detail: `${v.weightKg} kg · min ${rs.minWeightKg} kg` },
    {
      label: 'Power cap',
      pass: v.hp <= maxHp,
      detail: `${v.hp} hp · max ${maxHp} hp${powerCappedAbsolute(rs, v.weightKg) ? ' (absolute cap)' : ' at this weight'}`,
    },
    { label: 'Displacement', pass: v.displacementCc <= rs.maxDisplacementCc, detail: `${v.displacementCc} cc · max ${rs.maxDisplacementCc} cc` },
    { label: 'Model year', pass: v.modelYear >= rs.modelYear.min && v.modelYear <= rs.modelYear.max, detail: `${v.modelYear} · window ${rs.modelYear.min}–${rs.modelYear.max}` },
    pick('Body type', v.bodyType, t.bodyTypes, BODY_TYPES),
    pick('Chassis design', v.chassisDesign, t.chassisDesigns, CHASSIS_DESIGNS),
    pick('Chassis material', v.chassisMaterial, t.chassisMaterials, CHASSIS_MATERIALS),
    pick('Panel material', v.panelMaterial, t.panelMaterials, PANEL_MATERIALS),
    pick('Engine placement', v.enginePlacement, t.enginePlacements, ENGINE_PLACEMENTS),
    pick('Aspiration', v.aspiration, rs.aspirations, ALL_ASPIRATIONS),
    pick('Fuel', v.fuel, rs.fuels, ALL_FUELS),
    pick('Drive type', v.drivetrain, rs.drivetrains, ALL_DRIVETRAINS),
  ]
  if (isAwd(v.drivetrain)) {
    const { minFrontPct: lo, maxFrontPct: hi } = t.powerSplit
    checks.push({
      label: 'Power split',
      pass: v.frontSplitPct >= lo && v.frontSplitPct <= hi,
      detail: `${v.frontSplitPct}% front · allowed ${lo}–${hi}% front`,
    })
  }
  checks.push(
    pick('Gearbox', v.gearbox, t.gearboxes, GEARBOXES),
    { label: 'Gears', pass: v.gears <= t.maxGears, detail: `${v.gears} · max ${t.maxGears}` },
    pick('Differential', v.differential, t.differentials, DIFFERENTIALS),
    pick('Front suspension', v.frontSuspension, t.frontSuspensions, SUSPENSIONS),
    pick('Rear suspension', v.rearSuspension, t.rearSuspensions, SUSPENSIONS),
    pick('Tyre compound', v.tyreCompound, t.tyreCompounds, ALL_TYRE_COMPOUNDS),
    { label: 'Front tyre width', pass: v.frontTyreMm <= maxF, detail: `${v.frontTyreMm} mm · max ${maxF} mm` },
    { label: 'Rear tyre width', pass: v.rearTyreMm <= maxR, detail: `${v.rearTyreMm} mm · max ${maxR} mm` },
  )
  if (t.tyreSpecEnabled) {
    checks.push(
      { label: 'Rim size', pass: v.rimIn <= t.tyreSpec.maxRimIn, detail: `${v.rimIn} in · max ${t.tyreSpec.maxRimIn} in` },
      { label: 'Tyre profile', pass: v.profilePct >= t.tyreSpec.minProfilePct, detail: `${v.profilePct}% · min ${t.tyreSpec.minProfilePct}%` },
    )
  }
  checks.push(
    pick('Rim material', v.rimMaterial, t.rimMaterials, RIM_MATERIALS),
    brake('Front', v.frontBrake, v.frontBrakeMm, v.frontPistons, t.frontBrakes),
    brake('Rear', v.rearBrake, v.rearBrakeMm, v.rearPistons, t.rearBrakes),
  )
  if (t.aeroScoreEnabled) {
    const score = aeroScore(v.downforceKg, v.frontalAreaM2)
    checks.push({
      label: 'Aero score',
      pass: score <= t.maxAeroScore,
      detail: `${Number.isFinite(score) ? score.toFixed(1) : '∞'} kg/m² · max ${t.maxAeroScore}`,
    })
  } else {
    if (t.maxFrontalAreaM2 != null)
      checks.push({ label: 'Frontal area', pass: v.frontalAreaM2 <= t.maxFrontalAreaM2, detail: `${v.frontalAreaM2} m² · max ${t.maxFrontalAreaM2} m²` })
    if (t.maxDownforceKg != null)
      checks.push({ label: 'Total downforce', pass: v.downforceKg <= t.maxDownforceKg, detail: `${v.downforceKg} kg · max ${t.maxDownforceKg} kg` })
  }
  if (t.tractionAidsEnabled) {
    const missing = t.tractionAids.filter((a) => !v.aids.includes(a))
    checks.push({
      label: 'Traction aids',
      pass: missing.length === 0,
      detail: missing.length ? `Missing ${missing.join(', ')} · required ${t.tractionAids.join(', ')}` : `Required ${t.tractionAids.join(', ')} fitted`,
    })
  }
  checks.push({
    label: 'Quality points',
    pass: v.qualityPoints <= rs.maxQualityPoints,
    detail: `${v.qualityPoints >= 0 ? '+' : ''}${v.qualityPoints} · max +${rs.maxQualityPoints}`,
  })
  if (t.priceCapEnabled) checks.push({ label: 'Price cap', pass: v.price <= rs.maxPrice, detail: `${usd(v.price)} · max ${usd(rs.maxPrice)}` })
  return checks
}
