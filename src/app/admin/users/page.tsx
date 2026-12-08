import type { Metadata } from 'next'
import { asc } from 'drizzle-orm'
import { ShieldCheck } from 'lucide-react'
import clsx from 'clsx'
import { db } from '../../../../db'
import { users } from '../../../../db/schema'
import { requireAdmin } from '@/lib/auth'
import { setRole } from '@/app/actions/admin'
import { OWNER_USERNAME } from '@/lib/account-rules'
import { fmtDate } from '@/lib/format'
import { CreateAccountForm, EditDetailsForm, ResetPasswordForm } from '@/components/admin/AccountForms'
import { Flag } from '@/components/ui'

export const metadata: Metadata = { title: 'Accounts · Admin' }
export const dynamic = 'force-dynamic'

export default async function AdminUsersPage() {
  const me = await requireAdmin('/admin/users')
  const list = await db
    .select({
      id: users.id,
      username: users.username,
      displayName: users.displayName,
      nationality: users.nationality,
      role: users.role,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(asc(users.createdAt))
  const admins = list.filter((u) => u.role === 'admin').length

  return (
    <div className="grid gap-12 pt-10 lg:grid-cols-[1fr_380px]">
      <div className="min-w-0">
        <h1 className="font-display text-[clamp(2.75rem,7vw,5rem)] font-black uppercase leading-[0.88]">
          Accounts
        </h1>
        <p className="mt-3 max-w-xl text-dust">
          {list.length} account{list.length === 1 ? '' : 's'} · {admins} admin{admins === 1 ? '' : 's'}. Admins can create and
          edit events and manage accounts. Promote anyone here, or create a new admin account on the right.
        </p>

        <ul className="mt-8 border-t border-line">
          {list.map((u) => {
            const isOwner = u.username === OWNER_USERNAME
            const isMe = u.id === me.id
            const admin = u.role === 'admin'
            return (
              <li key={u.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-line py-4">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <Flag code={u.nationality} className="text-[13px]" />
                    <span className="font-medium text-paper">{u.displayName}</span>
                    <span className="font-mono text-xs text-smoke">@{u.username}</span>
                    {admin && (
                      <span className="inline-flex items-center gap-1 border border-signal/60 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-signal">
                        <ShieldCheck className="size-3" /> Admin
                      </span>
                    )}
                    {isOwner && (
                      <span className="border border-line px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-dust">Owner</span>
                    )}
                    {isMe && <span className="font-mono text-[10px] uppercase tracking-widest text-smoke">· you</span>}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-smoke">Joined {fmtDate(u.createdAt.toISOString().slice(0, 10))}</p>
                </div>
                {!isOwner && !isMe && (
                  <div className="flex flex-wrap items-center gap-2">
                    <form action={setRole}>
                      <input type="hidden" name="id" value={u.id} />
                      <input type="hidden" name="role" value={admin ? 'user' : 'admin'} />
                      <button
                        type="submit"
                        className={clsx(
                          'border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-widest transition-colors',
                          admin
                            ? 'border-line text-dust hover:border-red hover:text-red'
                            : 'border-signal/60 text-signal hover:bg-signal hover:text-ink',
                        )}
                      >
                        {admin ? 'Remove admin' : 'Make admin'}
                      </button>
                    </form>
                    <EditDetailsForm
                      userId={u.id}
                      username={u.username}
                      displayName={u.displayName}
                      nationality={u.nationality}
                    />
                    <ResetPasswordForm userId={u.id} username={u.username} />
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="border border-line bg-pit">
          <div className="kerb h-1.5" />
          <div className="p-6">
            <p className="font-display text-3xl font-extrabold uppercase leading-none">Create account</p>
            <p className="mt-2 text-sm text-dust">Set up an admin (or competitor) account and hand over the password.</p>
            <div className="mt-6">
              <CreateAccountForm />
            </div>
          </div>
        </div>
      </aside>
    </div>
  )
}
