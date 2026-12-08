import type { Metadata } from 'next'
import { Big_Shoulders, Instrument_Sans, JetBrains_Mono } from 'next/font/google'
import { SiteHeader } from '@/components/SiteHeader'
import { SiteFooter } from '@/components/SiteFooter'
import 'flag-icons/css/flag-icons.min.css'
import './globals.css'

const shoulders = Big_Shoulders({ subsets: ['latin'], axes: ['opsz'], variable: '--font-shoulders' })
const instrument = Instrument_Sans({ subsets: ['latin'], variable: '--font-instrument' })
const jetbrains = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500', '700'], variable: '--font-jetbrains' })

export const metadata: Metadata = {
  title: { default: "Eppsi's Autobeam Hub — Automation × BeamNG.drive competitions", template: "%s · Eppsi's Autobeam Hub" },
  description:
    "Events, regulations, results and tools for Eppsi's Autobeam Hub — community competitions for cars built in Automation and raced in BeamNG.drive.",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${shoulders.variable} ${instrument.variable} ${jetbrains.variable}`}>
      <body className="grain flex min-h-dvh flex-col">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  )
}
