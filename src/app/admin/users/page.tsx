import type { Metadata } from 'next'
import { asc } from 'drizzle-orm'
import { ShieldCheck } from 'lucide-react'
import { db } from '../../../../db'
import { users } from '../../../../db/schema'
import { requireAdmin } from '@/lib/auth'
import { setRole } from '@/app/actions/admin'
import { OWNER_USERNAME, ROLE_HINT, ROLE_LABEL, ROLES, toRole } from '@/lib/account-rules'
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
  const tally = ROLES.map((r) => [r, list.filter((u) => toRole(u.role) === r).length] as const).filter(([, n]) => n > 0)

  return (
    <div className="grid gap-12 pt-10 lg:grid-cols-[1fr_380px]">
      <div className="min-w-0">
        <h1 className="font-display text-[clamp(2.75rem,7vw,5rem)] font-black uppercase leading-[0.88]">
          Accounts
        </h1>
        <p className="mt-3 max-w-xl text-dust">
          {list.length} account{list.length === 1 ? '' : 's'} ·{' '}
          {tally.map(([r, n]) => `${n} ${ROLE_LABEL[r].toLowerCase()}${n === 1 ? '' : 's'}`).join(' · ')}.
        </p>
        <ul className="mt-4 grid max-w-2xl gap-1 text-sm text-dust">
          {[...ROLES].reverse().map((r) => (
            <li key={r}>
              <span className="font-mono text-[11px] uppercase tracking-widest text-paper">{ROLE_LABEL[r]}</span> — {ROLE_HINT[r]}.
            </li>
          ))}
        </ul>
        <p className="mt-3 max-w-xl text-sm text-smoke">
          Change anyone’s role here, or create an account on the right. You can’t change your own role or the owner’s.
        </p>

        <ul className="mt-8 border-t border-line">
          {list.map((u) => {
            const isOwner = u.username === OWNER_USERNAME
            const isMe = u.id === me.id
            const role = toRole(u.role)
            return (
              <li key={u.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-line py-4">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <Flag code={u.nationality} className="text-[13px]" />
                    <span className="font-medium text-paper">{u.displayName}</span>
                    <span className="font-mono text-xs text-smoke">@{u.username}</span>
                    {role !== 'user' && (
                      <span
                        className={
                          role === 'admin'
                            ? 'inline-flex items-center gap-1 border border-signal/60 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-signal'
                            : 'inline-flex items-center gap-1 border border-amber/50 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-amber'
                        }
                      >
                        {role === 'admin' && <ShieldCheck className="size-3" />} {ROLE_LABEL[role]}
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
                    <form action={setRole} className="flex">
                      <input type="hidden" name="id" value={u.id} />
                      <select
                        name="role"
                        defaultValue={role}
                        aria-label={`Role for @${u.username}`}
                        className="border border-line bg-ink px-2 py-1.5 font-mono text-[10px] uppercase tracking-widest text-paper outline-none focus:border-signal"
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {ROLE_LABEL[r]}
                          </option>
                        ))}
                      </select>
                      <button
                        type="submit"
                        className="border border-l-0 border-signal/60 px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-widest text-signal transition-colors hover:bg-signal hover:text-ink"
                      >
                        Set role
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
            <p className="mt-2 text-sm text-dust">Set up an account with any role and hand over the password.</p>
            <div className="mt-6">
              <CreateAccountForm />
            </div>
          </div>
        </div>
      </aside>
    </div>
  )
}
