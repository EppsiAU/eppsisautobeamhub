import type { Ruleset } from './fixtures'

export const HP_TO_KW = 0.7457

/** Power cap scales with weight; cars below minimum weight are capped as if at minimum. */
export function maxHorsepower(rs: Ruleset, weightKg: number) {
  const counted = Math.max(weightKg, rs.minWeightKg)
  return Math.floor((rs.maxHpPerTonne * counted) / 1000)
}

/** Tyre allowance grows with weight above the reference, floored to 5 mm steps and clamped. */
export function maxTyreWidth(rs: Ruleset, weightKg: number, axle: 'front' | 'rear') {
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
}

export interface Check {
  label: string
  pass: boolean
  detail: string
}

export function eligibility(rs: Ruleset, v: VehicleSpec): Check[] {
  const maxHp = maxHorsepower(rs, v.weightKg)
  const maxF = maxTyreWidth(rs, v.weightKg, 'front')
  const maxR = maxTyreWidth(rs, v.weightKg, 'rear')
  const usd = (n: number) => `$${n.toLocaleString('en-US')}`
  return [
    { label: 'Minimum weight', pass: v.weightKg >= rs.minWeightKg, detail: `${v.weightKg} kg · min ${rs.minWeightKg} kg` },
    { label: 'Power cap', pass: v.hp <= maxHp, detail: `${v.hp} hp · max ${maxHp} hp at this weight` },
    { label: 'Displacement', pass: v.displacementCc <= rs.maxDisplacementCc, detail: `${v.displacementCc} cc · max ${rs.maxDisplacementCc} cc` },
    { label: 'Model year', pass: v.modelYear >= rs.modelYear.min && v.modelYear <= rs.modelYear.max, detail: `${v.modelYear} · window ${rs.modelYear.min}–${rs.modelYear.max}` },
    { label: 'Drivetrain', pass: rs.drivetrains.includes(v.drivetrain), detail: `${v.drivetrain} · allowed ${rs.drivetrains.join(', ')}` },
    { label: 'Aspiration', pass: rs.aspirations.includes(v.aspiration), detail: `${v.aspiration} · allowed ${rs.aspirations.join(', ')}` },
    { label: 'Fuel', pass: rs.fuels.includes(v.fuel), detail: `${v.fuel} · allowed ${rs.fuels.join(', ')}` },
    { label: 'Front tyre width', pass: v.frontTyreMm <= maxF, detail: `${v.frontTyreMm} mm · max ${maxF} mm` },
    { label: 'Rear tyre width', pass: v.rearTyreMm <= maxR, detail: `${v.rearTyreMm} mm · max ${maxR} mm` },
    { label: 'Quality points', pass: v.qualityPoints <= rs.maxQualityPoints, detail: `${v.qualityPoints >= 0 ? '+' : ''}${v.qualityPoints} · max +${rs.maxQualityPoints}` },
    { label: 'Price cap', pass: v.price <= rs.maxPrice, detail: `${usd(v.price)} · max ${usd(rs.maxPrice)}` },
  ]
}
