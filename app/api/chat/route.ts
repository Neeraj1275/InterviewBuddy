import { streamText, convertToModelMessages, type UIMessage } from 'ai'
import { google } from '@ai-sdk/google'
import { auth } from '@clerk/nextjs/server'
import { getSession, saveMessages } from '@/lib/store'
import { perDay } from '@/lib/ratelimit'
import { MODEL, interviewerPrompt, textOf } from '@/lib/prompt'

export const maxDuration = 30

export async function POST(req: Request) {
  const { userId } = await auth()
  if (!userId) return new Response('Unauthorized', { status: 401 })

  const { sessionId, messages }: { sessionId: string; messages: UIMessage[] } = await req.json()
  const s = await getSession(sessionId)
  if (!s || s.userId !== userId) return new Response('Not found', { status: 404 })
  if (s.status === 'closed') return new Response('Interview is closed', { status: 403 })

  const last = messages.at(-1)
  if (!last || textOf(last).length > 2000) return new Response('Message too long', { status: 413 })
  if (!(await perDay.limit(userId)).success) return new Response('Daily limit reached', { status: 429 })

  const result = streamText({
    model: google(MODEL),
    system: interviewerPrompt(s),
    messages: await convertToModelMessages(messages.slice(-40)),
    maxOutputTokens: 300,
  })

  return result.toUIMessageStreamResponse({
    originalMessages: messages,
    onFinish: async ({ messages: all }) => {
      await saveMessages(sessionId, all)
    },
  })
}
