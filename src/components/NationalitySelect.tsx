import clsx from 'clsx'
import { COUNTRIES } from '@/lib/countries'

/** Plain <select> of nationalities (with a "Prefer not to say" blank). Works in server and client components. */
export function NationalitySelect({
  className,
  ...select
}: React.SelectHTMLAttributes<HTMLSelectElement> & { name: string }) {
  return (
    <select id={select.name} className={clsx('appearance-none', className)} {...select}>
      <option value="">Prefer not to say</option>
      {COUNTRIES.map(([code, name]) => (
        <option key={code} value={code}>
          {name}
        </option>
      ))}
    </select>
  )
}
