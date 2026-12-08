import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/AuthForm'
import { AuthShell } from '@/components/AuthShell'
import { getCurrentUser, safeNext } from '@/lib/auth'

export const metadata: Metadata = { title: 'Sign in' }

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams
  const target = next ? safeNext(next) : undefined
  if (await getCurrentUser()) redirect(target ?? '/account')

  return (
    <AuthShell
      eyebrow="Driver accounts"
      title="Back in the paddock"
      intro="Sign in with your Eppsi's Autobeam Hub username and password."
    >
      <AuthForm mode="sign-in" next={target} />
    </AuthShell>
  )
}
