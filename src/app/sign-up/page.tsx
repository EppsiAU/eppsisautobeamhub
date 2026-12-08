import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/AuthForm'
import { AuthShell } from '@/components/AuthShell'
import { getCurrentUser, safeNext } from '@/lib/auth'

export const metadata: Metadata = { title: 'Create account' }

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams
  const target = next ? safeNext(next) : undefined
  if (await getCurrentUser()) redirect(target ?? '/account')

  return (
    <AuthShell
      eyebrow="Driver accounts"
      title="Get on the grid"
      intro="Pick a username and a display name — that's it. No email needed."
    >
      <AuthForm mode="sign-up" next={target} />
    </AuthShell>
  )
}
