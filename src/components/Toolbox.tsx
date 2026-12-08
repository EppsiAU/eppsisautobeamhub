'use client'

import { useMemo, useState } from 'react'
import clsx from 'clsx'
import { Check, Gauge, RotateCcw, Ruler, Scale, ShieldCheck, X } from 'lucide-react'
import { ALL_ASPIRATIONS, ALL_DRIVETRAINS, ALL_FUELS, type Ruleset } from '@/lib/fixtures'
import { eligibility, HP_TO_KW, maxHorsepower, maxTyreWidth, powerCappedAbsolute, powerToWeight, type VehicleSpec } from '@/lib/regs'
import {
  ALL_TYRE_COMPOUNDS,
  BODY_TYPES,
  BRAKE_TYPES,
  CHASSIS_DESIGNS,
  CHASSIS_MATERIALS,
  DIFFERENTIALS,
  ENGINE_PLACEMENTS,
  GEARBOXES,
  isAwd,
  PANEL_MATERIALS,
  RIM_MATERIALS,
  SUSPENSIONS,
  TRACTION_AIDS,
} from '@/lib/tech'

const first = (allowed: string[], all: string[]) => allowed[0] ?? all[0]

const defaultsFor = (rs: Ruleset): VehicleSpec => {
  const w = rs.minWeightKg + 40
  const t = rs.tech
  const area = t.maxFrontalAreaM2 != null ? Math.min(t.maxFrontalAreaM2, 2) : 2
  const downforce = t.aeroScoreEnabled
    ? Math.floor(t.maxAeroScore * area * 0.9)
    : t.maxDownforceKg != null
      ? Math.floor(t.maxDownforceKg * 0.9)
      : 50
  return {
    weightKg: w,
    hp: maxHorsepower(rs, w) - 6,
    displacementCc: rs.maxDisplacementCc - 200,
    modelYear: rs.modelYear.max,
    drivetrain: rs.drivetrains[0],
    aspiration: rs.aspirations[0],
    fuel: rs.fuels[0],
    frontTyreMm: maxTyreWidth(rs, w, 'front') - 10,
    rearTyreMm: maxTyreWidth(rs, w, 'rear') - 10,
    qualityPoints: 0,
    price: Math.round((rs.maxPrice * 0.88) / 100) * 100,
    bodyType: first(t.bodyTypes, BODY_TYPES),
    chassisDesign: first(t.chassisDesigns, CHASSIS_DESIGNS),
    chassisMaterial: first(t.chassisMaterials, CHASSIS_MATERIALS),
    panelMaterial: first(t.panelMaterials, PANEL_MATERIALS),
    enginePlacement: first(t.enginePlacements, ENGINE_PLACEMENTS),
    frontSuspension: first(t.frontSuspensions, SUSPENSIONS),
    rearSuspension: first(t.rearSuspensions, SUSPENSIONS),
    gearbox: first(t.gearboxes, GEARBOXES),
    gears: Math.min(6, t.maxGears),
    differential: first(t.differentials, DIFFERENTIALS),
    frontSplitPct: Math.round((t.powerSplit.minFrontPct + t.powerSplit.maxFrontPct) / 2),
    tyreCompound: first(t.tyreCompounds, ALL_TYRE_COMPOUNDS),
    rimMaterial: first(t.rimMaterials, RIM_MATERIALS),
    rimIn: Math.min(17, t.tyreSpec.maxRimIn),
    profilePct: Math.max(45, t.tyreSpec.minProfilePct),
    frontBrake: first(t.frontBrakes.types, BRAKE_TYPES),
    frontBrakeMm: Math.min(300, t.frontBrakes.maxDiameterMm ?? 300),
    frontPistons: Math.min(2, t.frontBrakes.maxPistons ?? 2),
    rearBrake: first(t.rearBrakes.types, BRAKE_TYPES),
    rearBrakeMm: Math.min(280, t.rearBrakes.maxDiameterMm ?? 280),
    rearPistons: Math.min(1, t.rearBrakes.maxPistons ?? 1),
    downforceKg: downforce,
    frontalAreaM2: area,
    aids: t.tractionAidsEnabled ? [...t.tractionAids] : [],
  }
}

