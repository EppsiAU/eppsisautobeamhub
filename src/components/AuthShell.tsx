import { Eyebrow } from './ui'

export function AuthShell({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string
  title: string
  intro: string
  children: React.ReactNode
}) {
  return (
    <div className="timing-grid border-b border-line">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 md:grid-cols-[1fr_minmax(0,28rem)] md:gap-16 md:px-8 md:py-24">
        <div className="rise flex flex-col justify-center">
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1 className="mt-4 font-display text-6xl font-black uppercase leading-[0.9] tracking-tight md:text-8xl">
            {title}
          </h1>
          <p className="mt-6 max-w-md text-dust">{intro}</p>
          <div className="kerb mt-10 hidden h-2 w-40 md:block" />
        </div>
        <div className="rise border border-line bg-pit p-6 md:p-8" style={{ animationDelay: '80ms' }}>
          {children}
        </div>
      </div>
    </div>
  )
}
