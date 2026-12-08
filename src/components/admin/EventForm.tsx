'use client'

import { startTransition, useActionState, useState } from 'react'
import clsx from 'clsx'
import { ArrowDown, ArrowUp, LoaderCircle, Plus, Save, Trash2 } from 'lucide-react'
import { saveEvent, type FormState } from '@/app/actions/admin'
import { DISCIPLINES, EVENT_STATUSES, rulesets } from '@/lib/fixtures'
import { STATUS_LABEL } from '@/lib/format'
import { cdn } from '@/lib/img'
import { BLURB_MAX, EVENT_IMAGES, NAME_MAX, ROUNDS_MAX, slugify } from '@/lib/event-rules'
import { Field, Fieldset, FormMessage, inputCls, labelCls, Select, TextArea } from './fields'

export type EventFormValues = {
  id?: number
  name: string
  slug: string
  series: string
  discipline: string
  className: string
  status: string
  startDate: string
  endDate: string
  regOpens: string
  regCloses: string
  submissionDeadline: string
  maxEntries: number
  rulesetId: string
  venueSummary: string
  image: string
  blurb: string
  description: string
  organisers: string
  doublePoints: boolean
  rounds: { name: string; venue: string; date: string; laps: number | null; completed: boolean }[]
}

type RoundDraft = { key: number; name: string; venue: string; date: string; laps: string; completed: boolean }

let nextKey = 1
const draft = (r: Omit<RoundDraft, 'key'>): RoundDraft => ({ ...r, key: nextKey++ })

