'use client'

import { useState } from 'react'
import { MessageSquare } from 'lucide-react'
import type { EventStatus } from '@/lib/fixtures'
import { DISCORD_URL } from '@/lib/fixtures'

export function RegisterButton({ status, opens }: { status: EventStatus; opens: string }) {
  const [asked, setAsked] = useState(false)

  if (status === 'completed' || status === 'live') {
    return (
      <p className="mt-6 border border-line-soft px-4 py-3 text-center font-mono text-xs uppercase tracking-widest text-smoke">
        Registration closed
      </p>
    )
  }
  if (status === 'upcoming') {
    return (
      <p className="mt-6 border border-line px-4 py-3 text-center font-mono text-xs uppercase tracking-widest text-dust">
        Opens {opens}
      </p>
    )
  }
  return (
    <div className="mt-6">
      <button
        onClick={() => setAsked(true)}
        className="w-full bg-signal px-4 py-3.5 font-display text-lg font-extrabold uppercase tracking-wider text-ink transition-colors hover:bg-paper active:translate-y-px"
      >
        Register for this event
      </button>
      {asked && (
        <div role="status" className="rise mt-3 border border-amber/40 bg-amber/5 p-4 text-sm text-dust">
          Online entry is on the way. Until then, post your entry in{' '}
          <span className="font-mono text-paper">#registrations</span> on the Eppsi&apos;s Autobeam Hub Discord.
          <a
            href={DISCORD_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-3 flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-amber hover:text-paper"
          >
            <MessageSquare className="size-4" /> Open Discord
          </a>
        </div>
      )}
    </div>
  )
}
