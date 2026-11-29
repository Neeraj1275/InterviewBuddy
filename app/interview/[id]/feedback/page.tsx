import { auth } from '@clerk/nextjs/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { generateText } from 'ai'
import { google } from '@ai-sdk/google'
import { redis, getSession, getMessages } from '@/lib/store'
import { perDay } from '@/lib/ratelimit'
import { MODEL, KICKOFF, FEEDBACK_SYSTEM, textOf } from '@/lib/prompt'

export const maxDuration = 60

export default async function Feedback({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { userId } = await auth()
  const s = await getSession(id)
  if (!userId || !s || s.userId !== userId) notFound()

  let body: string
  if (s.status !== 'closed') {
    body = 'End the interview first to receive feedback.'
  } else {
    const key = `feedback:${id}`
    let fb = await redis.get<string>(key) // cached
    if (!fb) {
      const msgs = (await getMessages(id)).filter((m) => textOf(m) !== KICKOFF)
      if (msgs.length < 2) {
        fb = 'Not enough answers to analyse. Try a longer interview.'
      } else if (!(await perDay.limit(userId)).success) {
        fb = 'Daily usage limit reached. Please try again tomorrow.'
      } else {
        const transcript = msgs
          .map((m) => `${m.role === 'user' ? 'Candidate' : 'Interviewer'}: ${textOf(m)}`)
          .join('\n')
        const r = await generateText({
          model: google(MODEL),
          system: FEEDBACK_SYSTEM,
          prompt: `Role: ${s.title}\n\n${transcript}`,
          maxOutputTokens: 900,
        })
        fb = r.text
        await redis.set(key, fb)
      }
    }
    body = fb
  }

  return (
    <div className="mx-auto max-w-2xl p-8">
      <h1 className="mb-1 text-3xl font-bold">Feedback</h1>
      <p className="mb-6 text-slate-400">{s.title} · {s.difficulty} · {s.type}</p>
      <div className="whitespace-pre-wrap rounded-2xl border border-white/10 bg-white/5 p-6 text-sm leading-relaxed">{body}</div>
      <Link href={`/interview/${id}`} className="mt-6 inline-block text-sm text-indigo-300 hover:underline">← Review conversation</Link>
    </div>
  )
}
