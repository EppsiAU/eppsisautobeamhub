import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowUpRight, Crown, UsersRound } from 'lucide-react'
import { getCurrentUser } from '@/lib/auth'
import { canCreateTeam } from '@/lib/account-rules'
import { getMembership, invitesFor, listTeams } from '@/lib/teams'
import { teamColor } from '@/lib/fixtures'
import { Eyebrow, Flag } from '@/components/ui'
import { FormMessage } from '@/components/admin/fields'
import { InviteCard } from '@/components/teams/InviteCard'

export const metadata: Metadata = { title: 'Teams' }
export const dynamic = 'force-dynamic'

export default async function TeamsPage({ searchParams }: { searchParams: Promise<{ deleted?: string; left?: string }> }) {
  const [{ deleted, left }, teams, viewer] = await Promise.all([searchParams, listTeams(), getCurrentUser()])
  const [membership, invites] = viewer ? await Promise.all([getMembership(viewer.id), invitesFor(viewer.id)]) : [null, []]

  return (
    <div className="mx-auto max-w-7xl px-5 pt-16 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <Eyebrow>Teams</Eyebrow>
          <h1 className="mt-4 font-display text-[clamp(3rem,8vw,6rem)] font-black uppercase leading-[0.88]">
            The <span className="text-dust">garages</span>
          </h1>
          <p className="mt-5 max-w-xl text-dust">
            Teams race under one name and score team points together. Team leaders start a team and invite drivers by
            username; drivers belong to one team at a time.
          </p>
        </div>
        {membership ? (
          <Link
            href={`/teams/${membership.slug}`}
            className="flex items-center gap-2 border border-paper/40 px-5 py-3 font-display text-lg font-extrabold uppercase tracking-wider hover:border-signal hover:text-signal"
          >
            <UsersRound className="size-5" /> My team · {membership.name}
          </Link>
        ) : (
          canCreateTeam(viewer) && (
            <Link
              href="/teams/new"
              className="flex items-center gap-2 bg-signal px-5 py-3 font-display text-lg font-extrabold uppercase tracking-wider text-ink transition-colors hover:bg-paper"
            >
              <UsersRound className="size-5" /> Create a team
            </Link>
          )
        )}
      </div>

      <div className="mt-6 space-y-2">
        {deleted && <FormMessage ok="Team deleted." />}
        {left && <FormMessage ok="You’ve left the team." />}
      </div>

      {invites.length > 0 && (
        <section className="mt-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber">Invitations for you</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {invites.map((i) => (
              <InviteCard key={i.id} invite={i} inTeam={!!membership} />
            ))}
          </div>
        </section>
      )}

      {teams.length === 0 ? (
        <div className="mt-10 border border-dashed border-line px-6 py-20 text-center">
          <p className="font-display text-3xl font-extrabold uppercase">No teams yet</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-dust">
            {canCreateTeam(viewer)
              ? 'Start the first one — you’ll lead it and can invite drivers straight away.'
              : 'Team leaders can create teams. Ask an admin on the Discord if you want to start one.'}
          </p>
        </div>
      ) : (
        <ul className="mt-10 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {teams.map((t) => (
            <li key={t.id} className="bg-ink">
              <Link href={`/teams/${t.slug}`} className="group flex h-full flex-col p-6 transition-colors hover:bg-pit">
                <span className="h-1.5 w-12" style={{ background: teamColor(t.name) }} aria-hidden="true" />
                <p className="mt-4 flex items-center gap-2.5 font-display text-3xl font-extrabold uppercase leading-none group-hover:text-signal">
                  <Flag code={t.nationality} className="text-[15px]" />
                  {t.name}
                </p>
                {t.description && <p className="mt-3 line-clamp-2 text-sm text-dust">{t.description}</p>}
                <div className="mt-auto flex items-end justify-between gap-4 pt-6">
                  <div className="min-w-0">
                    {t.leader && (
                      <p className="flex items-center gap-1.5 truncate text-sm text-paper">
                        <Crown className="size-3.5 shrink-0 text-amber" /> {t.leader.displayName}
                      </p>
                    )}
                    <p className="mt-1 flex flex-wrap items-center gap-1">
                      {t.members.slice(0, 12).map((m) => (
                        <Flag key={m.id} code={m.nationality} className="text-[11px]" />
                      ))}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xs text-dust tabular">
                    {t.memberCount} driver{t.memberCount === 1 ? '' : 's'} <ArrowUpRight className="inline size-3.5" />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
