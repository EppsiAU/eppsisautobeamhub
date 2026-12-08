import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { LogOut, ShieldCheck } from 'lucide-react'
import { AuthShell } from '@/components/AuthShell'
import { getCurrentUser } from '@/lib/auth'
import { signOut } from '@/app/actions/auth'
import { fmtDate } from '@/lib/format'
import { countryName } from '@/lib/countries'
import { Flag } from '@/components/ui'
import { ProfileForm } from '@/components/ProfileForm'

export const metadata: Metadata = { title: 'Your account' }

export default async function AccountPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/sign-in?next=/account')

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
    ['Role', user.role === 'admin' ? 'Admin' : 'Competitor'],
    ['Member since', fmtDate(user.createdAt.toISOString().slice(0, 10))],
  ]

  return (
    <AuthShell
      eyebrow="Your account"
      title={user.displayName}
      intro="You're signed in. Change how your name and flag appear on entry lists and leaderboards here. Event registration will hook into this account as it launches."
    >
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
      {user.role === 'admin' && (
        <Link
          href="/admin"
          className="mt-6 flex w-full items-center justify-center gap-2 bg-signal px-4 py-3 font-display text-lg font-bold uppercase tracking-wider text-ink transition-colors hover:bg-paper"
        >
          <ShieldCheck className="size-4" /> Manage events
        </Link>
      )}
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
