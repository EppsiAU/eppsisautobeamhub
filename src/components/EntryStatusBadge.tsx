import clsx from 'clsx'
import { ENTRY_STATUS_LABEL, type EntryStatus } from '@/lib/entry-rules'

export function EntryStatusBadge({ status, className }: { status: EntryStatus; className?: string }) {
  const tone = {
    pending: 'border-amber/60 text-amber',
    approved: 'border-green/60 text-green',
    rejected: 'border-red/50 text-red',
  }[status]
  return (
    <span
      className={clsx(
        'inline-flex items-center border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.16em]',
        tone,
        className,
      )}
    >
      {ENTRY_STATUS_LABEL[status]}
    </span>
  )
}
