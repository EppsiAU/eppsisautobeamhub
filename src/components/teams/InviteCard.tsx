'use client'

import Link from 'next/link'
import { useActionState } from 'react'
import { Check, LoaderCircle, X } from 'lucide-react'
import { respondToInvite } from '@/app/actions/teams'
import type { FormState } from '@/app/actions/admin'
import { FormMessage } from '../admin/fields'
import { Flag } from '../ui'

export type InviteView = {
  id: number
  slug: string
  name: string
  nationality: string | null
  invitedBy: string | null
  members: number
}

/** A pending team invitation for the signed-in driver, with accept/decline. */
export function InviteCard({ invite, inTeam }: { invite: InviteView; inTeam: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(respondToInvite, {})
  return (
    <div className="border border-amber/40 bg-amber/5 p-4">
      <p className="text-sm text-dust">
        {invite.invitedBy ? `${invite.invitedBy} invited you to join` : 'You’re invited to join'}
      </p>
      <Link href={`/teams/${invite.slug}`} className="mt-1 flex items-center gap-2 font-display text-2xl font-extrabold uppercase leading-none hover:text-signal">
        <Flag code={invite.nationality} className="text-[14px]" />
        {invite.name}
      </Link>
      <p className="mt-1 font-mono text-[11px] text-smoke">
        {invite.members} member{invite.members === 1 ? '' : 's'}
      </p>
      <div className="mt-3">
        <FormMessage error={state.error} ok={state.ok} />
      </div>
      {inTeam && <p className="mt-2 text-xs text-smoke">Leave your current team to accept.</p>}
      <form action={action} className="mt-3 flex flex-wrap gap-2">
        <input type="hidden" name="inviteId" value={invite.id} />
        <button
          name="answer"
          value="accept"
          disabled={pending || inTeam}
          className="flex items-center gap-1.5 bg-signal px-3 py-2 text-sm font-medium text-ink hover:bg-paper disabled:opacity-50"
        >
          {pending ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />} Accept
        </button>
        <button
          name="answer"
          value="decline"
          disabled={pending}
          className="flex items-center gap-1.5 border border-line px-3 py-2 text-sm text-dust hover:border-dust hover:text-paper disabled:opacity-50"
        >
          <X className="size-4" /> Decline
        </button>
      </form>
    </div>
  )
}
