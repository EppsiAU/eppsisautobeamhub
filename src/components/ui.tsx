import Link from 'next/link'
import clsx from 'clsx'
import { ArrowUpRight } from 'lucide-react'
import type { CompEvent, EventStatus } from '@/lib/fixtures'
import { STATUS_LABEL, fmtRange } from '@/lib/format'
import { cdn } from '@/lib/img'
import { countryName } from '@/lib/countries'

export function StatusBadge({ status, className }: { status: EventStatus; className?: string }) {
  const tone = {
    registration: 'border-amber/60 text-amber',
    upcoming: 'border-line text-dust',
    live: 'border-signal bg-signal text-ink',
    completed: 'border-line-soft text-smoke',
  }[status]
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.16em]',
        tone,
        className,
      )}
    >
      {status === 'live' && <span className="live-dot size-1.5 rounded-full bg-ink" />}
      {status === 'registration' && <span className="size-1.5 rounded-full bg-amber" />}
      {STATUS_LABEL[status]}
    </span>
  )
}

export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={clsx('flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.22em] text-signal', className)}>
      <span className="h-px w-8 bg-signal" />
      {children}
    </p>
  )
}

export function SectionHeading({
  eyebrow,
  title,
  href,
  linkLabel,
}: {
  eyebrow: string
  title: string
  href?: string
  linkLabel?: string
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 className="mt-3 font-display text-4xl font-extrabold uppercase leading-none tracking-tight md:text-5xl">
          {title}
        </h2>
      </div>
      {href && (
        <Link
          href={href}
          className="group flex items-center gap-1.5 border-b border-line pb-1 text-sm text-dust transition-colors hover:border-signal hover:text-paper"
        >
          {linkLabel}
          <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  )
}

export function EventCard({ event, index = 0 }: { event: CompEvent; index?: number }) {
  const pct = Math.min(100, Math.round((event.registration.entries / Math.max(1, event.registration.maxEntries)) * 100))
  return (
    <Link
      href={`/events/${event.slug}`}
      style={{ animationDelay: `${index * 70}ms` }}
      className="rise group relative flex flex-col overflow-hidden border border-line bg-pit transition-colors hover:border-dust/50"
    >
      <div className="relative aspect-[16/8] overflow-hidden">
        <img
          src={cdn(event.image, 720, 360)}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover opacity-70 grayscale-[35%] transition-transform duration-700 group-hover:scale-[1.04] group-hover:opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-pit via-pit/30 to-transparent" />
        <div className="absolute left-4 top-4">
          <StatusBadge status={event.status} />
        </div>
        <span className="absolute bottom-3 right-4 font-mono text-[11px] uppercase tracking-widest text-dust">
          {event.discipline} · {event.className}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="font-mono text-[11px] uppercase tracking-widest text-smoke">{event.series}</p>
        <h3 className="mt-1 font-display text-3xl font-extrabold uppercase leading-[0.95] group-hover:text-signal">
          {event.name}
        </h3>
        <p className="mt-3 text-sm leading-relaxed text-dust">{event.blurb}</p>
        <div className="mt-auto flex items-center justify-between gap-4 pt-5 font-mono text-xs text-dust">
          <span className="tabular">{fmtRange(event.start, event.end)}</span>
          <span className="flex items-center gap-2 tabular">
            <span className="relative h-1 w-14 bg-line">
              <span className="absolute inset-y-0 left-0 bg-paper/70" style={{ width: `${pct}%` }} />
            </span>
            {event.registration.entries}/{event.registration.maxEntries}
          </span>
        </div>
      </div>
    </Link>
  )
}

export function TeamSwatch({ color, className }: { color: string; className?: string }) {
  return <span className={clsx('inline-block h-3.5 w-1', className)} style={{ background: color }} aria-hidden="true" />
}

/** Nationality flag (SVG via flag-icons, so it renders the same on every OS). Renders nothing when unset. */
export function Flag({ code, className }: { code: string | null | undefined; className?: string }) {
  const name = countryName(code)
  if (!code || !name) return null
  return (
    <span
      role="img"
      aria-label={name}
      title={name}
      className={clsx('fi shrink-0 bg-cover shadow-[0_0_0_1px_rgba(255,255,255,0.12)]', `fi-${code}`, className)}
    />
  )
}

export function PosCell({ pos }: { pos: number }) {
  return (
    <span
      className={clsx(
        'inline-flex size-7 items-center justify-center font-display text-lg font-extrabold tabular',
        pos === 1 && 'bg-signal text-ink',
        pos === 2 && 'bg-paper text-ink',
        pos === 3 && 'bg-amber/80 text-ink',
        pos > 3 && 'text-dust',
      )}
    >
      {pos}
    </span>
  )
}
