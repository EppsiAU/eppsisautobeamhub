import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { getRulesetById } from '@/lib/rulesets'
import { ALL_DRIVETRAINS, type Ruleset } from '@/lib/fixtures'
import { DEFAULT_TECH } from '@/lib/tech'
import { RulesetForm } from '@/components/admin/RulesetForm'

export const dynamic = 'force-dynamic'

const BLANK: Ruleset = {
  id: '',
  name: '',
  version: 'rev A',
  summary: '',
  maxHpPerTonne: 250,
  minWeightKg: 1000,
  maxDisplacementCc: 3000,
  tyre: { frontBaseMm: 225, rearBaseMm: 235, refWeightKg: 1000, perHundredKgMm: 10, maxMm: 285 },
  modelYear: { min: 2000, max: 2026 },
  drivetrains: [...ALL_DRIVETRAINS],
  aspirations: ['Naturally aspirated', 'Turbocharged'],
  fuels: ['Super unleaded'],
  maxQualityPoints: 0,
  maxPrice: 50000,
  gameVersion: '',
  tech: DEFAULT_TECH,
  history: [],
}

export default async function NewRulesetPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  await requireAdmin('/admin/rulesets/new')
  const { from } = await searchParams
  const source = from ? await getRulesetById(from) : undefined
  const initial: Ruleset = source ? { ...source, id: '', name: `${source.name} (copy)`, version: 'rev A', history: [] } : BLANK

  return (
    <div className="pt-8">
      <Link href="/admin/rulesets" className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-dust hover:text-paper">
        <ArrowLeft className="size-4" /> All rulesets
      </Link>
      <h1 className="mt-6 font-display text-[clamp(2.75rem,7vw,5rem)] font-black uppercase leading-[0.88]">New ruleset</h1>
      {source && <p className="mt-3 text-dust">Starting from a copy of {source.name} {source.version}.</p>}
      <div className="mt-10">
        <RulesetForm key={from ?? 'blank'} initial={initial} editing={false} />
      </div>
    </div>
  )
}
