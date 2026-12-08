'use client'

import { startTransition, useActionState } from 'react'
import { LoaderCircle, Save } from 'lucide-react'
import { updateProfile, type ProfileState } from '@/app/actions/auth'
import { DISPLAY_MAX } from '@/lib/account-rules'
import { Field, FormMessage, inputCls, labelCls } from './admin/fields'
import { NationalitySelect } from './NationalitySelect'
import { PROFILE_CHANGED } from './SiteHeader'

export function ProfileForm({ displayName, nationality }: { displayName: string; nationality: string | null }) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(async (prev, fd) => {
    const next = await updateProfile(prev, fd)
    if (next.ok) window.dispatchEvent(new Event(PROFILE_CHANGED))
    return next
  }, {})

  return (
    <form
      // Submit manually so typed values survive a validation error (a plain form action resets fields).
      onSubmit={(e) => {
        e.preventDefault()
        const fd = new FormData(e.currentTarget)
        startTransition(() => action(fd))
      }}
      className="space-y-5"
    >
      <FormMessage error={state.error} ok={state.ok} />
      <Field
        label="Display name"
        name="displayName"
        autoComplete="nickname"
        required
        maxLength={DISPLAY_MAX}
        defaultValue={displayName}
        hint="Shown on entry lists, results and leaderboards. Your username stays the same."
      />
      <label className="block">
        <span className={labelCls}>Nationality</span>
        <NationalitySelect name="nationality" defaultValue={nationality ?? ''} className={inputCls} />
        <span className="mt-1.5 block text-xs text-smoke">Your flag appears next to your name on leaderboards.</span>
      </label>
      <button
        type="submit"
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 border border-signal px-4 py-3 font-display text-lg font-bold uppercase tracking-wider text-signal transition-colors hover:bg-signal hover:text-ink disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />} Save profile
      </button>
    </form>
  )
}
