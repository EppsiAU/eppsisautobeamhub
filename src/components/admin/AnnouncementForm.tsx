'use client'

import { startTransition, useActionState } from 'react'
import { LoaderCircle, Megaphone, Save } from 'lucide-react'
import type { FormState } from '@/app/actions/admin'
import { saveAnnouncement } from '@/app/actions/announcements'
import { ANNOUNCEMENT_TAGS, BODY_MAX, TITLE_MAX } from '@/lib/announcement-rules'
import type { Announcement } from '@/lib/fixtures'
import { Field, Fieldset, FormMessage, Select, TextArea } from './fields'

export function AnnouncementForm({
  initial,
  events,
}: {
  initial: Announcement | null
  events: { id: number; name: string }[]
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveAnnouncement, {})

  return (
    <form
      // Submitting manually keeps typed values in place when the server sends back an error.
      onSubmit={(e) => {
        e.preventDefault()
        const fd = new FormData(e.currentTarget)
        startTransition(() => action(fd))
      }}
      className="space-y-8"
    >
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <FormMessage error={state.error} ok={state.ok} />

      <Fieldset title="Announcement" intro="Shown on the home page and the announcements archive.">
        <Field label="Title" name="title" required maxLength={TITLE_MAX} defaultValue={initial?.title} autoComplete="off" />
        <div className="grid gap-5 sm:grid-cols-2">
          <Select
            label="Type"
            name="tag"
            defaultValue={initial?.tag ?? 'General'}
            options={ANNOUNCEMENT_TAGS.map((t) => ({ value: t, label: t }))}
          />
          <Select
            label="Event"
            name="eventId"
            defaultValue={initial?.eventId ? String(initial.eventId) : ''}
            hint="Optional — linked announcements also appear on that event’s page."
            options={[{ value: '', label: 'Not about a specific event' }, ...events.map((e) => ({ value: String(e.id), label: e.name }))]}
          />
        </div>
        <TextArea
          label="Message"
          name="body"
          required
          rows={10}
          maxLength={BODY_MAX}
          defaultValue={initial?.body}
          hint="Leave a blank line between paragraphs."
        />
        <label className="flex cursor-pointer items-start gap-3 border border-line px-4 py-3 has-[:checked]:border-signal">
          <input type="checkbox" name="pinned" defaultChecked={initial?.pinned} className="mt-1 accent-signal" />
          <span>
            <span className="block text-sm text-paper">Pin to the top</span>
            <span className="block text-xs text-smoke">Pinned announcements stay above newer ones until you unpin them.</span>
          </span>
        </label>
      </Fieldset>

      <div className="flex justify-end border-t border-line pt-6">
        <button
          type="submit"
          disabled={pending}
          className="flex items-center gap-2 bg-signal px-6 py-3 font-display text-lg font-extrabold uppercase tracking-wider text-ink transition-colors hover:bg-paper active:translate-y-px disabled:cursor-wait disabled:opacity-70"
        >
          {pending ? <LoaderCircle className="size-5 animate-spin" /> : initial ? <Save className="size-5" /> : <Megaphone className="size-5" />}
          {initial ? 'Save changes' : 'Publish'}
        </button>
      </div>
    </form>
  )
}
