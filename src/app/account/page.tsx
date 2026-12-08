import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { AuthShell } from '@/components/AuthShell'
import { getCurrentUser } from '@/lib/auth'
import { signOut } from '@/app/actions/auth'
import { fmtDate } from '@/lib/format'

export const metadata: Metadata = { title: 'Your account' }

export default async function AccountPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/sign-in?next=/account')

  const rows = [
    ['Display name', user.displayName],
    ['Username', `@${user.username}`],
    ['Member since', fmtDate(user.createdAt.toISOString().slice(0, 10))],
  ]

  return (
    <AuthShell
      eyebrow="Your account"
      title={user.displayName}
      intro="You're signed in. Event registration and driver profiles will hook into this account as they launch."
    >
      <dl className="divide-y divide-line-soft border-y border-line-soft">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-baseline justify-between gap-4 py-3.5">
            <dt className="font-mono text-[11px] uppercase tracking-[0.18em] text-dust">{k}</dt>
            <dd className="truncate text-right text-paper">{v}</dd>
          </div>
        ))}
      </dl>
      <form action={signOut} className="mt-6">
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
