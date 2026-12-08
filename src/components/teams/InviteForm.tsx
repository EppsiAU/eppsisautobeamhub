'use client'

import { startTransition, useActionState, useRef } from 'react'
import { LoaderCircle, UserPlus } from 'lucide-react'
import { inviteMember } from '@/app/actions/teams'
import type { FormState } from '@/app/actions/admin'
import { USERNAME_MAX } from '@/lib/account-rules'
import { FormMessage, inputCls } from '../admin/fields'

export function InviteForm({ teamId }: { teamId: number }) {
  const ref = useRef<HTMLFormElement>(null)
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, fd) => {
    const next = await inviteMember(prev, fd)
    if (next.ok) ref.current?.reset()
    return next
  }, {})
  return (
    <form
      ref={ref}
      onSubmit={(e) => {
        e.preventDefault()
        const fd = new FormData(e.currentTarget)
        startTransition(() => action(fd))
      }}
      className="space-y-3"
    >
      <input type="hidden" name="teamId" value={teamId} />
      <FormMessage error={state.error} ok={state.ok} />
      <div className="flex gap-2">
        <label className="min-w-0 flex-1">
          <span className="sr-only">Username to invite</span>
          <input
            name="username"
            required
            maxLength={USERNAME_MAX + 1}
            placeholder="@username"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            className={inputCls}
          />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="flex items-center gap-2 bg-paper px-4 text-sm font-medium text-ink hover:bg-signal disabled:opacity-70"
        >
          {pending ? <LoaderCircle className="size-4 animate-spin" /> : <UserPlus className="size-4" />} Invite
        </button>
      </div>
      <p className="text-xs text-smoke">Drivers find the invitation on their account page and on the teams page.</p>
    </form>
  )
}
