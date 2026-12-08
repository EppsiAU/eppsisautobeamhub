import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { asc, eq } from 'drizzle-orm'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { db } from '../../../../../db'
import { events, rulesets } from '../../../../../db/schema'
import { requireAdmin } from '@/lib/auth'
import { toRuleset } from '@/lib/rulesets'
import { DeleteRulesetButton, RulesetForm } from '@/components/admin/RulesetForm'

export const metadata: Metadata = { title: 'Edit ruleset · Admin' }
export const dynamic = 'force-dynamic'

export default async function EditRulesetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await requireAdmin(`/admin/rulesets/${id}`)
  const [[row], used] = await Promise.all([
    db.select().from(rulesets).where(eq(rulesets.id, id)).limit(1),
    db.select({ id: events.id, name: events.name }).from(events).where(eq(events.rulesetId, id)).orderBy(asc(events.startDate)),
  ])
  if (!row) notFound()
  const rs = toRuleset(row)

  return (
    <div className="pt-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/admin/rulesets" className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-dust hover:text-paper">
          <ArrowLeft className="size-4" /> All rulesets
        </Link>
        <Link href={`/tools?ruleset=${rs.id}`} className="inline-flex items-center gap-1.5 text-sm text-dust hover:text-signal">
          Open in calculators <ArrowUpRight className="size-4" />
        </Link>
      </div>
      <div className="mt-6 flex flex-wrap items-baseline gap-4">
        <h1 className="font-display text-[clamp(2.75rem,7vw,5rem)] font-black uppercase leading-[0.88]">{rs.name}</h1>
        <span className="border border-line px-2 py-0.5 font-mono text-sm text-dust">{rs.version}</span>
      </div>
      <div className="mt-10">
        <RulesetForm key={row.updatedAt.toISOString()} initial={rs} editing />
      </div>
      <section className="mt-16 grid gap-6 border border-red/30 p-6 md:grid-cols-[1fr_auto] md:items-start">
        <div>
          <p className="font-display text-2xl font-extrabold uppercase">Danger zone</p>
          {used.length ? (
            <p className="mt-1 text-sm text-dust">
              Used by {used.map((e, i) => (
                <span key={e.id}>
                  {i > 0 && ', '}
                  <Link href={`/admin/events/${e.id}`} className="text-paper underline-offset-2 hover:underline">
                    {e.name}
                  </Link>
                </span>
              ))}
              . Move {used.length === 1 ? 'that event' : 'those events'} to another ruleset before deleting this one.
            </p>
          ) : (
            <p className="mt-1 text-sm text-dust">No events use this ruleset, so it can be deleted.</p>
          )}
        </div>
        <DeleteRulesetButton id={rs.id} name={rs.name} uses={used.length} />
      </section>
    </div>
  )
}
