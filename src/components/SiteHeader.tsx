'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { Menu, X, MessageSquare, UserRound } from 'lucide-react'
import clsx from 'clsx'
import { Logo } from './Logo'
import { DISCORD_URL } from '@/lib/fixtures'

const NAV = [
  { href: '/events', label: 'Events' },
  { href: '/results', label: 'Results' },
  { href: '/tools', label: 'Tools' },
]

export function SiteHeader() {
  const path = usePathname()
  const [open, setOpen] = useState(false)
  const active = (href: string) => path === href || path.startsWith(href + '/')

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
          <a
            href={DISCORD_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 px-3 py-2 text-sm text-dust transition-colors hover:text-paper"
          >
            <MessageSquare className="size-4" /> Discord
          </a>
          <span
            title="Driver accounts open in the next release"
            className="flex cursor-default items-center gap-2 border border-line px-3.5 py-2 text-sm text-dust"
          >
            <UserRound className="size-4" /> Sign in
            <span className="font-mono text-[10px] uppercase tracking-widest text-amber">Soon</span>
          </span>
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
          <a href={DISCORD_URL} target="_blank" rel="noreferrer" className="mt-5 flex items-center gap-2 text-dust">
            <MessageSquare className="size-4" /> Join the Discord
          </a>
        </nav>
      )}
    </header>
  )
}
