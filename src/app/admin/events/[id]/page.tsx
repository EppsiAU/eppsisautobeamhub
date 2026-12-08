import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { EventForm } from '@/components/admin/EventForm'
import { DeleteEventButton } from '@/components/admin/DeleteEventButton'
import { getEventForEdit } from '@/lib/events'

import { requireAdmin } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await requireAdmin(`/admin/events/${id}`)
  const num = Number(id)
  const found = Number.isInteger(num) && num > 0 ? await getEventForEdit(num) : undefined
  if (!found) notFound()
  const { event: e, rounds } = found

  return (
    <div className="pt-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/admin" className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-dust hover:text-paper">
          <ArrowLeft className="size-4" /> All events
        </Link>
        <Link href={`/events/${e.slug}`} className="inline-flex items-center gap-1.5 text-sm text-dust hover:text-signal">
          View public page <ArrowUpRight className="size-4" />
        </Link>
      </div>
      <h1 className="mt-6 font-display text-[clamp(2.75rem,7vw,5rem)] font-black uppercase leading-[0.88]">{e.name}</h1>
      <div className="mt-10">
        <EventForm
          key={e.updatedAt.toISOString()}
          initial={{
            id: e.id,
            name: e.name,
            slug: e.slug,
            series: e.series,
            discipline: e.discipline,
            className: e.className,
            status: e.status,
            startDate: e.startDate,
            endDate: e.endDate,
            regOpens: e.regOpens,
            regCloses: e.regCloses,
            submissionDeadline: e.submissionDeadline,
            maxEntries: e.maxEntries,
            rulesetId: e.rulesetId,
            venueSummary: e.venueSummary,
            image: e.image,
            blurb: e.blurb,
            description: e.description,
            organisers: e.organisers.join('\n'),
            doublePoints: e.pointsMultiplier > 1,
            rounds: rounds.map((r) => ({
              name: r.name,
              venue: r.venue,
              date: r.date,
              laps: r.laps,
              completed: r.status === 'completed',
            })),
          }}
        />
      </div>
      <section className="mt-16 grid gap-6 border border-red/30 p-6 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <p className="font-display text-2xl font-extrabold uppercase">Danger zone</p>
          <p className="mt-1 text-sm text-dust">Deleting removes the event and its schedule from the site immediately.</p>
        </div>
        <DeleteEventButton id={e.id} name={e.name} />
      </section>
    </div>
  )
}
