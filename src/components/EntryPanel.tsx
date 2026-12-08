'use client'

import Link from 'next/link'
import { startTransition, useActionState, useState } from 'react'
import { LoaderCircle, LogIn, PenLine, Send, Undo2 } from 'lucide-react'
import { registerForEvent, updateEntry, withdrawEntry } from '@/app/actions/entries'
import type { FormState } from '@/app/actions/admin'
import { CAR_MAX, NOTES_MAX, type EntryStatus, type RegistrationState } from '@/lib/entry-rules'
import { Field, FormMessage, labelCls, TextArea } from './admin/fields'
import { EntryStatusBadge } from './EntryStatusBadge'
import { ConfirmButton } from './ConfirmButton'
import { VehicleFiles } from './VehicleFiles'
import type { VehicleFileView } from '@/lib/vehicle-file-rules'

export type PanelEntry = {
  id: number
  status: EntryStatus
  car: string
  team: string
  teamId: number | null
  notes: string
  reviewNote: string
}

const STATE_TEXT: Record<Exclude<RegistrationState, 'open'>, string> = {
  'not-yet': 'Registration not open yet',
  closed: 'Registration closed',
  full: 'Grid full',
}

/**
 * The registration box on an event page: sign-in prompt, entry form, or the driver's own entry with
 * edit/withdraw controls. All rules are re-checked by the server actions.
 */