export function Toolbox({ rulesets, initialRuleset }: { rulesets: Ruleset[]; initialRuleset: string }) {
  const [rsId, setRsId] = useState(initialRuleset)
  const rs = rulesets.find((r) => r.id === rsId) ?? rulesets[0]

  return (
    <div className="mt-12 grid gap-10 lg:grid-cols-[300px_1fr]">
      {/* Ruleset selector */}
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-smoke">Ruleset</p>
        <ul className="mt-3 space-y-1.5">
          {rulesets.map((r) => (
            <li key={r.id}>
              <button
                onClick={() => setRsId(r.id)}
                aria-pressed={r.id === rsId}
                className={clsx(
                  'flex w-full items-baseline justify-between gap-3 border px-4 py-3 text-left transition-colors',
                  r.id === rsId ? 'border-signal bg-signal/[0.07]' : 'border-line hover:border-dust/60',
                )}
              >
                <span className="font-display text-xl font-extrabold uppercase leading-none">{r.name}</span>
                <span className="font-mono text-[11px] text-smoke">{r.version}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-5 border border-line p-4 text-sm text-dust">
          <p>{rs.summary}</p>
          <p className="mt-3 font-mono text-[11px] text-smoke">{rs.gameVersion}</p>
        </div>
      </aside>

      <div className="min-w-0 space-y-6">
        <LimitsCard key={`l-${rs.id}`} rs={rs} />
        <PowerToWeightCard key={`p-${rs.id}`} rs={rs} />
        <EligibilityCard key={`e-${rs.id}`} rs={rs} />
      </div>
    </div>
  )
}

function Card({ id, icon: Icon, title, kicker, children }: { id: string; icon: typeof Gauge; title: string; kicker: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 border border-line bg-pit">
      <header className="flex items-center gap-3 border-b border-line px-6 py-4">
        <Icon className="size-5 text-signal" />
        <h2 className="font-display text-2xl font-extrabold uppercase leading-none">{title}</h2>
        <span className="ml-auto font-mono text-[10px] uppercase tracking-widest text-smoke">{kicker}</span>
      </header>
      <div className="p-6">{children}</div>
    </section>
  )
}

function NumberField({
  label,
  unit,
  value,
  onChange,
  min,
  max,
  step = 1,
  invalid,
}: {
  label: string
  unit?: string
  value: number
  onChange: (n: number) => void
  min?: number
  max?: number
  step?: number
  invalid?: boolean
}) {
  return (
    <label className="block">
      <span className="font-mono text-[10px] uppercase tracking-widest text-smoke">{label}</span>
      <span
        className={clsx(
          'mt-1.5 flex items-center border bg-ink px-3 focus-within:border-signal',
          invalid ? 'border-red/70' : 'border-line',
        )}
      >
        <input
          type="number"
          inputMode="decimal"
          value={Number.isFinite(value) ? value : ''}
          min={min}
          max={max}
          step={step}
          onChange={(e) => onChange(e.target.value === '' ? NaN : Number(e.target.value))}
          className="w-full bg-transparent py-2.5 font-mono text-paper tabular outline-none"
        />
        {unit && <span className="pl-2 font-mono text-xs text-smoke">{unit}</span>}
      </span>
    </label>
  )
}

function SelectField({ label, value, options, allowed, onChange }: { label: string; value: string; options: string[]; allowed: string[]; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="font-mono text-[10px] uppercase tracking-widest text-smoke">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={clsx(
          'mt-1.5 w-full border bg-ink px-3 py-2.5 text-sm text-paper outline-none focus:border-signal',
          allowed.includes(value) ? 'border-line' : 'border-red/70',
        )}
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
            {allowed.includes(o) ? '' : ' (not permitted)'}
          </option>
        ))}
      </select>
    </label>
  )
}

function SpecGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-3 border-b border-line pb-2 font-mono text-[11px] uppercase tracking-[0.2em] text-dust">{title}</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </div>
  )
}

