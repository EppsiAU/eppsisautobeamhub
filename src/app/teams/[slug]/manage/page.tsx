import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowUpRight, Crown, Trash2, UserMinus, X } from 'lucide-react'
import { requireUser } from '@/lib/auth'
import { canManageTeam, getTeamBySlug } from '@/lib/teams'
import { TEAM_MAX_MEMBERS } from '@/lib/team-rules'
import { fmtDate } from '@/lib/format'
import { cancelInvite, deleteTeam, removeMember, transferLeadership } from '@/app/actions/teams'
import { Flag } from '@/components/ui'
import { FormMessage } from '@/components/admin/fields'
import { ConfirmButton } from '@/components/ConfirmButton'
import { TeamForm } from '@/components/teams/TeamForm'
import { InviteForm } from '@/components/teams/InviteForm'

export const metadata: Metadata = { title: 'Manage team', robots: { index: false } }
export const dynamic = 'force-dynamic'

const day = (d: Date) => fmtDate(d.toISOString().slice(0, 10))

export default async function ManageTeamPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ saved?: string }>
}) {
  const [{ slug }, { saved }] = await Promise.all([params, searchParams])
  const user = await requireUser(`/teams/${slug}/manage`)
  const found = await getTeamBySlug(slug)
  // Only the leader (or an admin) can manage a team; everyone else gets a 404.
  if (!found || !canManageTeam(user, found.team)) notFound()
  const { team, members, invites } = found

  return (
    <div className="mx-auto max-w-7xl px-5 pt-10 md:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link href={`/teams/${team.slug}`} className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-dust hover:text-paper">
          <ArrowLeft className="size-4" /> Team page
        </Link>
        <Link href={`/teams/${team.slug}`} className="inline-flex items-center gap-1.5 text-sm text-dust hover:text-signal">
          View public page <ArrowUpRight className="size-4" />
        </Link>
      </div>
      <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.22em] text-signal">
        Manage team{user.role === 'admin' && team.leaderId !== user.id ? ' · as admin' : ''}
      </p>
      <h1 className="mt-2 font-display text-[clamp(2.75rem,7vw,5rem)] font-black uppercase leading-[0.88]">{team.name}</h1>
      {saved && (
        <div className="mt-4 max-w-xl">
          <FormMessage ok="Team details saved." />
        </div>
      )}

      <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_400px]">
        <div className="min-w-0 space-y-12">
          <section>
            <p className="font-display text-3xl font-extrabold uppercase leading-none">
              Drivers <span className="text-dust">· {members.length}/{TEAM_MAX_MEMBERS}</span>
            </p>
            <ul className="mt-5 border-t border-line">
              {members.map((m) => {
                const isLeader = m.id === team.leaderId
                return (
                  <li key={m.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-line py-4">
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2">
                        <Flag code={m.nationality} className="text-[13px]" />
                        <span className="font-medium text-paper">{m.displayName}</span>
                        <span className="font-mono text-xs text-smoke">@{m.username}</span>
                        {isLeader && (
                          <span className="inline-flex items-center gap-1 border border-amber/50 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-amber">
                            <Crown className="size-3" /> Leader
                          </span>
                        )}
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-smoke">Joined {day(m.joinedAt)}</p>
                    </div>
                    {!isLeader && (
                      <div className="flex flex-wrap gap-2">
                        <form action={transferLeadership}>
                          <input type="hidden" name="teamId" value={team.id} />
                          <input type="hidden" name="userId" value={m.id} />
                          <ConfirmButton
                            message={`Make ${m.displayName} the team leader?${team.leaderId === user.id ? ' You’ll stay in the team as a driver but can no longer manage it.' : ''}`}
                            className="flex items-center gap-1.5 border border-line px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-widest text-dust hover:border-amber hover:text-amber"
                          >
                            <Crown className="size-3.5" /> Make leader
                          </ConfirmButton>
                        </form>
                        <form action={removeMember}>
                          <input type="hidden" name="teamId" value={team.id} />
                          <input type="hidden" name="userId" value={m.id} />
                          <ConfirmButton
                            message={`Remove ${m.displayName} from ${team.name}?`}
                            className="flex items-center gap-1.5 border border-line px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-widest text-dust hover:border-red hover:text-red"
                          >
                            <UserMinus className="size-3.5" /> Remove
                          </ConfirmButton>
                        </form>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>

          <section>
            <p className="font-display text-3xl font-extrabold uppercase leading-none">Invite a driver</p>
            <p className="mt-2 max-w-lg text-sm text-dust">
              Enter their username. They join once they accept; drivers can only be in one team at a time.
            </p>
            <div className="mt-5 max-w-lg">
              <InviteForm teamId={team.id} />
            </div>
            {invites.length > 0 && (
              <>
                <p className="mt-8 font-mono text-[11px] uppercase tracking-[0.2em] text-smoke">Waiting for an answer</p>
                <ul className="mt-3 border-t border-line">
                  {invites.map((i) => (
                    <li key={i.inviteId} className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-line py-3">
                      <p className="min-w-0 flex-1">
                        <Flag code={i.nationality} className="mr-2 align-[-1px] text-[13px]" />
                        <span className="text-paper">{i.displayName}</span>{' '}
                        <span className="font-mono text-xs text-smoke">
                          @{i.username} · invited {day(i.createdAt)}
                          {i.invitedBy ? ` by ${i.invitedBy}` : ''}
                        </span>
                      </p>
                      <form action={cancelInvite}>
                        <input type="hidden" name="teamId" value={team.id} />
                        <input type="hidden" name="inviteId" value={i.inviteId} />
                        <button className="flex items-center gap-1.5 border border-line px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-widest text-dust hover:border-red hover:text-red">
                          <X className="size-3.5" /> Cancel invite
                        </button>
                      </form>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </div>

        <aside className="space-y-8">
          <div className="border border-line bg-pit">
            <div className="kerb h-1.5" />
            <div className="p-6">
              <p className="mb-5 font-display text-3xl font-extrabold uppercase leading-none">Team details</p>
              <TeamForm
                initial={{ id: team.id, name: team.name, nationality: team.nationality, description: team.description }}
              />
            </div>
          </div>
          <section className="border border-red/30 p-6">
            <p className="font-display text-2xl font-extrabold uppercase">Danger zone</p>
            <p className="mt-1 text-sm text-dust">
              Deleting the team removes its page and memberships. Past results and event entries keep the team’s name.
            </p>
            <form action={deleteTeam} className="mt-4">
              <input type="hidden" name="teamId" value={team.id} />
              <ConfirmButton
                message={`Delete ${team.name}? This can’t be undone.`}
                className="flex items-center gap-2 border border-red/50 px-4 py-2.5 text-sm text-red transition-colors hover:bg-red hover:text-ink"
              >
                <Trash2 className="size-4" /> Delete team
              </ConfirmButton>
            </form>
          </section>
        </aside>
      </div>
    </div>
  )
}
