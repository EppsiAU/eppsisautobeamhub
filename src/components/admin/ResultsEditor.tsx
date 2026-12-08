'use client'

import { useMemo, useState, useTransition } from 'react'
import clsx from 'clsx'
import { ArrowDown, ArrowUp, ClipboardList, Copy, Eye, EyeOff, LoaderCircle, Plus, Send, Timer, Trash2 } from 'lucide-react'
import { saveRoundResults } from '@/app/actions/results'
import type { FormState } from '@/app/actions/admin'
import type { ResultStatus } from '@/lib/fixtures'
import { fmtRaceTime, fmtWeekday } from '@/lib/format'
import { gapText, RESULT_STATUSES, RESULTS_MAX } from '@/lib/result-rules'
import { NationalitySelect } from '../NationalitySelect'
import { Flag } from '../ui'
import { FormMessage, inputCls } from './fields'

export type EditorAccount = { id: number; username: string; displayName: string; nationality: string | null }

export type EditorResult = {
  userId: number | null
  driverName: string
  nationality: string | null
  team: string
  car: string
  status: string
  timeMs: number | null
  lapsDown: number
  fastestLapMs: number | null
}

/** An approved event entry, used to fill a round's rows. */
export type EditorEntry = { userId: number; team: string; car: string }

export type EditorRound = {
  id: number
  round: number
  name: string
  venue: string
  date: string
  laps: number | null
  completed: boolean
  published: boolean
  results: EditorResult[]
}

type RowDraft = {
  key: number
  /** '' = driver without an account (type a name). */
  userId: string
  name: string
  nationality: string
  team: string
  car: string
  status: ResultStatus
  time: string
  fl: boolean
}

type RoundDraft = { rows: RowDraft[]; flTime: string; dirty: boolean }

let nextKey = 1
const blankRow = (patch: Partial<RowDraft> = {}): RowDraft => ({
  key: nextKey++,
  userId: '',
  name: '',
  nationality: '',
  team: '',
  car: '',
  status: 'finished',
  time: '',
  fl: false,
  ...patch,
})

function fromSaved(results: EditorResult[]): RoundDraft {
  const fl = results.find((r) => r.fastestLapMs != null)
  return {
    rows: results.map((r, i) =>
      blankRow({
        userId: r.userId === null ? '' : String(r.userId),
        name: r.userId === null ? r.driverName : '',
        nationality: r.nationality ?? '',
        team: r.team,
        car: r.car,
        status: r.status === 'dnf' || r.status === 'dsq' ? r.status : 'finished',
        time: gapText(r.timeMs, r.lapsDown, i === 0),
        fl: r.fastestLapMs != null,
      }),
    ),
    flTime: fl?.fastestLapMs != null ? fmtRaceTime(fl.fastestLapMs) : '',
    dirty: false,
  }
}

const ORDER: Record<ResultStatus, number> = { finished: 0, dnf: 1, dsq: 2 }

