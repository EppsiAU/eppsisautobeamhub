import type { Metadata } from 'next'
import Link from 'next/link'
import { count } from 'drizzle-orm'
import { ArrowUpRight, Copy, FilePlus2, Pencil } from 'lucide-react'
import { db } from '../../../../db'
import { events } from '../../../../db/schema'
import { requireAdmin } from '@/lib/auth'
import { listRulesets } from '@/lib/rulesets'
import { fmtDate } from '@/lib/format'
import { FormMessage } from '@/components/admin/fields'

export const metadata: Metadata = { title: 'Rulesets · Admin' }
export const dynamic = 'force-dynamic'

const btn =
  'flex items-center gap-1.5 border border-line px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-widest text-dust hover:border-dust hover:text-paper'

export default async function AdminRulesetsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; deleted?: string }>
}) {
  await requireAdmin('/admin/rulesets')
  const [{ saved, deleted }, list, uses] = await Promise.all([
    searchParams,
    listRulesets(),
    db.select({ id: events.rulesetId, n: count() }).from(events).groupBy(events.rulesetId),
  ])
  const usesOf = new Map(uses.map((u) => [u.id, u.n]))
  const savedRs = saved ? list.find((r) => r.id === saved) : undefined

  return (
    <div className="pt-10">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="font-display text-[clamp(2.75rem,7vw,5rem)] font-black uppercase leading-[0.88]">
            Rule<span className="text-dust">sets</span>
          </h1>
          <p className="mt-3 max-w-xl text-dust">
            Technical regulations that events race under. They drive the limits on event pages and the calculators on the
            tools page. Change a version label to publish a new revision with a change note.
          </p>
        </div>
        <Link
          href="/admin/rulesets/new"
          className="flex items-center gap-2 bg-signal px-5 py-3 font-display text-lg font-extrabold uppercase tracking-wider text-ink transition-colors hover:bg-paper"
        >
          <FilePlus2 className="size-5" /> New ruleset
        </Link>
      </div>

      <div className="mt-6 space-y-2">
        {savedRs && <FormMessage ok={`Saved “${savedRs.name}” (${savedRs.version}).`} />}
        {deleted && <FormMessage ok="Ruleset deleted." />}
      </div>

      {list.length === 0 ? (
        <div className="mt-8 flex flex-col items-center border border-dashed border-line px-6 py-20 text-center">
          <p className="font-display text-3xl font-extrabold uppercase">No rulesets yet</p>
          <p className="mt-2 max-w-sm text-sm text-dust">Events need a ruleset, so create one before your first event.</p>
          <Link href="/admin/rulesets/new" className="mt-6 border border-paper/40 px-4 py-2 text-sm hover:border-paper">
            Create a ruleset
          </Link>
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto border border-line">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="border-b border-line bg-pit text-left font-mono text-[10px] uppercase tracking-widest text-smoke">
                <th className="px-4 py-3 font-normal">Ruleset</th>
                <th className="px-4 py-3 font-normal">Version</th>
                <th className="px-4 py-3 font-normal">Key limits</th>
                <th className="px-4 py-3 font-normal">Events</th>
                <th className="px-4 py-3 text-right font-normal">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {list.map((r) => (
                <tr key={r.id} className="border-b border-line-soft last:border-0 hover:bg-pit">
                  <td className="px-4 py-3">
                    <Link href={`/admin/rulesets/${r.id}`} className="font-display text-xl font-extrabold uppercase leading-none hover:text-signal">
                      {r.name}
                    </Link>
                    <p className="mt-1 font-mono text-[11px] text-smoke">{r.id}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="border border-line px-2 py-0.5 font-mono text-xs text-dust">{r.version}</span>
                    {r.history[0] && <p className="mt-1.5 font-mono text-[11px] text-smoke">{fmtDate(r.history[0].date)}</p>}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs tabular text-dust">
                    {r.maxHpPerTonne} hp/t · ≥{r.minWeightKg} kg · ≤{(r.maxDisplacementCc / 1000).toFixed(1)} L
                  </td>
                  <td className="px-4 py-3 font-mono text-xs tabular text-dust">{usesOf.get(r.id) ?? 0}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Link href={`/admin/rulesets/${r.id}`} className={btn}>
                        <Pencil className="size-3.5" /> Edit
                      </Link>
                      <Link href={`/admin/rulesets/new?from=${r.id}`} className={btn}>
                        <Copy className="size-3.5" /> Duplicate
                      </Link>
                      <Link href={`/tools?ruleset=${r.id}`} className={btn}>
                        Tools <ArrowUpRight className="size-3.5" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
