export type ParsedFeedback = {
  score: number | null
  summary: string
  strengths: string[]
  improve: string[]
  questions: string[]
  next: string[]
}

const lines = (s?: string) =>
  (s ?? '')
    .split('\n')
    .map((l) => l.replace(/^[-*•]\s*/, '').replace(/\*\*/g, '').trim())
    .filter(Boolean)

// Returns null for old/unstructured feedback so the page can show the raw text instead.
export function parseFeedback(t: string): ParsedFeedback | null {
  const parts = t.split(/^##\s*/m)
  if (parts.length < 3) return null
  const sec: Record<string, string> = {}
  for (const p of parts.slice(1)) {
    const nl = p.indexOf('\n')
    if (nl < 0) continue
    sec[p.slice(0, nl).trim().toUpperCase()] = p.slice(nl + 1)
  }
  const score = Number(parts[0].match(/SCORE:\s*(\d+(?:\.\d+)?)/i)?.[1])
  return {
    score: Number.isFinite(score) ? Math.min(10, score) : null,
    summary: parts[0].match(/SUMMARY:\s*(.+)/i)?.[1]?.trim() ?? '',
    strengths: lines(sec.STRENGTHS),
    improve: lines(sec.IMPROVE),
    questions: lines(sec.QUESTIONS),
    next: lines(sec.NEXT),
  }
}
