import type { Metadata } from 'next'
import { ClerkProvider } from '@clerk/nextjs'
import './globals.css'

export const metadata: Metadata = {
  title: 'AI Interview Coach',
  description: 'Practice interviews with an AI interviewer and get instant feedback',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="en" className="dark">
        <body className="min-h-screen bg-slate-950 text-slate-100 antialiased">{children}</body>
      </html>
    </ClerkProvider>
  )
}
