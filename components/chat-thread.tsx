'use client'
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport, type UIMessage } from 'ai'
import { closeSession } from '@/app/actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { KICKOFF, textOf } from '@/lib/prompt'
import type { Session } from '@/lib/store'

async function speak(t: string) {
  try {
    const r = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: t }),
    })
    if (!r.ok) throw new Error('tts')
    const { audio } = await r.json()
    await new Audio(`data:audio/mp3;base64,${audio}`).play()
  } catch {
    speechSynthesis.cancel()
    speechSynthesis.speak(new SpeechSynthesisUtterance(t)) // free browser fallback
  }
}

export function ChatThread({ session, initialMessages }: { session: Session; initialMessages: UIMessage[] }) {
  const closed = session.status === 'closed'
  const transport = useMemo(
    () => new DefaultChatTransport({ api: '/api/chat', body: { sessionId: session.id } }),
    [session.id],
  )
  const { messages, sendMessage, status, error } = useChat({ id: session.id, messages: initialMessages, transport })
  const [input, setInput] = useState('')
  const [tts, setTts] = useState(false)
  const [listening, setListening] = useState(false)
  const started = useRef(false)
  const prev = useRef(status)
  const bottom = useRef<HTMLDivElement>(null)
  const busy = status === 'submitted' || status === 'streaming'

  useEffect(() => {
    if (!closed && !started.current && messages.length === 0) {
      started.current = true
      sendMessage({ text: KICKOFF })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => bottom.current?.scrollIntoView({ behavior: 'smooth' }), [messages])

  useEffect(() => {
    if (prev.current === 'streaming' && status === 'ready' && tts) {
      const last = messages.at(-1)
      if (last?.role === 'assistant') speak(textOf(last))
    }
    prev.current = status
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  function mic() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) return alert('Speech recognition is not supported in this browser. Try Chrome.')
    const r = new SR()
    r.lang = 'en-US'
    r.onresult = (e: any) => setInput((v) => `${v} ${e.results[0][0].transcript}`.trim())
    r.onend = () => setListening(false)
    setListening(true)
    r.start()
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!input.trim() || busy) return
    sendMessage({ text: input.trim().slice(0, 2000) })
    setInput('')
  }

  const visible = messages.filter((m) => textOf(m) !== KICKOFF)

  return (
    <div className="flex h-screen flex-col">
      <header className="flex items-center justify-between border-b border-white/10 px-6 py-3">
        <div>
          <h2 className="font-semibold">{session.title}</h2>
          <p className="text-xs text-slate-400">{session.difficulty} · {session.type} · {session.count} questions</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setTts((v) => !v)}>
            {tts ? '🔊 Voice on' : '🔇 Voice off'}
          </Button>
          {closed ? (
            <Link href={`/interview/${session.id}/feedback`} className="rounded-md bg-indigo-500 px-3 py-1.5 text-sm hover:bg-indigo-400">
              View feedback
            </Link>
          ) : (
            <form action={closeSession.bind(null, session.id)}>
              <Button size="sm" variant="destructive" type="submit">End interview</Button>
            </form>
          )}
        </div>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto px-6 py-4">
        {visible.map((m) => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm ${m.role === 'user' ? 'bg-indigo-500' : 'bg-white/10'}`}>
              {textOf(m)}
            </div>
          </div>
        ))}
        {status === 'submitted' && <p className="text-sm text-slate-400">Interviewer is typing…</p>}
        {error && <p className="text-sm text-red-400">{error.message}</p>}
        <div ref={bottom} />
      </div>

      <div className="border-t border-white/10 p-4">
        {closed ? (
          <Alert><AlertDescription>This interview is closed. Open the feedback to review your performance.</AlertDescription></Alert>
        ) : (
          <form onSubmit={submit} className="flex gap-2">
            <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type your answer…" disabled={busy} />
            <Button type="button" variant="outline" onClick={mic} disabled={busy}>{listening ? '🎙️…' : '🎤'}</Button>
            <Button type="submit" disabled={busy || !input.trim()} className="bg-indigo-500 text-white hover:bg-indigo-400">Send</Button>
          </form>
        )}
      </div>
    </div>
  )
}
