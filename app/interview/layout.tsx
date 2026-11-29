import Link from 'next/link'
import { UserButton } from '@clerk/nextjs'
import { fetchInterviewSessions } from '@/app/actions'

export default async function InterviewLayout({ children }: { children: React.ReactNode }) {
  const sessions = await fetchInterviewSessions()
  return (
    <div className="flex h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900">
      <aside className="flex w-64 shrink-0 flex-col gap-3 border-r border-white/10 p-4">
        <Link href="/interview" className="rounded-lg bg-indigo-500 px-3 py-2 text-center font-medium hover:bg-indigo-400">
          + New interview
        </Link>
        <nav className="flex-1 space-y-1 overflow-y-auto">
          {sessions.length === 0 ? (
            <p className="px-1 text-sm text-slate-400">No interviews yet</p>
          ) : (
            sessions.map((s) => (
              <Link key={s.id} href={`/interview/${s.id}`} className="block rounded-lg px-3 py-2 text-sm hover:bg-white/10">
                <span className="block truncate">{s.title}</span>
                <span className="text-xs text-slate-400">
                  {s.status === 'closed' ? 'Completed' : 'In progress'} · {new Date(s.createdAt).toLocaleDateString()}
                </span>
              </Link>
            ))
          )}
        </nav>
        <UserButton />
      </aside>
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  )
}
