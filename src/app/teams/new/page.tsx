import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { requireUser } from '@/lib/auth'
import { canCreateTeam } from '@/lib/account-rules'
import { getMembership } from '@/lib/teams'
import { Eyebrow } from '@/components/ui'
import { TeamForm } from '@/components/teams/TeamForm'

export const metadata: Metadata = { title: 'Create a team' }
export const dynamic = 'force-dynamic'

export default async function NewTeamPage() {
  const user = await requireUser('/teams/new')
  if (!canCreateTeam(user)) notFound()
  const membership = await getMembership(user.id)
  if (membership) redirect(`/teams/${membership.slug}`)

  return (
    <div className="mx-auto grid max-w-7xl gap-12 px-5 pt-16 md:px-8 lg:grid-cols-[1fr_minmax(0,32rem)]">
      <div>
        <Link href="/teams" className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-dust hover:text-paper">
          <ArrowLeft className="size-4" /> All teams
        </Link>
        <Eyebrow className="mt-8">Team leader</Eyebrow>
        <h1 className="mt-4 font-display text-[clamp(3rem,8vw,6rem)] font-black uppercase leading-[0.88]">
          Start a <span className="text-dust">team</span>
        </h1>
        <p className="mt-5 max-w-md text-dust">
          You’ll lead the team: edit its details, invite drivers by username and remove members. Your teammates can enter
          events under the team’s name, and their results count towards the team standings.
        </p>
      </div>
      <div className="border border-line bg-pit p-6 md:p-8">
        <TeamForm initial={{ name: '', nationality: user.nationality, description: '' }} />
      </div>
    </div>
  )
}
