'use client'

import { Trash2 } from 'lucide-react'
import { deleteEvent } from '@/app/actions/admin'

export function DeleteEventButton({ id, name }: { id: number; name: string }) {
  return (
    <form
      action={deleteEvent}
      onSubmit={(e) => {
        if (!confirm(`Delete “${name}” with its whole schedule and results? This can’t be undone.`)) e.preventDefault()
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        className="flex items-center gap-2 border border-red/50 px-4 py-2.5 text-sm text-red transition-colors hover:bg-red hover:text-ink"
      >
        <Trash2 className="size-4" /> Delete event
      </button>
    </form>
  )
}
