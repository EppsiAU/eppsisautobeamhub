'use client'

import { startTransition, useActionState, useState } from 'react'
import { LoaderCircle, Save, Trash2 } from 'lucide-react'
import type { FormState } from '@/app/actions/admin'
import { deleteRuleset, saveRuleset } from '@/app/actions/rulesets'
import { ALL_ASPIRATIONS, ALL_DRIVETRAINS, ALL_FUELS, type Ruleset } from '@/lib/fixtures'
import { slugify } from '@/lib/event-rules'
import { Field, Fieldset, FormMessage, labelCls, TextArea } from './fields'

export function RulesetForm({ initial, editing }: { initial: Ruleset; editing: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveRuleset, {})
  const [name, setName] = useState(initial.name)
  const [id, setId] = useState(editing ? initial.id : '')
  const [version, setVersion] = useState(initial.version)
  const newVersion = editing && version.trim() !== initial.version

  const num = (label: string, name: string, value: number, unit?: string, hint?: string, extra?: React.InputHTMLAttributes<HTMLInputElement>) => (
    <Field
      label={unit ? `${label} (${unit})` : label}
      name={name}
      type="number"
      step={1}
      required
      defaultValue={value}
      hint={hint}
      {...extra}
    />
  )

  return (
    <form
      // Submitting manually keeps typed values in place when the server sends back an error.
      onSubmit={(e) => {
        e.preventDefault()
        const fd = new FormData(e.currentTarget)
        startTransition(() => action(fd))
      }}
      className="space-y-10"
    >
      {editing && <input type="hidden" name="originalId" value={initial.id} />}

      <Fieldset title="Identity" intro="How the ruleset is named on event pages and in the calculators.">
        <Field
          label="Name"
          name="name"
          required
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Autobeam GT"
        />
        {editing ? (
          <p className="text-sm text-smoke">
            ID <span className="font-mono text-dust">{initial.id}</span> — used in links such as /tools?ruleset={initial.id}. It
            can’t be changed.
          </p>
        ) : (
          <Field
            label="ID"
            name="id"
            value={id}
            onChange={(e) => setId(e.target.value)}
            placeholder={slugify(name) || 'generated-from-the-name'}
            hint={`Used in links: /tools?ruleset=${slugify(id || name) || '…'}. Leave blank to use the name. Can’t be changed later.`}
          />
        )}
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            label="Version"
            name="version"
            required
            maxLength={20}
            value={version}
            onChange={(e) => setVersion(e.target.value)}
            placeholder="rev A"
            hint={editing ? 'Change this to publish a new version.' : undefined}
          />
          <Field label="Game version" name="gameVersion" maxLength={60} defaultValue={initial.gameVersion} placeholder="Automation 4.3 · BeamNG 0.36" />
        </div>
        <TextArea label="Summary" name="summary" rows={3} maxLength={400} defaultValue={initial.summary} hint="One or two sentences shown above the limits." />
      </Fieldset>

      <Fieldset title="Power & weight" intro="The power cap scales with weight. Cars under the minimum are capped as if at minimum.">
        <div className="grid gap-5 sm:grid-cols-3">
          {num('Power cap', 'maxHpPerTonne', initial.maxHpPerTonne, 'hp/t', undefined, { min: 1 })}
          {num('Minimum weight', 'minWeightKg', initial.minWeightKg, 'kg', undefined, { min: 100 })}
          {num('Max displacement', 'maxDisplacementCc', initial.maxDisplacementCc, 'cc', undefined, { min: 50 })}
        </div>
      </Fieldset>

      <Fieldset
        title="Tyres"
        intro="Allowance = base + width per 100 kg above the reference weight, rounded down to 5 mm and capped at the maximum."
      >
        <div className="grid gap-5 sm:grid-cols-3">
          {num('Front base', 'tyreFrontBaseMm', initial.tyre.frontBaseMm, 'mm')}
          {num('Rear base', 'tyreRearBaseMm', initial.tyre.rearBaseMm, 'mm')}
          {num('Maximum width', 'tyreMaxMm', initial.tyre.maxMm, 'mm')}
          {num('Reference weight', 'tyreRefWeightKg', initial.tyre.refWeightKg, 'kg')}
          {num('Extra per 100 kg', 'tyrePerHundredKgMm', initial.tyre.perHundredKgMm, 'mm', undefined, { min: 0 })}
        </div>
      </Fieldset>

      <Fieldset title="Eligibility" intro="What a car must be to pass scrutineering.">
        <div className="grid gap-5 sm:grid-cols-2">
          {num('Earliest model year', 'modelYearMin', initial.modelYear.min)}
          {num('Latest model year', 'modelYearMax', initial.modelYear.max)}
          {num('Max quality points', 'maxQualityPoints', initial.maxQualityPoints, undefined, 'Highest total quality setting allowed.', { min: -15, max: 15 })}
          {num('Price cap', 'maxPrice', initial.maxPrice, 'USD', undefined, { min: 0 })}
        </div>
        <Checks label="Drivetrains" name="drivetrains" options={ALL_DRIVETRAINS} selected={initial.drivetrains} />
        <Checks label="Aspiration" name="aspirations" options={ALL_ASPIRATIONS} selected={initial.aspirations} />
        <Checks label="Fuel" name="fuels" options={ALL_FUELS} selected={initial.fuels} />
      </Fieldset>

      <Fieldset
        title="Change note"
        intro={editing ? 'Recorded in the version history shown on event pages.' : 'The first entry in the version history.'}
      >
        <TextArea
          label={newVersion ? `What changed in ${version.trim() || 'this version'}` : 'Note'}
          name="note"
          rows={2}
          maxLength={400}
          required={newVersion}
          placeholder={editing ? undefined : 'Initial publication.'}
          hint={
            newVersion
              ? `Required: ${version.trim()} is added to the top of the version history with today’s date.`
              : editing
                ? `Optional. Rewrites the note for ${initial.version}; leave blank to keep it.`
                : 'Optional. Defaults to “Initial publication.”'
          }
        />
        {editing && initial.history.length > 0 && (
          <ol className="space-y-2 border-l border-line pl-4 text-sm">
            {initial.history.map((h) => (
              <li key={h.version + h.date} className="flex gap-3">
                <span className="w-14 shrink-0 font-mono text-smoke">{h.version}</span>
                <span className="w-24 shrink-0 font-mono text-xs leading-5 text-smoke">{h.date}</span>
                <span className="text-dust">{h.note}</span>
              </li>
            ))}
          </ol>
        )}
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
            {!editing ? 'Create ruleset' : newVersion ? `Publish ${version.trim()}` : 'Save changes'}
          </button>
        </div>
      </div>
    </form>
  )
}

function Checks({ label, name, options, selected }: { label: string; name: string; options: string[]; selected: string[] }) {
  return (
    <fieldset>
      <legend className={labelCls}>{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o}
            className="flex cursor-pointer items-center gap-2 border border-line bg-ink px-3 py-2 text-sm text-dust has-[:checked]:border-signal has-[:checked]:text-paper"
          >
            <input type="checkbox" name={name} value={o} defaultChecked={selected.includes(o)} className="size-4 accent-signal" />
            {o}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function DeleteRulesetButton({ id, name, uses }: { id: string; name: string; uses: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(deleteRuleset, {})
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm(`Delete the “${name}” ruleset? This can’t be undone.`)) e.preventDefault()
      }}
      className="space-y-3"
    >
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={pending || uses > 0}
        title={uses > 0 ? 'Move its events to another ruleset first' : undefined}
        className="flex items-center gap-2 border border-red/50 px-4 py-2.5 text-sm text-red transition-colors hover:bg-red hover:text-ink disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-red"
      >
        <Trash2 className="size-4" /> Delete ruleset
      </button>
      <FormMessage error={state.error} />
    </form>
  )
}
