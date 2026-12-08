'use client'

import { startTransition, useActionState, useRef, useState } from 'react'
import { KeyRound, LoaderCircle, PenLine, UserPlus } from 'lucide-react'
import { createAccount, resetPassword, updateAccountDetails, type FormState } from '@/app/actions/admin'
import {
  DISPLAY_MAX,
  PASSWORD_MAX,
  PASSWORD_MIN,
  USERNAME_MAX,
  USERNAME_MIN,
  USERNAME_PATTERN,
} from '@/lib/account-rules'
import { NationalitySelect } from '../NationalitySelect'
import { Field, FormMessage, inputCls, labelCls, Select } from './fields'

/** Submit without React's automatic form reset, then clear the fields only on success. */
function useKeepOnError(action: (fd: FormData) => void) {
  const ref = useRef<HTMLFormElement>(null)
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    startTransition(() => action(fd))
  }
  return { ref, onSubmit }
}

export function CreateAccountForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, fd) => {
    const next = await createAccount(prev, fd)
    if (next.ok) form.ref.current?.reset()
    return next
  }, {})
  const form = useKeepOnError(action)

  return (
    <form ref={form.ref} onSubmit={form.onSubmit} className="space-y-5">
      <FormMessage error={state.error} ok={state.ok} />
      <Field
        label="Username"
        name="username"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        required
        minLength={USERNAME_MIN}
        maxLength={USERNAME_MAX}
        pattern={USERNAME_PATTERN}
        hint={`${USERNAME_MIN}–${USERNAME_MAX} characters: letters, numbers, - and _.`}
      />
      <Field label="Display name" name="displayName" autoComplete="off" required maxLength={DISPLAY_MAX} />
      <label className="block">
        <span className={labelCls}>Nationality</span>
        <NationalitySelect name="nationality" defaultValue="" className={inputCls} />
      </label>
      <Field
        label="Temporary password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        minLength={PASSWORD_MIN}
        maxLength={PASSWORD_MAX}
        hint="Share it with them privately."
      />
      <Select
        label="Role"
        name="role"
        defaultValue="admin"
        options={[
          { value: 'admin', label: 'Admin — can manage events and accounts' },
          { value: 'user', label: 'Competitor' },
        ]}
      />
      <button
        type="submit"
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 bg-signal px-4 py-3 font-display text-lg font-extrabold uppercase tracking-wider text-ink transition-colors hover:bg-paper active:translate-y-px disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? <LoaderCircle className="size-5 animate-spin" /> : <UserPlus className="size-5" />}
        Create account
      </button>
    </form>
  )
}

export function ResetPasswordForm({ userId, username }: { userId: number; username: string }) {
  const [open, setOpen] = useState(false)
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, fd) => {
    const next = await resetPassword(prev, fd)
    if (next.ok) form.ref.current?.reset()
    return next
  }, {})
  const form = useKeepOnError(action)

  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 border border-line px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-widest text-dust hover:border-dust hover:text-paper"
      >
        <KeyRound className="size-3.5" /> Reset password
      </button>
    )

  return (
    <form ref={form.ref} onSubmit={form.onSubmit} className="mt-3 w-full space-y-3 sm:max-w-sm">
      <input type="hidden" name="id" value={userId} />
      <FormMessage error={state.error} ok={state.ok} />
      <Field
        label={`New password for @${username}`}
        name="password"
        type="password"
        autoComplete="new-password"
        required
        minLength={PASSWORD_MIN}
        maxLength={PASSWORD_MAX}
      />
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className="flex items-center gap-2 bg-paper px-3 py-2 text-sm font-medium text-ink hover:bg-signal disabled:opacity-70"
        >
          {pending && <LoaderCircle className="size-4 animate-spin" />} Set password
        </button>
        <button type="button" onClick={() => setOpen(false)} className="px-3 py-2 text-sm text-dust hover:text-paper">
          Close
        </button>
      </div>
    </form>
  )
}

export function EditDetailsForm({
  userId,
  username,
  displayName,
  nationality,
}: {
  userId: number
  username: string
  displayName: string
  nationality: string | null
}) {
  const [open, setOpen] = useState(false)
  const [state, action, pending] = useActionState<FormState, FormData>(updateAccountDetails, {})
  const form = useKeepOnError(action)

  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 border border-line px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-widest text-dust hover:border-dust hover:text-paper"
      >
        <PenLine className="size-3.5" /> Edit details
      </button>
    )

  return (
    <form ref={form.ref} onSubmit={form.onSubmit} className="mt-3 w-full space-y-3 sm:max-w-sm">
      <input type="hidden" name="id" value={userId} />
      <FormMessage error={state.error} ok={state.ok} />
      <Field
        label={`Display name for @${username}`}
        name="displayName"
        autoComplete="off"
        required
        maxLength={DISPLAY_MAX}
        defaultValue={displayName}
      />
      <label className="block">
        <span className={labelCls}>Nationality</span>
        <NationalitySelect name="nationality" defaultValue={nationality ?? ''} className={inputCls} />
      </label>
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className="flex items-center gap-2 bg-paper px-3 py-2 text-sm font-medium text-ink hover:bg-signal disabled:opacity-70"
        >
          {pending && <LoaderCircle className="size-4 animate-spin" />} Save details
        </button>
        <button type="button" onClick={() => setOpen(false)} className="px-3 py-2 text-sm text-dust hover:text-paper">
          Close
        </button>
      </div>
    </form>
  )
}
