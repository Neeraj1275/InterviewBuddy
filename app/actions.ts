'use server'
import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { redis, getSession, type Session } from '@/lib/store'

export async function createSession(formData: FormData) {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in')
  const custom = formData.get('mode') === 'custom'
  const id = crypto.randomUUID()
  const s: Session = {
    id,
    userId,
    status: 'active',
    createdAt: Date.now(),
    title: custom
      ? String(formData.get('title') || 'Custom interview').slice(0, 100)
      : 'Software Engineer',
    jobDesc: custom ? String(formData.get('jobDesc') || '').slice(0, 3000) : undefined,
    difficulty: String(formData.get('difficulty') || 'medium'),
    type: String(formData.get('type') || 'mixed'),
    count: Math.min(15, Math.max(3, Number(formData.get('count')) || 5)),
  }
  await redis.set(`session:${id}`, s)
  await redis.zadd(`user:${userId}:sessions`, { score: s.createdAt, member: id })
  revalidatePath('/interview', 'layout')
  redirect(`/interview/${id}`)
}

export async function fetchInterviewSessions() {
  const { userId } = await auth()
  if (!userId) return []
  const ids = await redis.zrange<string[]>(`user:${userId}:sessions`, 0, -1, { rev: true })
  if (!ids.length) return []
  const rows = await redis.mget<(Session | null)[]>(...ids.map((i) => `session:${i}`))
  return rows.filter(Boolean) as Session[]
}

export async function closeSession(id: string) {
  const { userId } = await auth()
  const s = await getSession(id)
  if (!userId || !s || s.userId !== userId) redirect('/interview')
  await redis.set(`session:${id}`, { ...s, status: 'closed' })
  revalidatePath('/interview', 'layout')
  redirect(`/interview/${id}/feedback`)
}
