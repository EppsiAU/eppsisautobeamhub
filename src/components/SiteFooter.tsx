import Link from 'next/link'
import { Logo } from './Logo'
import { DISCORD_URL } from '@/lib/fixtures'

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="chequer h-3 opacity-[0.12]" />
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:px-8">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-dust">
            Community competitions for cars designed in Automation and raced in BeamNG.drive. One place for every
            event, rulebook and result.
          </p>
        </div>
        <FooterCol title="Compete" links={[['/events', 'Event directory'], ['/events?status=registration', 'Open registrations'], ['/teams', 'Teams'], ['/tools', 'Eligibility check']]} />
        <FooterCol title="Results" links={[['/results', 'Championship standings'], ['/results?view=drivers', 'Driver rankings'], ['/results?view=teams', 'Team rankings']]} />
        <div>
          <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-smoke">Community</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href="/announcements" className="text-dust hover:text-paper">
                Announcements
              </Link>
            </li>
            <li>
              <a href={DISCORD_URL} target="_blank" rel="noreferrer" className="text-dust hover:text-paper">
                Eppsi's Autobeam Hub Discord
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line-soft">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-2 px-5 py-5 font-mono text-[11px] uppercase tracking-widest text-smoke md:px-8">
          <span>Eppsi&apos;s Autobeam Hub · Fan-run competition series</span>
          <span>Not affiliated with Camshaft Software or BeamNG GmbH</span>
        </div>
      </div>
    </footer>
  )
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-smoke">{title}</h3>
      <ul className="mt-4 space-y-2.5 text-sm">
        {links.map(([href, label]) => (
          <li key={href}>
            <Link href={href} className="text-dust hover:text-paper">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
