import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ClipboardList, LogOut, ShieldCheck, UsersRound } from 'lucide-react'
import { AuthShell } from '@/components/AuthShell'
import { getCurrentUser } from '@/lib/auth'
import { signOut } from '@/app/actions/auth'
import { fmtDate } from '@/lib/format'
import { countryName } from '@/lib/countries'
import { Flag } from '@/components/ui'
import { ProfileForm } from '@/components/ProfileForm'
import { InviteCard } from '@/components/teams/InviteCard'
import { getMembership, invitesFor } from '@/lib/teams'
import { canCreateTeam, isStaff, ROLE_LABEL } from '@/lib/account-rules'

export const metadata: Metadata = { title: 'Your account' }

export default async function AccountPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/sign-in?next=/account')
  const [team, invites] = await Promise.all([getMembership(user.id), invitesFor(user.id)])

  const rows: [string, React.ReactNode][] = [
    ['Display name', user.displayName],
    [
      'Nationality',
      user.nationality ? (
        <span className="inline-flex items-center gap-2">
          <Flag code={user.nationality} />
          {countryName(user.nationality)}
        </span>
      ) : (
        <span className="text-smoke">Not set</span>
      ),
    ],
    ['Username', `@${user.username}`],
    ['Role', ROLE_LABEL[user.role]],
    [
      'Team',
      team ? (
        <Link href={`/teams/${team.slug}`} className="hover:text-signal">
          {team.name}
          {team.isLeader ? ' · leader' : ''}
        </Link>
      ) : (
        <span className="text-smoke">Privateer</span>
      ),
    ],
    ['Member since', fmtDate(user.createdAt.toISOString().slice(0, 10))],
  ]

  return (
    <AuthShell
      eyebrow="Your account"
      title={user.displayName}
      intro="You're signed in. Change how your name and flag appear on entry lists and leaderboards, answer team invitations and keep track of your event entries."
    >
      {invites.length > 0 && (
        <div className="mb-8 space-y-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber">Team invitations</p>
          {invites.map((i) => (
            <InviteCard key={i.id} invite={i} inTeam={!!team} />
          ))}
        </div>
      )}
      <dl className="divide-y divide-line-soft border-y border-line-soft">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-baseline justify-between gap-4 py-3.5">
            <dt className="font-mono text-[11px] uppercase tracking-[0.18em] text-dust">{k}</dt>
            <dd className="truncate text-right text-paper">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-8">
        <p className="mb-4 font-display text-2xl font-extrabold uppercase leading-none">Edit profile</p>
        <ProfileForm displayName={user.displayName} nationality={user.nationality} />
      </div>
      <div className="mt-8 border-t border-line-soft" />
      {isStaff(user) && (
        <Link
          href="/admin"
          className="mt-6 flex w-full items-center justify-center gap-2 bg-signal px-4 py-3 font-display text-lg font-bold uppercase tracking-wider text-ink transition-colors hover:bg-paper"
        >
          <ShieldCheck className="size-4" /> {user.role === 'admin' ? 'Manage events' : 'Manage my events'}
        </Link>
      )}
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Link
          href="/my-entries"
          className="flex items-center justify-center gap-2 border border-line px-4 py-3 text-sm text-paper transition-colors hover:border-signal hover:text-signal"
        >
          <ClipboardList className="size-4" /> My entries
        </Link>
        <Link
          href={team ? `/teams/${team.slug}` : canCreateTeam(user) ? '/teams/new' : '/teams'}
          className="flex items-center justify-center gap-2 border border-line px-4 py-3 text-sm text-paper transition-colors hover:border-signal hover:text-signal"
        >
          <UsersRound className="size-4" /> {team ? 'My team' : canCreateTeam(user) ? 'Create a team' : 'Teams'}
        </Link>
      </div>
      <form action={signOut} className="mt-3">
        <button
          type="submit"
          className="flex w-full items-center justify-center gap-2 border border-line px-4 py-3 font-display text-lg font-bold uppercase tracking-wider text-paper transition-colors hover:border-signal hover:text-signal"
        >
          <LogOut className="size-4" /> Sign out
        </button>
      </form>
    </AuthShell>
  )
}
