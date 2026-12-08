import type { Metadata } from 'next'
import { rulesets } from '@/lib/fixtures'
import { Eyebrow } from '@/components/ui'
import { Toolbox } from '@/components/Toolbox'

export const metadata: Metadata = { title: 'Calculators & Tools' }

export default async function ToolsPage({ searchParams }: { searchParams: Promise<{ ruleset?: string }> }) {
  const { ruleset } = await searchParams
  const initial = rulesets.some((r) => r.id === ruleset) ? ruleset! : rulesets[0].id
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
      <Toolbox key={initial} initialRuleset={initial} />
    </div>
  )
}