/* ── Max horsepower + max tyre width ─────────────────────── */
function LimitsCard({ rs }: { rs: Ruleset }) {
  const [weight, setWeight] = useState(rs.minWeightKg + 100)
  const w = Number.isFinite(weight) ? weight : 0
  const underweight = w > 0 && w < rs.minWeightKg
  const hp = w > 0 ? maxHorsepower(rs, w) : 0
  const front = w > 0 ? maxTyreWidth(rs, w, 'front') : 0
  const rear = w > 0 ? maxTyreWidth(rs, w, 'rear') : 0
  const sliderMax = rs.minWeightKg + 800

  return (
    <div id="power" className="scroll-mt-24">
      <Card id="tyres" icon={Gauge} title="Power & tyre limits" kicker="Max hp · max tyre width">
        <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <NumberField label="Car weight (kerb, from Automation)" unit="kg" value={weight} onChange={setWeight} min={0} invalid={underweight} />
            <input
              type="range"
              min={rs.minWeightKg - 150}
              max={sliderMax}
              step={5}
              value={Math.min(Math.max(w, rs.minWeightKg - 150), sliderMax)}
              onChange={(e) => setWeight(Number(e.target.value))}
              className="mt-4 w-full"
              aria-label="Car weight slider"
            />
            <div className="mt-1 flex justify-between font-mono text-[10px] text-smoke">
              <span>{rs.minWeightKg - 150} kg</span>
              <span className="text-dust">min {rs.minWeightKg} kg</span>
              <span>{sliderMax} kg</span>
            </div>
          </div>
        </div>

        {underweight && (
          <p className="mt-4 border-l-2 border-red bg-red/5 px-4 py-2.5 text-sm text-dust">
            Below the {rs.minWeightKg} kg minimum — add {rs.minWeightKg - w} kg ballast. Limits below are calculated at minimum weight.
          </p>
        )}

        <div className="mt-6 grid gap-px bg-line sm:grid-cols-3">
          <div className="bg-ink p-5">
            <p className="font-mono text-[10px] uppercase tracking-widest text-smoke">Maximum power</p>
            <p className="mt-2 font-display text-6xl font-black leading-none text-signal tabular">{hp}</p>
            <p className="mt-1 font-mono text-xs text-dust tabular">
              hp · {Math.floor(hp * HP_TO_KW)} kW
            </p>
          </div>
          <div className="bg-ink p-5">
            <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-smoke">
              <Ruler className="size-3" /> Front tyre max
            </p>
            <p className="mt-2 font-display text-6xl font-black leading-none tabular">{front}</p>
            <p className="mt-1 font-mono text-xs text-dust">mm section width</p>
          </div>
          <div className="bg-ink p-5">
            <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-smoke">
              <Ruler className="size-3" /> Rear tyre max
            </p>
            <p className="mt-2 font-display text-6xl font-black leading-none tabular">{rear}</p>
            <p className="mt-1 font-mono text-xs text-dust">mm section width</p>
          </div>
        </div>
        <p className="mt-4 font-mono text-[11px] leading-relaxed text-smoke">
          Power = {rs.maxHpPerTonne} hp/t × max(weight, {rs.minWeightKg} kg), rounded down
          {rs.tech.maxPowerEnabled && <>, never more than {rs.tech.maxPowerHp} hp{powerCappedAbsolute(rs, w) && ' (the absolute cap applies at this weight)'}</>}.{' '}
          {rs.tech.tyreSpecEnabled ? (
            <>
              Tyres = fixed spec: {rs.tech.tyreSpec.frontMaxMm}/{rs.tech.tyreSpec.rearMaxMm} mm wide at most, rims up to{' '}
              {rs.tech.tyreSpec.maxRimIn} in, profile {rs.tech.tyreSpec.minProfilePct}% or higher.
            </>
          ) : (
            <>
              Tyres = base {rs.tyre.frontBaseMm}/{rs.tyre.rearBaseMm} mm + {rs.tyre.perHundredKgMm} mm per 100 kg above{' '}
              {rs.tyre.refWeightKg} kg, floored to 5 mm, capped at {rs.tyre.maxMm} mm.
            </>
          )}
        </p>
      </Card>
    </div>
  )
}

