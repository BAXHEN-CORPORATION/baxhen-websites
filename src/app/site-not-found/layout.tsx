import type { ReactNode } from 'react'

import '@/app/globals.css'

// This route sits outside the existing route groups and needs its own root layout.
export default function SiteNotFoundLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
