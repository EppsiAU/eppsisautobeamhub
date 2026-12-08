'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { ClipboardList, Menu, X, MessageSquare, ShieldCheck, UserRound } from 'lucide-react'
import clsx from 'clsx'
import { Logo } from './Logo'
import { DISCORD_URL } from '@/lib/fixtures'

const NAV = [
  { href: '/events', label: 'Events' },
  { href: '/results', label: 'Results' },
  { href: '/teams', label: 'Teams' },
  { href: '/tools', label: 'Tools' },
]

export function SiteHeader() {
  const path = usePathname()
  const [open, setOpen] = useState(false)
  const active = (href: string) => path === href || path.startsWith(href + '/')
  const user = useSessionUser(path)
  const accountHref = user ? '/account' : '/sign-in'

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-ink/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-8 px-5 md:px-8">
        <Link href="/" className="shrink-0" onClick={() => setOpen(false)}>
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={clsx(
                'relative px-3 py-2 font-display text-lg font-bold uppercase tracking-wider transition-colors',
                active(n.href) ? 'text-paper' : 'text-dust hover:text-paper',
              )}
            >
              {n.label}
              {active(n.href) && <span className="absolute inset-x-3 -bottom-[13px] h-[3px] bg-signal" />}
            </Link>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-3 md:flex">
          {user?.isStaff && (
            <Link
              href="/admin"
              className={clsx(
                'flex items-center gap-2 border px-3.5 py-2 text-sm transition-colors',
                active('/admin') ? 'border-signal bg-signal text-ink' : 'border-signal/50 text-signal hover:bg-signal hover:text-ink',
              )}
            >
              <ShieldCheck className="size-4" /> {user.isAdmin ? 'Admin' : 'Organiser'}
            </Link>
          )}
          {user && (
            <Link
              href="/my-entries"
              className={clsx(
                'hidden items-center gap-2 px-3 py-2 text-sm transition-colors lg:flex',
                active('/my-entries') ? 'text-paper' : 'text-dust hover:text-paper',
              )}
            >
              <ClipboardList className="size-4" /> My entries
            </Link>
          )}
          <a
            href={DISCORD_URL}
            target="_blank"
            rel="noreferrer"
            className="hidden items-center gap-2 px-3 py-2 text-sm text-dust transition-colors hover:text-paper lg:flex"
          >
            <MessageSquare className="size-4" /> Discord
          </a>
          <Link
            href={accountHref}
            className={clsx(
              'flex max-w-56 items-center gap-2 border px-3.5 py-2 text-sm transition-colors',
              user === undefined && 'invisible',
              active('/account') || active('/sign-in') || active('/sign-up')
                ? 'border-signal text-paper'
                : 'border-line text-dust hover:border-dust/50 hover:text-paper',
            )}
          >
            <UserRound className="size-4 shrink-0" />
            <span className="truncate">{user ? user.displayName : 'Sign in'}</span>
          </Link>
        </div>

        <button
          className="ml-auto p-2 md:hidden"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </div>

      {open && (
        <nav className="border-t border-line bg-ink px-5 pb-6 pt-2 md:hidden" aria-label="Mobile">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              onClick={() => setOpen(false)}
              className={clsx(
                'flex items-center justify-between border-b border-line-soft py-4 font-display text-3xl font-extrabold uppercase',
                active(n.href) ? 'text-signal' : 'text-paper',
              )}
            >
              {n.label}
            </Link>
          ))}
          {user?.isStaff && (
            <Link href="/admin" onClick={() => setOpen(false)} className="mt-5 flex items-center gap-2 text-signal">
              <ShieldCheck className="size-4" /> {user.isAdmin ? 'Admin' : 'Organiser'} · manage events
            </Link>
          )}
          {user && (
            <Link href="/my-entries" onClick={() => setOpen(false)} className="mt-5 flex items-center gap-2 text-paper">
              <ClipboardList className="size-4" /> My entries
            </Link>
          )}
          <Link
            href={accountHref}
            onClick={() => setOpen(false)}
            className="mt-5 flex items-center gap-2 text-paper"
          >
            <UserRound className="size-4" /> {user ? `${user.displayName} · Account` : 'Sign in / Create account'}
          </Link>
          <a href={DISCORD_URL} target="_blank" rel="noreferrer" className="mt-4 flex items-center gap-2 text-dust">
            <MessageSquare className="size-4" /> Join the Discord
          </a>
        </nav>
      )}
    </header>
  )
}

type HeaderUser = { username: string; displayName: string; isAdmin: boolean; isStaff: boolean } | null

export const PROFILE_CHANGED = 'ab:profile-changed'

/** undefined while loading, null when signed out. Re-checked on navigation so sign-in/out show up immediately. */
function useSessionUser(path: string) {
  const [user, setUser] = useState<HeaderUser | undefined>(undefined)
  useEffect(() => {
    let live = true
    const load = () =>
      fetch('/api/auth/me', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : { user: null }))
        .then((d: { user: HeaderUser }) => live && setUser(d.user))
        .catch(() => live && setUser(null))
    load()
    // Fired after the profile form saves, so a new display name shows without navigating.
    window.addEventListener(PROFILE_CHANGED, load)
    return () => {
      live = false
      window.removeEventListener(PROFILE_CHANGED, load)
    }
  }, [path])
  return user
}