/* ── Power-to-weight ─────────────────────────────────────── */
function PowerToWeightCard({ rs }: { rs: Ruleset }) {
  const [hp, setHp] = useState(Math.round((rs.maxHpPerTonne * (rs.minWeightKg + 60)) / 1000) - 9)
  const [kg, setKg] = useState(rs.minWeightKg + 60)
  const r = powerToWeight(Number.isFinite(hp) ? hp : 0, Number.isFinite(kg) ? kg : 0)
  const ratio = r.hpPerTonne / rs.maxHpPerTonne
  const over = ratio > 1
  const scaleMax = rs.maxHpPerTonne * 1.25

  return (
    <Card id="ptw" icon={Scale} title="Power-to-weight" kicker={`Cap ${rs.maxHpPerTonne} hp/t`}>
      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField label="Engine power" unit="hp" value={hp} onChange={setHp} min={0} />
        <NumberField label="Car weight" unit="kg" value={kg} onChange={setKg} min={0} />
      </div>

      <div className="mt-8">
        <div className="relative h-10 border border-line bg-ink">
          <div
            className={clsx('absolute inset-y-0 left-0 transition-[width] duration-300', over ? 'bg-red/70' : 'bg-paper/80')}
            style={{ width: `${Math.min(100, (r.hpPerTonne / scaleMax) * 100)}%` }}
          />
          <div className="absolute inset-y-[-6px] w-[3px] bg-signal" style={{ left: `${(1 / 1.25) * 100}%` }} />
          <span
            className="absolute -top-6 -translate-x-1/2 font-mono text-[10px] uppercase tracking-widest text-signal"
            style={{ left: `${(1 / 1.25) * 100}%` }}
          >
            Cap
          </span>
        </div>
        <div className="mt-1.5 flex justify-between font-mono text-[10px] text-smoke">
          <span>0</span>
          <span>{Math.round(scaleMax)} hp/t</span>
        </div>
      </div>

      <dl className="mt-6 grid grid-cols-3 gap-px bg-line">
        {[
          ['hp / tonne', r.hpPerTonne.toFixed(1)],
          ['kg / hp', r.kgPerHp ? r.kgPerHp.toFixed(2) : '—'],
          ['W / kg', r.wPerKg.toFixed(1)],
        ].map(([k, v]) => (
          <div key={k} className="bg-ink p-4">
            <dt className="font-mono text-[10px] uppercase tracking-widest text-smoke">{k}</dt>
            <dd className="mt-1 font-display text-4xl font-black tabular">{v}</dd>
          </div>
        ))}
      </dl>
      <p className={clsx('mt-4 flex items-center gap-2 text-sm', over ? 'text-red' : 'text-green')}>
        {over ? <X className="size-4" /> : <Check className="size-4" />}
        {r.hpPerTonne === 0
          ? 'Enter power and weight to compare against the cap.'
          : over
            ? `${(r.hpPerTonne - rs.maxHpPerTonne).toFixed(1)} hp/t over the ${rs.name} cap — detune by ${Math.ceil(hp - maxHorsepower(rs, kg))} hp or add weight.`
            : `${(rs.maxHpPerTonne - r.hpPerTonne).toFixed(1)} hp/t of headroom under the ${rs.name} cap.`}
      </p>
    </Card>
  )
}

