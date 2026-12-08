import { asc, eq } from 'drizzle-orm'
import { db } from '../../db'
import { rulesets, type RulesetRow } from '../../db/schema'
import type { Ruleset } from './fixtures'
import { normaliseTech } from './tech'

export function toRuleset(r: RulesetRow): Ruleset {
  return {
    id: r.id,
    name: r.name,
    version: r.version,
    summary: r.summary,
    maxHpPerTonne: r.maxHpPerTonne,
    minWeightKg: r.minWeightKg,
    maxDisplacementCc: r.maxDisplacementCc,
    tyre: {
      frontBaseMm: r.tyreFrontBaseMm,
      rearBaseMm: r.tyreRearBaseMm,
      refWeightKg: r.tyreRefWeightKg,
      perHundredKgMm: r.tyrePerHundredKgMm,
      maxMm: r.tyreMaxMm,
    },
    modelYear: { min: r.modelYearMin, max: r.modelYearMax },
    drivetrains: r.drivetrains,
    aspirations: r.aspirations,
    fuels: r.fuels,
    maxQualityPoints: r.maxQualityPoints,
    maxPrice: r.maxPrice,
    gameVersion: r.gameVersion,
    tech: normaliseTech(r.tech),
    history: r.history,
  }
}

export async function listRulesets(): Promise<Ruleset[]> {
  return (await db.select().from(rulesets).orderBy(asc(rulesets.name))).map(toRuleset)
}

export async function getRulesetById(id: string): Promise<Ruleset | undefined> {
  const [row] = await db.select().from(rulesets).where(eq(rulesets.id, id)).limit(1)
  return row ? toRuleset(row) : undefined
}

/** Name and version for every ruleset, for labels and pickers. */
export async function rulesetLabels() {
  return db.select({ id: rulesets.id, name: rulesets.name, version: rulesets.version }).from(rulesets).orderBy(asc(rulesets.name))
}
