export function LogoMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 24" className={className} aria-hidden="true">
      <path d="M2 22 L14 2 H22 L10 22 Z" fill="currentColor" />
      <path d="M16 22 L28 2 H32 L20 22 Z" fill="var(--color-signal)" />
      <path d="M24 22 L36 2 H38 L26 22 Z" fill="var(--color-signal)" opacity="0.55" />
    </svg>
  )
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark className="h-6 w-10 text-paper" />
      <span className="font-display text-2xl font-extrabold uppercase leading-none tracking-wide">
        Auto<span className="text-signal">-</span>Beam
      </span>
    </span>
  )
}
