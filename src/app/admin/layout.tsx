import type { Metadata } from 'next'
import { requireStaff } from '@/lib/auth'
import { ROLE_LABEL } from '@/lib/account-rules'
import { AdminNav } from '@/components/admin/AdminNav'

export const metadata: Metadata = { title: 'Race control', robots: { index: false } }

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireStaff()
  return (
    <div className="mx-auto max-w-7xl px-5 pt-10 md:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
        <p className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.22em] text-signal">
          <span className="kerb h-2 w-8" /> Race control · {ROLE_LABEL[admin.role]} · {admin.displayName}
        </p>
        <AdminNav isAdmin={admin.role === 'admin'} />
      </div>
      {children}
    </div>
  )
}
