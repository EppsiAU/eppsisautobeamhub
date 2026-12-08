'use client'

import { startTransition, useActionState, useState } from 'react'
import { LoaderCircle, Save, Trash2 } from 'lucide-react'
import type { FormState } from '@/app/actions/admin'
import { deleteRuleset, saveRuleset } from '@/app/actions/rulesets'
import clsx from 'clsx'
import { ALL_ASPIRATIONS, ALL_DRIVETRAINS, ALL_FUELS, type Ruleset } from '@/lib/fixtures'
import { slugify } from '@/lib/event-rules'
import {
  BODY_TYPES,
  BRAKE_TYPES,
  CHASSIS_DESIGNS,
  CHASSIS_MATERIALS,
  DIFFERENTIALS,
  ENGINE_PLACEMENTS,
  GEARBOXES,
  MAX_GEARS,
  MIN_GEARS,
  PANEL_MATERIALS,
  RIM_MATERIALS,
  SUSPENSIONS,
  TRACTION_AIDS,
  TYRE_TYPES,
  tyreCompound,
  type BrakeSpec,
} from '@/lib/tech'
import { Field, Fieldset, FormMessage, labelCls, Select, TextArea } from './fields'

export function RulesetForm({ initial, editing }: { initial: Ruleset; editing: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveRuleset, {})
  const [name, setName] = useState(initial.name)
  const [id, setId] = useState(editing ? initial.id : '')
  const [version, setVersion] = useState(initial.version)
  const newVersion = editing && version.trim() !== initial.version
  const t = initial.tech
  const [priceCap, setPriceCap] = useState(t.priceCapEnabled)
  const [maxPower, setMaxPower] = useState(t.maxPowerEnabled)
  const [tyreSpec, setTyreSpec] = useState(t.tyreSpecEnabled)
  const [aeroScore, setAeroScore] = useState(t.aeroScoreEnabled)
  const [aids, setAids] = useState(t.tractionAidsEnabled)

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

      <Fieldset title="Power & weight" intro="The power-to-weight cap scales with weight. Cars under the minimum are capped as if at minimum.">
        <div className="grid gap-5 sm:grid-cols-3">
          {num('Power-to-weight cap', 'maxHpPerTonne', initial.maxHpPerTonne, 'hp/t', undefined, { min: 1 })}
          {num('Minimum weight', 'minWeightKg', initial.minWeightKg, 'kg', undefined, { min: 100 })}
          {num('Max displacement', 'maxDisplacementCc', initial.maxDisplacementCc, 'cc', undefined, { min: 50 })}
        </div>
        <Toggle
          name="maxPowerEnabled"
          checked={maxPower}
          onChange={setMaxPower}
          label="Maximum power"
          hint="An absolute power ceiling. Cars are limited by whichever is lower: this or the power-to-weight cap."
        >
          <div className="grid gap-5 sm:grid-cols-3">
            {num('Max power', 'maxPowerHp', t.maxPowerHp, 'hp', undefined, { min: 1, required: maxPower })}
          </div>
        </Toggle>
      </Fieldset>

      <Fieldset title="Body & chassis" intro="Body styles and construction cars may use.">
        <Checks label="Allowed body types" name="bodyTypes" options={BODY_TYPES} selected={t.bodyTypes} />
        <Checks label="Allowed chassis designs" name="chassisDesigns" options={CHASSIS_DESIGNS} selected={t.chassisDesigns} />
        <Checks label="Allowed chassis materials" name="chassisMaterials" options={CHASSIS_MATERIALS} selected={t.chassisMaterials} />
        <Checks label="Allowed panel materials" name="panelMaterials" options={PANEL_MATERIALS} selected={t.panelMaterials} />
      </Fieldset>

      <Fieldset title="Engine & drivetrain" intro="Where the engine sits and how power reaches the road.">
        <Checks label="Engine placement" name="enginePlacements" options={ENGINE_PLACEMENTS} selected={t.enginePlacements} />
        <Checks label="Drive type" name="drivetrains" options={ALL_DRIVETRAINS} selected={initial.drivetrains} />
        <PowerSplit initial={t.powerSplit} />
        <div className="grid gap-5 sm:grid-cols-[1fr_200px] sm:items-start">
          <Checks label="Gearbox" name="gearboxes" options={GEARBOXES} selected={t.gearboxes} />
          <Select
            label="Max gears"
            name="maxGears"
            defaultValue={String(t.maxGears)}
            options={Array.from({ length: MAX_GEARS - MIN_GEARS + 1 }, (_, i) => {
              const n = MIN_GEARS + i
              return { value: String(n), label: `${n} gears` }
            })}
            hint="Most forward gears allowed."
          />
        </div>
        <Checks label="Differential types" name="differentials" options={DIFFERENTIALS} selected={t.differentials} />
      </Fieldset>

      <Fieldset title="Suspension" intro="Allowed designs for each axle.">
        <Checks label="Front suspension" name="frontSuspensions" options={SUSPENSIONS} selected={t.frontSuspensions} />
        <Checks label="Rear suspension" name="rearSuspensions" options={SUSPENSIONS} selected={t.rearSuspensions} />
      </Fieldset>

      <Fieldset
        title="Tyres & rims"
        intro="By default the tyre width allowance grows with weight: base + width per 100 kg above the reference weight, rounded down to 5 mm and capped at the maximum."
      >
        <div inert={tyreSpec} className={clsx('grid gap-5 transition-opacity sm:grid-cols-3', tyreSpec && 'opacity-40')}>
          {num('Front base', 'tyreFrontBaseMm', initial.tyre.frontBaseMm, 'mm')}
          {num('Rear base', 'tyreRearBaseMm', initial.tyre.rearBaseMm, 'mm')}
          {num('Maximum width', 'tyreMaxMm', initial.tyre.maxMm, 'mm')}
          {num('Reference weight', 'tyreRefWeightKg', initial.tyre.refWeightKg, 'kg')}
          {num('Extra per 100 kg', 'tyrePerHundredKgMm', initial.tyre.perHundredKgMm, 'mm', undefined, { min: 0 })}
        </div>
        <Toggle
          name="tyreSpecEnabled"
          checked={tyreSpec}
          onChange={setTyreSpec}
          label="Specific max tyre spec"
          hint="Replace the weight-based formula with a fixed maximum tyre size for every car."
        >
          <div className="grid gap-5 sm:grid-cols-4">
            {num('Front max width', 'tyreSpecFrontMm', t.tyreSpec.frontMaxMm, 'mm', undefined, { required: tyreSpec })}
            {num('Rear max width', 'tyreSpecRearMm', t.tyreSpec.rearMaxMm, 'mm', undefined, { required: tyreSpec })}
            {num('Max rim size', 'tyreSpecRimIn', t.tyreSpec.maxRimIn, 'in', undefined, { required: tyreSpec })}
            {num('Min profile', 'tyreSpecProfilePct', t.tyreSpec.minProfilePct, '%', undefined, { required: tyreSpec })}
          </div>
        </Toggle>
        <div>
          <p className={labelCls}>Allowed tyre compounds</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {TYRE_TYPES.map((g) => (
              <Checks
                key={g.type}
                label={g.type}
                name="tyreCompounds"
                options={g.compounds.map((c) => tyreCompound(g.type, c))}
                display={(o) => o.slice(g.type.length + 3)}
                selected={t.tyreCompounds}
                small
              />
            ))}
          </div>
        </div>
        <Checks label="Allowed rim materials" name="rimMaterials" options={RIM_MATERIALS} selected={t.rimMaterials} />
      </Fieldset>

      <Fieldset title="Brakes" intro="Allowed brake types for each axle, with optional size and piston limits. Leave a limit blank for no limit.">
        <BrakeFields axle="front" spec={t.frontBrakes} />
        <BrakeFields axle="rear" spec={t.rearBrakes} />
      </Fieldset>

      <Fieldset title="Aero" intro="Limit downforce either with a combined aero score, or with separate frontal area and downforce limits.">
        <Toggle
          name="aeroScoreEnabled"
          checked={aeroScore}
          onChange={setAeroScore}
          label="Max aero score"
          hint="Aero score = total downforce (kg) ÷ frontal area (m²). While on, the separate limits below don’t apply."
        >
          <div className="grid gap-5 sm:grid-cols-3">
            <Field label="Max aero score (kg/m²)" name="maxAeroScore" type="number" step={0.01} min={0} required={aeroScore} defaultValue={t.maxAeroScore} />
          </div>
        </Toggle>
        <div inert={aeroScore} className={clsx('grid gap-5 transition-opacity sm:grid-cols-2', aeroScore && 'opacity-40')}>
          <Field
            label="Max frontal area (m²)"
            name="maxFrontalAreaM2"
            type="number"
            step={0.01}
            min={0.1}
            defaultValue={t.maxFrontalAreaM2 ?? ''}
            placeholder="No limit"
            hint={aeroScore ? 'Disabled while the aero score is on.' : 'Leave blank for no limit.'}
          />
          <Field
            label="Max total downforce (kg)"
            name="maxDownforceKg"
            type="number"
            step={1}
            min={0}
            defaultValue={t.maxDownforceKg ?? ''}
            placeholder="No limit"
            hint={aeroScore ? 'Disabled while the aero score is on.' : 'Leave blank for no limit.'}
          />
        </div>
      </Fieldset>

      <Fieldset title="Eligibility" intro="What else a car must be to pass scrutineering.">
        <div className="grid gap-5 sm:grid-cols-2">
          {num('Earliest model year', 'modelYearMin', initial.modelYear.min)}
          {num('Latest model year', 'modelYearMax', initial.modelYear.max)}
          {num('Max quality points', 'maxQualityPoints', initial.maxQualityPoints, undefined, 'Highest total quality setting allowed.', { min: -15, max: 15 })}
        </div>
        <Toggle name="priceCapEnabled" checked={priceCap} onChange={setPriceCap} label="Price cap" hint="Limit the car’s price in Automation.">
          <div className="grid gap-5 sm:grid-cols-2">
            {num('Price cap', 'maxPrice', initial.maxPrice, 'USD', undefined, { min: 0, required: priceCap })}
          </div>
        </Toggle>
        <Checks label="Aspiration" name="aspirations" options={ALL_ASPIRATIONS} selected={initial.aspirations} />
        <Checks label="Fuel" name="fuels" options={ALL_FUELS} selected={initial.fuels} />
        <Toggle
          name="tractionAidsEnabled"
          checked={aids}
          onChange={setAids}
          label="Required traction aids"
          hint="Every car must be fitted with the aids picked here."
        >
          <Checks label="Must be fitted" name="tractionAids" options={TRACTION_AIDS} selected={t.tractionAids} quick={false} />
        </Toggle>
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

function Checks({
  label,
  name,
  options,
  selected,
  display = (o) => o,
  small,
  quick = true,
}: {
  label: string
  name: string
  options: string[]
  selected: string[]
  display?: (option: string) => string
  small?: boolean
  quick?: boolean
}) {
  // Checkboxes stay uncontrolled; the quick buttons flip them in place.
  const setAll = (e: React.MouseEvent<HTMLButtonElement>, on: boolean) =>
    e.currentTarget
      .closest('fieldset')
      ?.querySelectorAll<HTMLInputElement>('input[type=checkbox]')
      .forEach((i) => (i.checked = on))
  return (
    <fieldset className={clsx(small && 'border border-line p-3')}>
      <legend className="mb-2 flex w-full items-baseline justify-between gap-3">
        <span className={clsx(labelCls, 'mb-0')}>{label}</span>
        {quick && (
          <span className="flex gap-3 font-mono text-[10px] uppercase tracking-widest text-smoke">
            <button type="button" onClick={(e) => setAll(e, true)} className="hover:text-signal">
              All
            </button>
            <button type="button" onClick={(e) => setAll(e, false)} className="hover:text-signal">
              None
            </button>
          </span>
        )}
      </legend>
      <div className={clsx('flex flex-wrap', small ? 'gap-1.5' : 'gap-2')}>
        {options.map((o) => (
          <label
            key={o}
            className={clsx(
              'flex cursor-pointer items-center gap-2 border border-line bg-ink text-dust has-[:checked]:border-signal has-[:checked]:text-paper',
              small ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-sm',
            )}
          >
            <input type="checkbox" name={name} value={o} defaultChecked={selected.includes(o)} className="size-4 accent-signal" />
            {display(o)}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** An on/off switch for an optional limit. Its settings stay in the form (and keep their values) while off. */
function Toggle({
  name,
  checked,
  onChange,
  label,
  hint,
  children,
}: {
  name: string
  checked: boolean
  onChange: (on: boolean) => void
  label: string
  hint?: string
  children?: React.ReactNode
}) {
  return (
    <div className={clsx('border px-4 py-4 transition-colors', checked ? 'border-signal/60 bg-signal/[0.04]' : 'border-line')}>
      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          role="switch"
          name={name}
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden
          className={clsx(
            'relative mt-0.5 h-5 w-9 shrink-0 border transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-signal',
            checked ? 'border-signal bg-signal' : 'border-line bg-ink',
          )}
        >
          <span className={clsx('absolute top-0.5 size-3.5 transition-all', checked ? 'left-[18px] bg-ink' : 'left-0.5 bg-smoke')} />
        </span>
        <span>
          <span className="block font-mono text-[11px] uppercase tracking-[0.18em] text-paper">
            {label} <span className={checked ? 'text-signal' : 'text-smoke'}>· {checked ? 'On' : 'Off'}</span>
          </span>
          {hint && <span className="mt-1 block text-xs text-smoke">{hint}</span>}
        </span>
      </label>
      {children && (
        <div inert={!checked} className={clsx('mt-4 transition-opacity', !checked && 'opacity-40')}>
          {children}
        </div>
      )}
    </div>
  )
}

/** Allowed front-axle share of torque for AWD cars, as a min–max window. */
function PowerSplit({ initial }: { initial: { minFrontPct: number; maxFrontPct: number } }) {
  const [min, setMin] = useState(initial.minFrontPct)
  const [max, setMax] = useState(initial.maxFrontPct)
  const slider = 'w-full accent-signal'
  return (
    <div>
      <p className={labelCls}>Allowed power split (AWD)</p>
      <div className="border border-line bg-ink p-4">
        <div className="flex items-baseline justify-between font-mono text-sm tabular">
          <span>
            <span className="text-signal">{min}–{max}%</span> <span className="text-smoke">front</span>
          </span>
          <span>
            <span className="text-signal">{100 - max}–{100 - min}%</span> <span className="text-smoke">rear</span>
          </span>
        </div>
        <div className="relative mt-3 h-2 bg-line" aria-hidden>
          <div className="absolute inset-y-0 bg-signal" style={{ left: `${min}%`, width: `${max - min}%` }} />
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="font-mono text-[10px] uppercase tracking-widest text-smoke">Min front · {min}%</span>
            <input
              type="range"
              name="splitMinFront"
              min={0}
              max={100}
              step={1}
              value={min}
              onChange={(e) => {
                const v = Number(e.target.value)
                setMin(v)
                if (v > max) setMax(v)
              }}
              className={slider}
            />
          </label>
          <label className="block">
            <span className="font-mono text-[10px] uppercase tracking-widest text-smoke">Max front · {max}%</span>
            <input
              type="range"
              name="splitMaxFront"
              min={0}
              max={100}
              step={1}
              value={max}
              onChange={(e) => {
                const v = Number(e.target.value)
                setMax(v)
                if (v < min) setMin(v)
              }}
              className={slider}
            />
          </label>
        </div>
        <p className="mt-2 text-xs text-smoke">Share of torque sent to the front axle. 0–100% allows any split. Ignored for FWD and RWD cars.</p>
      </div>
    </div>
  )
}

function BrakeFields({ axle, spec }: { axle: 'front' | 'rear'; spec: BrakeSpec }) {
  const Axle = axle === 'front' ? 'Front' : 'Rear'
  return (
    <div className="grid gap-4 border border-line p-4">
      <Checks label={`${Axle} brakes`} name={`${axle}BrakeTypes`} options={BRAKE_TYPES} selected={spec.types} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          label="Max size (mm)"
          name={`${axle}BrakeMaxMm`}
          type="number"
          step={1}
          min={100}
          max={600}
          defaultValue={spec.maxDiameterMm ?? ''}
          placeholder="No limit"
          hint="Disc or drum diameter."
        />
        <Field
          label="Max pistons"
          name={`${axle}BrakeMaxPistons`}
          type="number"
          step={1}
          min={1}
          max={12}
          defaultValue={spec.maxPistons ?? ''}
          placeholder="No limit"
          hint="Caliper pistons per wheel."
        />
      </div>
    </div>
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