/* ── Eligibility ─────────────────────────────────────────── */
function EligibilityCard({ rs }: { rs: Ruleset }) {
  const [v, setV] = useState<VehicleSpec>(() => defaultsFor(rs))
  const t = rs.tech
  const set = <K extends keyof VehicleSpec>(k: K) => (val: VehicleSpec[K]) => setV((s) => ({ ...s, [k]: val }))
  const complete = Object.values(v).every((x) => typeof x === 'string' || Array.isArray(x) || Number.isFinite(x))
  const checks = useMemo(() => (complete ? eligibility(rs, v) : []), [rs, v, complete])
  const fails = checks.filter((c) => !c.pass)

  return (
    <Card id="eligibility" icon={ShieldCheck} title="Vehicle eligibility check" kicker={`${rs.name} ${rs.version}`}>
      <div className="space-y-6">
        <SpecGroup title="Basics">
          <NumberField label="Weight" unit="kg" value={v.weightKg} onChange={set('weightKg')} />
          <NumberField label="Power" unit="hp" value={v.hp} onChange={set('hp')} />
          <NumberField label="Displacement" unit="cc" value={v.displacementCc} onChange={set('displacementCc')} />
          <NumberField label="Model / trim year" value={v.modelYear} onChange={set('modelYear')} />
          <NumberField label="Quality points (total)" value={v.qualityPoints} onChange={set('qualityPoints')} />
          {t.priceCapEnabled && <NumberField label="Price" unit="$" value={v.price} onChange={set('price')} step={100} />}
        </SpecGroup>
        <SpecGroup title="Body & chassis">
          <SelectField label="Body type" value={v.bodyType} options={BODY_TYPES} allowed={t.bodyTypes} onChange={set('bodyType')} />
          <SelectField label="Chassis design" value={v.chassisDesign} options={CHASSIS_DESIGNS} allowed={t.chassisDesigns} onChange={set('chassisDesign')} />
          <SelectField label="Chassis material" value={v.chassisMaterial} options={CHASSIS_MATERIALS} allowed={t.chassisMaterials} onChange={set('chassisMaterial')} />
          <SelectField label="Panel material" value={v.panelMaterial} options={PANEL_MATERIALS} allowed={t.panelMaterials} onChange={set('panelMaterial')} />
          <SelectField label="Front suspension" value={v.frontSuspension} options={SUSPENSIONS} allowed={t.frontSuspensions} onChange={set('frontSuspension')} />
          <SelectField label="Rear suspension" value={v.rearSuspension} options={SUSPENSIONS} allowed={t.rearSuspensions} onChange={set('rearSuspension')} />
        </SpecGroup>
        <SpecGroup title="Engine & drivetrain">
          <SelectField label="Engine placement" value={v.enginePlacement} options={ENGINE_PLACEMENTS} allowed={t.enginePlacements} onChange={set('enginePlacement')} />
          <SelectField label="Aspiration" value={v.aspiration} options={ALL_ASPIRATIONS} allowed={rs.aspirations} onChange={set('aspiration')} />
          <SelectField label="Fuel" value={v.fuel} options={ALL_FUELS} allowed={rs.fuels} onChange={set('fuel')} />
          <SelectField label="Drive type" value={v.drivetrain} options={ALL_DRIVETRAINS} allowed={rs.drivetrains} onChange={set('drivetrain')} />
          {isAwd(v.drivetrain) && (
            <NumberField label="Power split (front)" unit="%" value={v.frontSplitPct} onChange={set('frontSplitPct')} min={0} max={100} />
          )}
          <SelectField label="Gearbox" value={v.gearbox} options={GEARBOXES} allowed={t.gearboxes} onChange={set('gearbox')} />
          <NumberField label="Gears" value={v.gears} onChange={set('gears')} min={1} max={10} invalid={v.gears > t.maxGears} />
          <SelectField label="Differential" value={v.differential} options={DIFFERENTIALS} allowed={t.differentials} onChange={set('differential')} />
        </SpecGroup>
        <SpecGroup title="Tyres & wheels">
          <SelectField label="Tyre compound" value={v.tyreCompound} options={ALL_TYRE_COMPOUNDS} allowed={t.tyreCompounds} onChange={set('tyreCompound')} />
          <NumberField label="Front tyre width" unit="mm" value={v.frontTyreMm} onChange={set('frontTyreMm')} step={5} />
          <NumberField label="Rear tyre width" unit="mm" value={v.rearTyreMm} onChange={set('rearTyreMm')} step={5} />
          {t.tyreSpecEnabled && (
            <>
              <NumberField label="Largest rim" unit="in" value={v.rimIn} onChange={set('rimIn')} />
              <NumberField label="Lowest tyre profile" unit="%" value={v.profilePct} onChange={set('profilePct')} step={5} />
            </>
          )}
          <SelectField label="Rim material" value={v.rimMaterial} options={RIM_MATERIALS} allowed={t.rimMaterials} onChange={set('rimMaterial')} />
        </SpecGroup>
        <SpecGroup title="Brakes">
          <SelectField label="Front brakes" value={v.frontBrake} options={BRAKE_TYPES} allowed={t.frontBrakes.types} onChange={set('frontBrake')} />
          <NumberField label="Front size" unit="mm" value={v.frontBrakeMm} onChange={set('frontBrakeMm')} />
          <NumberField label="Front pistons" value={v.frontPistons} onChange={set('frontPistons')} min={1} />
          <SelectField label="Rear brakes" value={v.rearBrake} options={BRAKE_TYPES} allowed={t.rearBrakes.types} onChange={set('rearBrake')} />
          <NumberField label="Rear size" unit="mm" value={v.rearBrakeMm} onChange={set('rearBrakeMm')} />
          <NumberField label="Rear pistons" value={v.rearPistons} onChange={set('rearPistons')} min={1} />
        </SpecGroup>
        {(t.aeroScoreEnabled || t.maxFrontalAreaM2 != null || t.maxDownforceKg != null || t.tractionAidsEnabled) && (
          <SpecGroup title="Aero & aids">
            {(t.aeroScoreEnabled || t.maxDownforceKg != null) && (
              <NumberField label="Total downforce" unit="kg" value={v.downforceKg} onChange={set('downforceKg')} min={0} />
            )}
            {(t.aeroScoreEnabled || t.maxFrontalAreaM2 != null) && (
              <NumberField label="Frontal area" unit="m²" value={v.frontalAreaM2} onChange={set('frontalAreaM2')} min={0} step={0.01} />
            )}
            {t.tractionAidsEnabled && (
              <fieldset className="sm:col-span-2 lg:col-span-3">
                <legend className="font-mono text-[10px] uppercase tracking-widest text-smoke">Traction aids fitted</legend>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {TRACTION_AIDS.map((a) => (
                    <label
                      key={a}
                      className="flex cursor-pointer items-center gap-2 border border-line bg-ink px-3 py-2 text-sm text-dust has-[:checked]:border-signal has-[:checked]:text-paper"
                    >
                      <input
                        type="checkbox"
                        checked={v.aids.includes(a)}
                        onChange={(e) => set('aids')(e.target.checked ? [...v.aids, a] : v.aids.filter((x) => x !== a))}
                        className="size-4 accent-signal"
                      />
                      {a}
                      {t.tractionAids.includes(a) && <span className="font-mono text-[10px] text-smoke">required</span>}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
          </SpecGroup>
        )}
        <div className="flex justify-end">
          <button
            onClick={() => setV(defaultsFor(rs))}
            className="flex items-center justify-center gap-2 border border-line px-4 py-2.5 text-sm text-dust hover:border-dust hover:text-paper"
          >
            <RotateCcw className="size-4" /> Reset example car
          </button>
        </div>
      </div>

      <div
        className={clsx(
          'mt-8 flex flex-wrap items-center justify-between gap-4 border px-5 py-4',
          !complete ? 'border-line' : fails.length ? 'border-red/60 bg-red/5' : 'border-green/60 bg-green/5',
        )}
        role="status"
      >
        <p className="font-display text-3xl font-black uppercase leading-none">
          {!complete ? 'Fill every field' : fails.length ? 'Not eligible' : 'Eligible'}
        </p>
        <p className="font-mono text-xs text-dust">
          {complete ? `${checks.length - fails.length}/${checks.length} checks passed` : 'Waiting for input'}
        </p>
      </div>

      {complete && (
        <ul className="mt-4 grid gap-px bg-line sm:grid-cols-2">
          {checks.map((c) => (
            <li key={c.label} className="flex items-start gap-3 bg-ink px-4 py-3">
              <span
                className={clsx(
                  'mt-0.5 flex size-5 shrink-0 items-center justify-center',
                  c.pass ? 'bg-green/20 text-green' : 'bg-red/20 text-red',
                )}
              >
                {c.pass ? <Check className="size-3.5" /> : <X className="size-3.5" />}
              </span>
              <div>
                <p className={clsx('text-sm', c.pass ? 'text-paper' : 'text-red')}>{c.label}</p>
                <p className="font-mono text-[11px] text-smoke">{c.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
