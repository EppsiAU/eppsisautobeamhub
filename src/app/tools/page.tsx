import type { Metadata } from 'next'
import { listRulesets } from '@/lib/rulesets'
import { Eyebrow } from '@/components/ui'
import { Toolbox } from '@/components/Toolbox'

export const metadata: Metadata = { title: 'Calculators & Tools' }
// Rulesets are edited by admins, so read them per request.
export const dynamic = 'force-dynamic'

export default async function ToolsPage({ searchParams }: { searchParams: Promise<{ ruleset?: string }> }) {
  const [{ ruleset }, rulesets] = await Promise.all([searchParams, listRulesets()])
  const initial = rulesets.some((r) => r.id === ruleset) ? ruleset! : rulesets[0]?.id
  return (
    <div className="mx-auto max-w-7xl px-5 pt-16 md:px-8">
      <Eyebrow>Calculators & tools</Eyebrow>
      <h1 className="mt-4 font-display text-[clamp(3rem,8vw,6rem)] font-black uppercase leading-[0.88]">
        Scrutineering, <span className="text-dust">before</span>
        <br />
        you submit.
      </h1>
      <p className="mt-5 max-w-xl text-dust">
        Pick a ruleset, plug in your numbers from Automation, and see exactly where your car stands against the power
        cap, tyre allowance and eligibility rules.
      </p>
      {initial ? (
        <Toolbox key={initial} rulesets={rulesets} initialRuleset={initial} />
      ) : (
        <div className="mt-12 border border-dashed border-line px-6 py-20 text-center">
          <p className="font-display text-3xl font-extrabold uppercase">No rulesets published</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-dust">The calculators come alive once a technical ruleset is published.</p>
        </div>
      )}
    </div>
  )
}
