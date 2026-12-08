import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { EventForm, type EventFormValues } from '@/components/admin/EventForm'
import { rulesetLabels } from '@/lib/rulesets'
import { today } from '@/lib/format'
import { EVENT_IMAGES } from '@/lib/event-rules'

import { requireStaff } from '@/lib/auth'

export const dynamic = 'force-dynamic'

const plus = (iso: string, days: number) => {
  const d = new Date(iso + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export default async function NewEventPage() {
  await requireStaff('/admin/events/new')
  const rulesets = await rulesetLabels()
  const t = today()
  const start = plus(t, 42)
  const initial: EventFormValues = {
    name: '',
    slug: '',
    series: '',
    discipline: 'Circuit',
    className: '',
    status: 'upcoming',
    startDate: start,
    endDate: start,
    regOpens: t,
    regCloses: plus(t, 28),
    submissionDeadline: plus(t, 35),
    maxEntries: 20,
    rulesetId: rulesets[0]?.id ?? '',
    venueSummary: '',
    image: EVENT_IMAGES[0].src,
    blurb: '',
    description: '',
    organisers: '',
    doublePoints: false,
    rounds: [{ id: null, results: 0, name: 'Round 1', venue: '', date: start, laps: null, completed: false }],
  }
  return (
    <div className="pt-8">
      <Link href="/admin" className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-dust hover:text-paper">
        <ArrowLeft className="size-4" /> All events
      </Link>
      <h1 className="mt-6 font-display text-[clamp(2.75rem,7vw,5rem)] font-black uppercase leading-[0.88]">New event</h1>
      <div className="mt-10">
        <EventForm initial={initial} rulesets={rulesets} />
      </div>
    </div>
  )
}
