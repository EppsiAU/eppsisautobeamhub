'use client'

import { startTransition, useActionState } from 'react'
import { LoaderCircle, Save, UsersRound } from 'lucide-react'
import { createTeam, updateTeam } from '@/app/actions/teams'
import type { FormState } from '@/app/actions/admin'
import { TEAM_DESCRIPTION_MAX, TEAM_NAME_MAX, TEAM_NAME_MIN } from '@/lib/team-rules'
import { Field, FormMessage, inputCls, labelCls, TextArea } from '../admin/fields'
import { NationalitySelect } from '../NationalitySelect'

export type TeamFormValues = { id?: number; name: string; nationality: string | null; description: string }

/** Create a team (no id) or edit one. */
export function TeamForm({ initial }: { initial: TeamFormValues }) {
  const [state, action, pending] = useActionState<FormState, FormData>(initial.id ? updateTeam : createTeam, {})
  return (
    <form
      // Submit manually so typed values survive a validation error.
      onSubmit={(e) => {
        e.preventDefault()
        const fd = new FormData(e.currentTarget)
        startTransition(() => action(fd))
      }}
      className="space-y-5"
    >
      {initial.id && <input type="hidden" name="teamId" value={initial.id} />}
      <FormMessage error={state.error} ok={state.ok} />
      <Field
        label="Team name"
        name="name"
        required
        minLength={TEAM_NAME_MIN}
        maxLength={TEAM_NAME_MAX}
        defaultValue={initial.name}
        autoComplete="off"
        hint="Must be unique. Results entered under this name count towards the team."
      />
      <label className="block">
        <span className={labelCls}>Base country</span>
        <NationalitySelect name="nationality" defaultValue={initial.nationality ?? ''} className={inputCls} />
      </label>
      <TextArea
        label="About the team"
        name="description"
        rows={5}
        maxLength={TEAM_DESCRIPTION_MAX}
        defaultValue={initial.description}
        hint="Optional. Shown on the team’s public page."
      />
      <button
        type="submit"
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 bg-signal px-4 py-3 font-display text-lg font-extrabold uppercase tracking-wider text-ink transition-colors hover:bg-paper active:translate-y-px disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? (
          <LoaderCircle className="size-5 animate-spin" />
        ) : initial.id ? (
          <Save className="size-5" />
        ) : (
          <UsersRound className="size-5" />
        )}
        {initial.id ? 'Save team' : 'Create team'}
      </button>
    </form>
  )
}
