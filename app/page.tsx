import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export default async function Home() {
  const { userId } = await auth()
  if (userId) redirect('/interview')
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 px-6 text-center">
      <h1 className="text-5xl font-bold">Ace your next interview</h1>
      <p className="max-w-xl text-slate-300">
        Realistic AI-led interviews, instant feedback, and a record of every practice session.
      </p>
      <Link href="/sign-in" className="rounded-lg bg-indigo-500 px-6 py-3 font-medium hover:bg-indigo-400">
        Get started
      </Link>
    </main>
  )
}
