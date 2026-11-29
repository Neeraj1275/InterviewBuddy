import { Redis } from '@upstash/redis'
import type { UIMessage } from 'ai'

export const redis = Redis.fromEnv()

export type Session = {
  id: string
  userId: string
  title: string
  jobDesc?: string
  difficulty: string
  type: string
  count: number
  status: 'active' | 'closed'
  createdAt: number
}

export const getSession = (id: string) => redis.get<Session>(`session:${id}`)
export const getMessages = async (id: string) =>
  (await redis.get<UIMessage[]>(`msgs:${id}`)) ?? []
export const saveMessages = (id: string, m: UIMessage[]) => redis.set(`msgs:${id}`, m)
