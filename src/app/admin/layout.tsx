import type { Metadata } from 'next'
import { requireAdmin } from '@/lib/auth'
import { AdminNav } from '@/components/admin/AdminNav'

export const metadata: Metadata = { title: 'Admin', robots: { index: false } }

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin()
  return (
    <div className="mx-auto max-w-7xl px-5 pt-10 md:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
        <p className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.22em] text-signal">
          <span className="kerb h-2 w-8" /> Race control · signed in as {admin.displayName}
        </p>
        <AdminNav />
      </div>
      {children}
    </div>
  )
}
