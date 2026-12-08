import clsx from 'clsx'
import { FILE_STATUS_LABEL, type VehicleFileStatus } from '@/lib/vehicle-file-rules'

export function VehicleFileStatusBadge({ status, className }: { status: VehicleFileStatus; className?: string }) {
  const tone = {
    submitted: 'border-amber/60 text-amber',
    approved: 'border-green/60 text-green',
    changes: 'border-signal/60 text-signal',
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
      {FILE_STATUS_LABEL[status]}
    </span>
  )
}