const addDays = (iso: string, days: number) => {
  const d = new Date(iso + 'T12:00:00Z')
  if (Number.isNaN(d.getTime())) return ''
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export function EventForm({ initial }: { initial: EventFormValues }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveEvent, {})
  const [name, setName] = useState(initial.name)
  const [slug, setSlug] = useState(initial.slug)
  const [image, setImage] = useState(initial.image)
  const [rounds, setRounds] = useState<RoundDraft[]>(() =>
    initial.rounds.map((r) => draft({ ...r, laps: r.laps == null ? '' : String(r.laps) })),
  )
  const editing = initial.id !== undefined

  const update = (key: number, patch: Partial<RoundDraft>) =>
    setRounds((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  const move = (i: number, dir: -1 | 1) =>
    setRounds((rs) => {
      const j = i + dir
      if (j < 0 || j >= rs.length) return rs
      const copy = [...rs]
      ;[copy[i], copy[j]] = [copy[j], copy[i]]
      return copy
    })
  const addRound = () =>
    setRounds((rs) => {
      const last = rs[rs.length - 1]
      return [
        ...rs,
        draft({
          name: `Round ${rs.length + 1}`,
          venue: last?.venue ?? '',
          date: last ? addDays(last.date, 14) : initial.startDate,
          laps: last?.laps ?? '',
          completed: false,
        }),
      ]
    })

  const roundsJson = JSON.stringify(
    rounds.map(({ name, venue, date, laps, completed }) => ({ name, venue, date, laps, completed })),
  )

  return (
    <form
      // Submitting manually keeps typed values in place when the server sends back an error
      // (a plain form action would reset every field).
      onSubmit={(e) => {
        e.preventDefault()
        const fd = new FormData(e.currentTarget)
        startTransition(() => action(fd))
      }}
      className="space-y-10"
    >
      {editing && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="rounds" value={roundsJson} />

      <Fieldset title="Basics" intro="What the event is called and where it sits on the calendar.">
        <Field
          label="Event name"
          name="name"
          required
          maxLength={NAME_MAX}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Winter GT Championship"
        />
        <Field
          label="URL slug"
          name="slug"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          placeholder={slugify(name) || 'generated-from-the-name'}
          hint={`Page address: /events/${slugify(slug || name) || '…'}${editing ? ' — changing it breaks old links.' : ' — leave blank to use the name.'}`}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Series" name="series" defaultValue={initial.series} maxLength={80} placeholder="e.g. 2027 Championship, Single event" />
          <Field label="Class" name="className" defaultValue={initial.className} maxLength={40} placeholder="e.g. GT, Hatch 1.6" />
          <Select
            label="Discipline"
            name="discipline"
            defaultValue={initial.discipline}
            options={DISCIPLINES.map((d) => ({ value: d, label: d }))}
          />
          <Select
            label="Status"
            name="status"
            defaultValue={initial.status}
            options={EVENT_STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] }))}
            hint="“In progress” features the event on the home page."
          />
        </div>
      </Fieldset>

      <Fieldset title="Dates & entry" intro="All dates are calendar days. Registration controls arrive with online entry.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Starts" name="startDate" type="date" required defaultValue={initial.startDate} />
          <Field label="Ends" name="endDate" type="date" required defaultValue={initial.endDate} />
          <Field label="Registration opens" name="regOpens" type="date" required defaultValue={initial.regOpens} />
          <Field label="Registration closes" name="regCloses" type="date" required defaultValue={initial.regCloses} />
          <Field
            label="Vehicle files due"
            name="submissionDeadline"
            type="date"
            required
            defaultValue={initial.submissionDeadline}
          />
          <Field
            label="Maximum entries"
            name="maxEntries"
            type="number"
            min={1}
            max={500}
            required
            defaultValue={initial.maxEntries}
          />
        </div>
      </Fieldset>

      <Fieldset title="Rules & scoring">
        <Select
          label="Technical ruleset"
          name="rulesetId"
          defaultValue={initial.rulesetId}
          options={rulesets.map((r) => ({ value: r.id, label: `${r.name} · ${r.version}` }))}
        />
        <label className="flex items-start gap-3 border border-line bg-ink p-4">
          <input type="checkbox" name="doublePoints" defaultChecked={initial.doublePoints} className="mt-1 size-4 accent-signal" />
          <span>
            <span className="block text-paper">Double points</span>
            <span className="block text-sm text-smoke">
              Scores 50-36-30-24-20-16-12-8-4-2 instead of the standard table. Typical for endurance races.
            </span>
          </span>
        </label>
      </Fieldset>

      <Fieldset title="Presentation" intro="How the event looks on cards and its own page.">
        <div>
          <span className={labelCls}>Header image</span>
          <div className="grid grid-cols-3 gap-2">
            {EVENT_IMAGES.map((img) => (
              <label
                key={img.src}
                className={clsx(
                  'group relative cursor-pointer overflow-hidden border-2 transition-colors',
                  image === img.src ? 'border-signal' : 'border-line hover:border-dust/60',
                )}
              >
                <input
                  type="radio"
                  name="image"
                  value={img.src}
                  checked={image === img.src}
                  onChange={() => setImage(img.src)}
                  className="sr-only"
                />
                <img src={cdn(img.src, 320, 160)} alt="" className="aspect-[2/1] w-full object-cover" loading="lazy" />
                <span className="block bg-ink px-2 py-1.5 font-mono text-[10px] uppercase tracking-widest text-dust">
                  {img.label}
                </span>
              </label>
            ))}
          </div>
        </div>
        <Field
          label="Venue summary"
          name="venueSummary"
          defaultValue={initial.venueSummary}
          maxLength={160}
          placeholder="e.g. Six rounds · Hirochi Raceway, West Coast USA"
        />
        <TextArea
          label="Short summary"
          name="blurb"
          rows={2}
          maxLength={BLURB_MAX}
          defaultValue={initial.blurb}
          hint={`Shown on event cards. Up to ${BLURB_MAX} characters.`}
        />
        <TextArea
          label="Description"
          name="description"
          rows={6}
          defaultValue={initial.description}
          hint="Shown in the event overview. Leave a blank line between paragraphs."
        />
        <TextArea
          label="Organisers"
          name="organisers"
          rows={2}
          defaultValue={initial.organisers}
          hint="One per line, or separated by commas."
        />
      </Fieldset>

      <Fieldset title="Schedule" intro="Rounds are numbered in the order listed. Tick a round once it has been run.">
        {rounds.length === 0 && (
          <p className="border border-dashed border-line p-6 text-center text-sm text-dust">No rounds yet — add the first one.</p>
        )}
        <ol className="space-y-3">
          {rounds.map((r, i) => (
            <li key={r.key} className="border border-line bg-ink p-4">
              <div className="flex items-center justify-between gap-3">
                <span className="font-display text-2xl font-black text-signal">R{i + 1}</span>
                <div className="flex items-center gap-1">
                  <IconBtn label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
                    <ArrowUp className="size-4" />
                  </IconBtn>
                  <IconBtn label="Move down" disabled={i === rounds.length - 1} onClick={() => move(i, 1)}>
                    <ArrowDown className="size-4" />
                  </IconBtn>
                  <IconBtn label={`Remove round ${i + 1}`} onClick={() => setRounds((rs) => rs.filter((x) => x.key !== r.key))}>
                    <Trash2 className="size-4" />
                  </IconBtn>
                </div>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-[1.2fr_1.2fr_150px_90px]">
                <RoundInput label="Name" value={r.name} onChange={(v) => update(r.key, { name: v })} maxLength={80} required />
                <RoundInput label="Venue" value={r.venue} onChange={(v) => update(r.key, { venue: v })} maxLength={120} />
                <RoundInput label="Date" type="date" value={r.date} onChange={(v) => update(r.key, { date: v })} required />
                <RoundInput label="Laps" type="number" min={1} value={r.laps} onChange={(v) => update(r.key, { laps: v })} />
              </div>
              <label className="mt-3 inline-flex items-center gap-2 text-sm text-dust">
                <input
                  type="checkbox"
                  checked={r.completed}
                  onChange={(e) => update(r.key, { completed: e.target.checked })}
                  className="size-4 accent-signal"
                />
                Completed
              </label>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={addRound}
          disabled={rounds.length >= ROUNDS_MAX}
          className="flex items-center justify-center gap-2 border border-dashed border-line px-4 py-3 text-sm text-dust transition-colors hover:border-signal hover:text-paper disabled:opacity-50"
        >
          <Plus className="size-4" /> Add round
        </button>
      </Fieldset>

      <div className="sticky bottom-0 z-10 -mx-5 border-t border-line bg-ink/95 px-5 py-4 backdrop-blur md:mx-0 md:px-0">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <FormMessage error={state.error} />
          </div>
          <button
            type="submit"
            disabled={pending}
            className="flex shrink-0 items-center justify-center gap-2 bg-signal px-6 py-3 font-display text-lg font-extrabold uppercase tracking-wider text-ink transition-colors hover:bg-paper active:translate-y-px disabled:cursor-wait disabled:opacity-70"
          >
            {pending ? <LoaderCircle className="size-5 animate-spin" /> : <Save className="size-5" />}
            {editing ? 'Save changes' : 'Create event'}
          </button>
        </div>
      </div>
    </form>
  )
}

function IconBtn({ label, children, ...btn }: { label: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="flex size-8 items-center justify-center border border-line text-dust transition-colors hover:border-dust hover:text-paper disabled:opacity-30 disabled:hover:border-line"
      {...btn}
    >
      {children}
    </button>
  )
}

function RoundInput({
  label,
  onChange,
  ...input
}: { label: string; onChange: (v: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'>) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-smoke">{label}</span>
      <input className={inputCls} onChange={(e) => onChange(e.target.value)} {...input} />
    </label>
  )
}
