import clsx from 'clsx'

export const inputCls =
  'w-full border border-line bg-ink px-3 py-2.5 text-paper outline-none transition-colors placeholder:text-smoke hover:border-dust/50 focus:border-signal focus-visible:outline-none'

export const labelCls = 'mb-2 block font-mono text-[11px] uppercase tracking-[0.18em] text-dust'

export function Field({
  label,
  hint,
  className,
  ...input
}: { label: string; hint?: string; className?: string } & React.InputHTMLAttributes<HTMLInputElement> & { name: string }) {
  return (
    <label className={clsx('block', className)}>
      <span className={labelCls}>{label}</span>
      <input id={input.name} className={inputCls} {...input} />
      {hint && <span className="mt-1.5 block text-xs text-smoke">{hint}</span>}
    </label>
  )
}

export function Select({
  label,
  hint,
  options,
  className,
  ...select
}: {
  label: string
  hint?: string
  className?: string
  options: { value: string; label: string }[]
} & React.SelectHTMLAttributes<HTMLSelectElement> & { name: string }) {
  return (
    <label className={clsx('block', className)}>
      <span className={labelCls}>{label}</span>
      <select id={select.name} className={clsx(inputCls, 'appearance-none')} {...select}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {hint && <span className="mt-1.5 block text-xs text-smoke">{hint}</span>}
    </label>
  )
}

export function TextArea({
  label,
  hint,
  className,
  ...area
}: { label: string; hint?: string; className?: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  name: string
}) {
  return (
    <label className={clsx('block', className)}>
      <span className={labelCls}>{label}</span>
      <textarea id={area.name} className={clsx(inputCls, 'resize-y leading-relaxed')} {...area} />
      {hint && <span className="mt-1.5 block text-xs text-smoke">{hint}</span>}
    </label>
  )
}

export function FormMessage({ error, ok }: { error?: string; ok?: string }) {
  if (error)
    return (
      <p role="alert" className="rise border-l-[3px] border-red bg-red/10 px-4 py-3 text-sm text-paper">
        {error}
      </p>
    )
  if (ok)
    return (
      <p role="status" className="rise border-l-[3px] border-green bg-green/10 px-4 py-3 text-sm text-paper">
        {ok}
      </p>
    )
  return null
}

export function Fieldset({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid gap-6 border-t border-line pt-8 md:grid-cols-[220px_1fr]">
      <legend className="sr-only">{title}</legend>
      <div>
        <p className="font-display text-2xl font-extrabold uppercase leading-none">{title}</p>
        {intro && <p className="mt-2 text-sm text-smoke">{intro}</p>}
      </div>
      <div className="grid min-w-0 gap-5">{children}</div>
    </fieldset>
  )
}
