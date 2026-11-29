import { auth } from '@clerk/nextjs/server'

export async function POST(req: Request) {
  const { userId } = await auth()
  if (!userId) return new Response('Unauthorized', { status: 401 })
  const key = process.env.GOOGLE_TTS_API_KEY
  if (!key) return new Response('TTS not configured', { status: 501 })

  const { text } = await req.json()
  const r = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${key}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      input: { text: String(text).slice(0, 1500) },
      voice: { languageCode: 'en-US', name: 'en-US-Standard-D' },
      audioConfig: { audioEncoding: 'MP3' },
    }),
  })
  if (!r.ok) return new Response('TTS failed', { status: 502 })
  const { audioContent } = await r.json()
  return Response.json({ audio: audioContent })
}