export function ResultsEditor({
  rounds,
  accounts,
  pointsSystem,
  teamNames = [],
  entryList = [],
}: {
  rounds: EditorRound[]
  accounts: EditorAccount[]
  pointsSystem: number[]
  /** Registered teams, offered as suggestions alongside team names already used in this event. */
  teamNames?: string[]
  entryList?: EditorEntry[]
}) {
  // Start on the latest round with results, else the first one still to run.
  const initialRound =
    [...rounds].reverse().find((r) => r.results.length) ?? rounds.find((r) => !r.completed) ?? rounds[0]
  const [roundId, setRoundId] = useState(initialRound?.id)
  const [drafts, setDrafts] = useState<Record<number, RoundDraft>>(() =>
    Object.fromEntries(rounds.map((r) => [r.id, fromSaved(r.results)])),
  )
  const [messages, setMessages] = useState<Record<number, FormState>>({})
  const [pending, startTransition] = useTransition()

  const round = rounds.find((r) => r.id === roundId)
  const accountById = useMemo(() => new Map(accounts.map((a) => [String(a.id), a])), [accounts])

  // Suggestions for team and car names already used anywhere in this event.
  const suggestions = useMemo(() => {
    const teams = new Set<string>(teamNames)
    const cars = new Set<string>(entryList.map((e) => e.car))
    for (const d of Object.values(drafts))
      for (const r of d.rows) {
        if (r.team.trim()) teams.add(r.team.trim())
        if (r.car.trim()) cars.add(r.car.trim())
      }
    return { teams: [...teams].sort(), cars: [...cars].sort() }
  }, [drafts, teamNames, entryList])

  if (!round) return <p className="mt-10 text-dust">This event has no rounds yet. Add one to the schedule first.</p>

  const draftFor = (r: EditorRound) => drafts[r.id] ?? fromSaved(r.results)
  const draft = draftFor(round)
  const message = messages[round.id] ?? {}
  const setDraft = (fn: (d: RoundDraft) => RoundDraft) =>
    setDrafts((all) => ({ ...all, [round.id]: { ...fn(all[round.id] ?? fromSaved(round.results)), dirty: true } }))
  const update = (key: number, patch: Partial<RowDraft>) =>
    setDraft((d) => ({ ...d, rows: d.rows.map((r) => (r.key === key ? { ...r, ...patch } : r)) }))
  const move = (i: number, dir: -1 | 1) =>
    setDraft((d) => {
      const j = i + dir
      if (j < 0 || j >= d.rows.length) return d
      const rows = [...d.rows]
      ;[rows[i], rows[j]] = [rows[j], rows[i]]
      return { ...d, rows }
    })

  const prev = rounds[rounds.findIndex((r) => r.id === round.id) - 1]
  const prevRows = prev ? draftFor(prev).rows : []
  const copyGrid = () =>
    setDraft((d) => ({
      ...d,
      rows: prevRows.map((r) => blankRow({ userId: r.userId, name: r.name, nationality: r.nationality, team: r.team, car: r.car })),
      flTime: '',
    }))

  const loadEntries = () =>
    setDraft((d) => ({
      ...d,
      rows: entryList.map((e) => blankRow({ userId: String(e.userId), team: e.team, car: e.car })),
      flTime: '',
    }))

  // Positions as they'll be classified: finishers in listed order, then DNFs, then DSQs.
  const classified = draft.rows
    .map((r, i) => ({ r, i }))
    .sort((a, b) => ORDER[a.r.status] - ORDER[b.r.status] || a.i - b.i)
  const posOf = new Map(classified.map(({ r }, pos) => [r.key, pos]))
  const winnerKey = classified[0]?.r.key

  const save = (publish: boolean) => {
    const payload = {
      roundId: round.id,
      publish,
      fastestLapTime: draft.flTime,
      rows: classified.map(({ r }) => ({
        userId: r.userId ? Number(r.userId) : null,
        name: r.userId ? (accountById.get(r.userId)?.displayName ?? '') : r.name,
        nationality: r.userId ? '' : r.nationality,
        team: r.team,
        car: r.car,
        status: r.status,
        time: r.status === 'finished' ? r.time : '',
        fastestLap: r.fl,
      })),
    }
    const id = round.id
    startTransition(async () => {
      const res = await saveRoundResults(JSON.stringify(payload))
      setMessages((m) => ({ ...m, [id]: res }))
      if (res.ok) {
        // Show the rows in classified order, as they were saved.
        setDrafts((all) => ({
          ...all,
          [id]: { ...draft, ...all[id], rows: classified.map(({ r }) => r), dirty: false },
        }))
      }
    })
  }

  return (
    <div className="mt-10">
      <datalist id="result-teams">
        {suggestions.teams.map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>
      <datalist id="result-cars">
        {suggestions.cars.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>

      {/* Round picker */}
      <div className="flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Rounds">
        {rounds.map((r) => (
          <button
            key={r.id}
            type="button"
            role="tab"
            aria-selected={r.id === round.id}
            onClick={() => setRoundId(r.id)}
            className={clsx(
              'shrink-0 border px-4 py-3 text-left transition-colors',
              r.id === round.id ? 'border-paper bg-garage' : 'border-line hover:border-dust/60',
            )}
          >
            <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-smoke">
              R{r.round}
              {r.published ? (
                <span className="text-green">Published</span>
              ) : r.results.length ? (
                <span className="text-amber">Draft</span>
              ) : (
                <span>No results</span>
              )}
              {drafts[r.id]?.dirty && <span className="text-signal">· unsaved</span>}
            </span>
            <span className="mt-0.5 block font-display text-xl font-extrabold uppercase leading-tight">{r.name}</span>
          </button>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-baseline justify-between gap-3 border border-b-0 border-line bg-pit px-4 py-3">
        <p className="font-display text-2xl font-extrabold uppercase">
          R{round.round} · {round.name}
        </p>
        <p className="font-mono text-xs text-dust">
          {[round.venue, fmtWeekday(round.date), round.laps && `${round.laps} laps`].filter(Boolean).join(' · ')}
        </p>
      </div>

      <div className="border border-line p-4 md:p-5">
        <p className="text-sm text-smoke">
          List drivers in finishing order. The winner’s time is the total race time; everyone else gets a gap such as{' '}
          <span className="font-mono text-dust">+4.215</span> or <span className="font-mono text-dust">+1 lap</span>.
          Retirements and disqualifications score nothing and are moved below the finishers when you save.
        </p>

        {draft.rows.length === 0 && (
          <div className="mt-5 border border-dashed border-line p-8 text-center text-sm text-dust">
            No results for this round yet.
          </div>
        )}

        <ol className="mt-5 space-y-3">
          {draft.rows.map((r, i) => {
            const pos = posOf.get(r.key)!
            const acct = r.userId ? accountById.get(r.userId) : undefined
            const isWinner = r.key === winnerKey && r.status === 'finished'
            const fin = r.status === 'finished'
            const pts = fin ? (pointsSystem[pos] ?? 0) + (r.fl && pos < 10 ? 1 : 0) : 0
            return (
              <li key={r.key} className="border border-line bg-ink p-3 md:p-4">
                <div className="grid gap-3 lg:grid-cols-[52px_minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)]">
                  <div className="flex items-center gap-3 lg:block">
                    <span
                      className={clsx(
                        'flex h-10 w-12 items-center justify-center border font-display text-xl font-black tabular',
                        fin ? 'border-paper/40 text-paper' : 'border-red/50 text-red',
                      )}
                    >
                      {fin ? `P${pos + 1}` : r.status.toUpperCase()}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-widest text-smoke lg:mt-1 lg:block lg:text-center">
                      {pts} pts
                    </span>
                  </div>

                  <div className="grid gap-2">
                    <MiniLabel text="Driver">
                      <select
                        value={r.userId}
                        onChange={(e) => update(r.key, { userId: e.target.value })}
                        className={clsx(inputCls, 'appearance-none')}
                      >
                        <option value="">No account — type a name</option>
                        {accounts.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.displayName} (@{a.username})
                          </option>
                        ))}
                      </select>
                    </MiniLabel>
                    {acct ? (
                      <p className="flex items-center gap-2 text-xs text-smoke">
                        <Flag code={acct.nationality} />
                        Linked to @{acct.username}
                      </p>
                    ) : (
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input
                          aria-label="Driver name"
                          value={r.name}
                          maxLength={60}
                          placeholder="Driver name"
                          onChange={(e) => update(r.key, { name: e.target.value })}
                          className={inputCls}
                        />
                        <NationalitySelect
                          name={`nat-${r.key}`}
                          aria-label="Nationality"
                          value={r.nationality}
                          onChange={(e) => update(r.key, { nationality: e.target.value })}
                          className={inputCls}
                        />
                      </div>
                    )}
                  </div>

                  <MiniLabel text="Team">
                    <input
                      value={r.team}
                      list="result-teams"
                      maxLength={60}
                      placeholder="Privateer"
                      onChange={(e) => update(r.key, { team: e.target.value })}
                      className={inputCls}
                    />
                  </MiniLabel>
                  <MiniLabel text="Car">
                    <input
                      value={r.car}
                      list="result-cars"
                      maxLength={80}
                      onChange={(e) => update(r.key, { car: e.target.value })}
                      className={inputCls}
                    />
                  </MiniLabel>
                </div>

                <div className="mt-3 flex flex-wrap items-end gap-3 lg:pl-[64px]">
                  <MiniLabel text="Result" className="w-32">
                    <select
                      value={r.status}
                      onChange={(e) => update(r.key, { status: e.target.value as ResultStatus })}
                      className={clsx(inputCls, 'appearance-none')}
                    >
                      {RESULT_STATUSES.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </MiniLabel>
                  <MiniLabel text={isWinner ? 'Race time' : 'Gap to winner'} className="w-44">
                    <input
                      value={fin ? r.time : ''}
                      disabled={!fin}
                      placeholder={isWinner ? '1:02:45.318' : '+4.215 / +1 lap'}
                      onChange={(e) => update(r.key, { time: e.target.value })}
                      className={clsx(inputCls, 'font-mono disabled:opacity-40')}
                    />
                  </MiniLabel>
                  <label className="mb-2.5 inline-flex items-center gap-2 text-sm text-dust">
                    <input
                      type="radio"
                      name={`fl-${round.id}`}
                      checked={r.fl}
                      onChange={() => setDraft((d) => ({ ...d, rows: d.rows.map((x) => ({ ...x, fl: x.key === r.key })) }))}
                      className="size-4 accent-amber"
                    />
                    Fastest lap
                  </label>
                  <div className="mb-1 ml-auto flex items-center gap-1">
                    <IconBtn label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
                      <ArrowUp className="size-4" />
                    </IconBtn>
                    <IconBtn label="Move down" disabled={i === draft.rows.length - 1} onClick={() => move(i, 1)}>
                      <ArrowDown className="size-4" />
                    </IconBtn>
                    <IconBtn
                      label="Remove driver"
                      onClick={() => setDraft((d) => ({ ...d, rows: d.rows.filter((x) => x.key !== r.key) }))}
                    >
                      <Trash2 className="size-4" />
                    </IconBtn>
                  </div>
                </div>
              </li>
            )
          })}
        </ol>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setDraft((d) => ({ ...d, rows: [...d.rows, blankRow()] }))}
            disabled={draft.rows.length >= RESULTS_MAX}
            className="flex items-center gap-2 border border-dashed border-line px-4 py-3 text-sm text-dust transition-colors hover:border-signal hover:text-paper disabled:opacity-50"
          >
            <Plus className="size-4" /> Add driver
          </button>
          {prev && prevRows.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (draft.rows.length && !confirm(`Replace this round’s rows with the drivers from R${prev.round}?`)) return
                copyGrid()
              }}
              className="flex items-center gap-2 border border-dashed border-line px-4 py-3 text-sm text-dust transition-colors hover:border-signal hover:text-paper"
            >
              <Copy className="size-4" /> Copy drivers from R{prev.round}
            </button>
          )}
          {entryList.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (draft.rows.length && !confirm('Replace this round’s rows with the approved entry list?')) return
                loadEntries()
              }}
              className="flex items-center gap-2 border border-dashed border-line px-4 py-3 text-sm text-dust transition-colors hover:border-signal hover:text-paper"
            >
              <ClipboardList className="size-4" /> Load entry list ({entryList.length})
            </button>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-end gap-3 border-t border-line pt-5">
          <label className="block w-52">
            <span className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-smoke">
              <Timer className="size-3.5 text-amber" /> Fastest lap time
            </span>
            <input
              value={draft.flTime}
              placeholder="1:42.318"
              disabled={!draft.rows.some((r) => r.fl)}
              onChange={(e) => setDraft((d) => ({ ...d, flTime: e.target.value }))}
              className={clsx(inputCls, 'font-mono disabled:opacity-40')}
            />
          </label>
          {draft.rows.some((r) => r.fl) && (
            <button
              type="button"
              onClick={() => setDraft((d) => ({ ...d, flTime: '', rows: d.rows.map((x) => ({ ...x, fl: false })) }))}
              className="mb-2.5 text-xs text-smoke underline-offset-2 hover:text-paper hover:underline"
            >
              Clear fastest lap
            </button>
          )}
          <p className="mb-2.5 text-xs text-smoke">Worth +1 point if the driver finishes in the top ten.</p>
        </div>
      </div>

      <div className="sticky bottom-0 z-10 -mx-5 border-t border-line bg-ink/95 px-5 py-4 backdrop-blur md:mx-0 md:px-0">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1">
            <FormMessage error={message.error} ok={message.ok} />
            {!message.error && !message.ok && (
              <p className="text-sm text-smoke">
                {round.published
                  ? 'These results are public. Saving as a draft hides them again.'
                  : 'Drafts are only visible here. Publishing shows the results on the site and marks the round completed.'}
              </p>
            )}
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => save(false)}
              className="flex items-center justify-center gap-2 border border-paper/40 px-5 py-3 font-display text-lg font-extrabold uppercase tracking-wider transition-colors hover:border-paper disabled:cursor-wait disabled:opacity-70"
            >
              {round.published ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
              {round.published ? 'Unpublish' : 'Save draft'}
            </button>
            <button
              type="button"
              disabled={pending || draft.rows.length === 0}
              onClick={() => save(true)}
              className="flex items-center justify-center gap-2 bg-signal px-6 py-3 font-display text-lg font-extrabold uppercase tracking-wider text-ink transition-colors hover:bg-paper active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pending ? <LoaderCircle className="size-5 animate-spin" /> : <Send className="size-5" />}
              {round.published ? 'Update results' : 'Publish results'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function MiniLabel({ text, className, children }: { text: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={clsx('block min-w-0', className)}>
      <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-smoke">{text}</span>
      {children}
    </label>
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
