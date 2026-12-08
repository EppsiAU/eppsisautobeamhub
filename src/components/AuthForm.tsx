'use client'

import Link from 'next/link'
import { useActionState } from 'react'
import { ArrowRight, LoaderCircle } from 'lucide-react'
import { signIn, signUp, type AuthState } from '@/app/actions/auth'
import {
  DISPLAY_MAX,
  PASSWORD_MAX,
  PASSWORD_MIN,
  USERNAME_MAX,
  USERNAME_MIN,
  USERNAME_PATTERN,
} from '@/lib/account-rules'
import { NationalitySelect } from './NationalitySelect'

const inputCls =
  'w-full border border-line bg-ink px-3.5 py-3 text-paper outline-none transition-colors placeholder:text-smoke hover:border-dust/50 focus:border-signal focus-visible:outline-none'

function Field({
  label,
  hint,
  ...input
}: { label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement> & { name: string }) {
  return (
    <label className="block">
      <span className="mb-2 block font-mono text-[11px] uppercase tracking-[0.18em] text-dust">{label}</span>
      <input id={input.name} className={inputCls} {...input} />
      {hint && <span className="mt-1.5 block text-xs text-smoke">{hint}</span>}
    </label>
  )
}

export function AuthForm({ mode, next }: { mode: 'sign-in' | 'sign-up'; next?: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(mode === 'sign-in' ? signIn : signUp, {})
  const isUp = mode === 'sign-up'
  const swapHref = (isUp ? '/sign-in' : '/sign-up') + (next ? `?next=${encodeURIComponent(next)}` : '')

  return (
    <form action={action} className="space-y-5">
      {next && <input type="hidden" name="next" value={next} />}

      {state.error && (
        <p role="alert" className="rise border-l-[3px] border-red bg-red/10 px-4 py-3 text-sm text-paper">
          {state.error}
        </p>
      )}

      <Field
        label="Username"
        name="username"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        required
        minLength={isUp ? USERNAME_MIN : undefined}
        maxLength={USERNAME_MAX}
        pattern={isUp ? USERNAME_PATTERN : undefined}
        defaultValue={state.fields?.username}
        hint={isUp ? `${USERNAME_MIN}–${USERNAME_MAX} characters: letters, numbers, - and _. Not case-sensitive.` : undefined}
      />

      {isUp && (
        <Field
          label="Display name"
          name="displayName"
          autoComplete="nickname"
          required
          maxLength={DISPLAY_MAX}
          defaultValue={state.fields?.displayName}
          hint="How you appear on entry lists and results. You can use spaces and capitals, and change it later."
        />
      )}

      {isUp && (
        <label className="block">
          <span className="mb-2 block font-mono text-[11px] uppercase tracking-[0.18em] text-dust">Nationality</span>
          <NationalitySelect
            name="nationality"
            defaultValue={state.fields?.nationality ?? ''}
            className={inputCls}
          />
          <span className="mt-1.5 block text-xs text-smoke">Optional. Your flag appears next to your name on leaderboards.</span>
        </label>
      )}

      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete={isUp ? 'new-password' : 'current-password'}
        required
        minLength={isUp ? PASSWORD_MIN : undefined}
        maxLength={PASSWORD_MAX}
        hint={isUp ? `At least ${PASSWORD_MIN} characters.` : undefined}
      />

      {isUp && (
        <Field
          label="Confirm password"
          name="confirm"
          type="password"
          autoComplete="new-password"
          required
          minLength={PASSWORD_MIN}
          maxLength={PASSWORD_MAX}
        />
      )}

      <button
        type="submit"
        disabled={pending}
        className="group flex w-full items-center justify-center gap-2 bg-signal px-4 py-3.5 font-display text-lg font-extrabold uppercase tracking-wider text-ink transition-colors hover:bg-paper active:translate-y-px disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? (
          <>
            <LoaderCircle className="size-5 animate-spin" /> {isUp ? 'Creating account' : 'Signing in'}
          </>
        ) : (
          <>
            {isUp ? 'Create account' : 'Sign in'}
            <ArrowRight className="size-5 transition-transform group-hover:translate-x-0.5" />
          </>
        )}
      </button>

      <p className="border-t border-line-soft pt-5 text-sm text-dust">
        {isUp ? 'Already racing with us?' : "New to Eppsi's Autobeam Hub?"}{' '}
        <Link href={swapHref} className="text-paper underline decoration-signal underline-offset-4 hover:text-signal">
          {isUp ? 'Sign in' : 'Create an account'}
        </Link>
      </p>
    </form>
  )
}
