'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import clsx from 'clsx'

const LINKS = [
  { href: '/admin', label: 'Events', match: (p: string) => p === '/admin' || p.startsWith('/admin/events') },
  { href: '/admin/rulesets', label: 'Rulesets', match: (p: string) => p.startsWith('/admin/rulesets') },
  { href: '/admin/users', label: 'Accounts', match: (p: string) => p.startsWith('/admin/users') },
]

export function AdminNav() {
  const path = usePathname()
  return (
    <nav className="flex flex-wrap gap-1" aria-label="Admin">
      {LINKS.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className={clsx(
            'border px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors',
            l.match(path) ? 'border-paper bg-paper text-ink' : 'border-line text-dust hover:border-dust hover:text-paper',
          )}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  )
}