export function EntryPanel({
  eventId,
  path,
  state,
  opens,
  signedIn,
  myTeam,
  entry,
  canEdit,
  canWithdraw,
  vehicle,
}: {
  eventId: number
  path: string
  state: RegistrationState
  opens: string
  signedIn: boolean
  /** The viewer's current team, if they're in one. */
  myTeam: string | null
  entry: PanelEntry | null
  canEdit: boolean
  canWithdraw: boolean
  /** The entry's vehicle files and whether new ones can be uploaded. */
  vehicle?: { files: VehicleFileView[]; canUpload: boolean; deadline: string }
}) {
  const [editing, setEditing] = useState(false)

  if (entry) {
    return (
      <div className="mt-6 border border-line bg-ink p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-dust">Your entry</p>
          <EntryStatusBadge status={entry.status} />
        </div>
        {editing ? (
          <EntryForm
            eventId={eventId}
            path={path}
            myTeam={myTeam}
            entry={entry}
            onDone={() => setEditing(false)}
          />
        ) : (
          <>
            <dl className="mt-3 space-y-1.5 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-smoke">Car</dt>
                <dd className="text-right text-paper">{entry.car}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-smoke">Team</dt>
                <dd className="text-right text-paper">{entry.team || 'Privateer'}</dd>
              </div>
            </dl>
            {entry.status === 'pending' && (
              <p className="mt-3 text-xs text-dust">The organisers will review your entry. It counts towards the grid meanwhile.</p>
            )}
            {entry.reviewNote && (
              <p className="mt-3 border-l-2 border-red/60 pl-3 text-sm text-dust">
                <span className="text-smoke">From the organisers: </span>
                {entry.reviewNote}
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              {canEdit && entry.status !== 'rejected' && (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="flex items-center gap-1.5 border border-line px-3 py-2 text-sm text-dust hover:border-dust hover:text-paper"
                >
                  <PenLine className="size-4" /> Change entry
                </button>
              )}
              {canWithdraw && entry.status !== 'rejected' && (
                <form action={withdrawEntry}>
                  <input type="hidden" name="entryId" value={entry.id} />
                  <ConfirmButton
                    message="Withdraw your entry? Your place goes back to the pool."
                    className="flex items-center gap-1.5 border border-line px-3 py-2 text-sm text-dust hover:border-red hover:text-red"
                  >
                    <Undo2 className="size-4" /> Withdraw
                  </ConfirmButton>
                </form>
              )}
            </div>
            {vehicle && entry.status !== 'rejected' && (
              <VehicleFiles entryId={entry.id} files={vehicle.files} canUpload={vehicle.canUpload} deadline={vehicle.deadline} />
            )}
          </>
        )}
        <Link href="/my-entries" className="mt-4 block font-mono text-[11px] uppercase tracking-widest text-smoke hover:text-signal">
          All my entries →
        </Link>
      </div>
    )
  }

  if (state !== 'open') {
    return (
      <p className="mt-6 border border-line px-4 py-3 text-center font-mono text-xs uppercase tracking-widest text-dust">
        {state === 'not-yet' ? `Opens ${opens}` : STATE_TEXT[state]}
      </p>
    )
  }

  if (!signedIn) {
    return (
      <Link
        href={`/sign-in?next=${encodeURIComponent(path)}`}
        className="mt-6 flex w-full items-center justify-center gap-2 bg-signal px-4 py-3.5 font-display text-lg font-extrabold uppercase tracking-wider text-ink transition-colors hover:bg-paper"
      >
        <LogIn className="size-5" /> Sign in to register
      </Link>
    )
  }

  return (
    <div className="mt-6">
      <p className="font-display text-2xl font-extrabold uppercase leading-none">Enter this event</p>
      <EntryForm eventId={eventId} path={path} myTeam={myTeam} entry={null} />
    </div>
  )
}

function EntryForm({
  eventId,
  path,
  myTeam,
  entry,
  onDone,
}: {
  eventId: number
  path: string
  myTeam: string | null
  entry: PanelEntry | null
  onDone?: () => void
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, fd) => {
    const next = entry ? await updateEntry(prev, fd) : await registerForEvent(prev, fd)
    if (next.ok) onDone?.()
    return next
  }, {})
  const defaultTeam = entry ? (entry.teamId !== null ? 'team' : 'privateer') : myTeam ? 'team' : 'privateer'

  return (
    <form
      // Submit manually so typed values survive a validation error.
      onSubmit={(e) => {
        e.preventDefault()
        const fd = new FormData(e.currentTarget)
        startTransition(() => action(fd))
      }}
      className="mt-4 space-y-4"
    >
      <input type="hidden" name="eventId" value={eventId} />
      <input type="hidden" name="next" value={path} />
      {entry && <input type="hidden" name="entryId" value={entry.id} />}
      <FormMessage error={state.error} ok={state.ok} />
      <Field
        label="Car"
        name="car"
        required
        maxLength={CAR_MAX}
        defaultValue={entry?.car}
        placeholder="e.g. Vortex GT-R Mk2"
        autoComplete="off"
      />
      {myTeam ? (
        <fieldset>
          <legend className={labelCls}>Team</legend>
          <div className="grid gap-2">
            {[
              { value: 'team', label: `Enter for ${myTeam}` },
              { value: 'privateer', label: 'Enter as a privateer' },
            ].map((o) => (
              <label key={o.value} className="flex cursor-pointer items-center gap-2.5 border border-line px-3 py-2 text-sm has-[:checked]:border-signal">
                <input type="radio" name="team" value={o.value} defaultChecked={defaultTeam === o.value} className="accent-signal" />
                {o.label}
              </label>
            ))}
          </div>
        </fieldset>
      ) : (
        <p className="text-xs text-smoke">
          You’ll enter as a privateer.{' '}
          <Link href="/teams" className="text-dust underline-offset-4 hover:text-signal hover:underline">
            Join a team
          </Link>{' '}
          to race under its name.
        </p>
      )}
      <TextArea
        label="Notes for the organisers"
        name="notes"
        rows={3}
        maxLength={NOTES_MAX}
        defaultValue={entry?.notes}
        hint="Optional — e.g. preferred race number or anything they should know."
      />
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className="flex flex-1 items-center justify-center gap-2 bg-signal px-4 py-3 font-display text-lg font-extrabold uppercase tracking-wider text-ink transition-colors hover:bg-paper active:translate-y-px disabled:cursor-wait disabled:opacity-70"
        >
          {pending ? <LoaderCircle className="size-5 animate-spin" /> : <Send className="size-5" />}
          {entry ? 'Save entry' : 'Register'}
        </button>
        {onDone && (
          <button type="button" onClick={onDone} className="px-3 text-sm text-dust hover:text-paper">
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
