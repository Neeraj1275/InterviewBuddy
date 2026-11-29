# InterviewBuddy

AI mock-interview app: tailored or template interviews, streaming AI interviewer with follow-ups,
practice hints, voice input/output, and a scored feedback report. Past sessions are listed in the sidebar.

**Stack:** Next.js (App Router) · Vercel AI SDK + Gemini · Clerk (Google/email) · Upstash Redis · Tailwind + shadcn/ui

## Highlights
- Custom interview (title + job description) or Software Engineer template; difficulty, length, behavioral/technical/mixed
- Streaming chat that remembers earlier answers; hint / repeat / skip actions and STAR outline
- Voice: browser speech-to-text and text-to-speech (free, no billing)
- Closing a session locks it; LLM feedback is generated once and cached in Redis
- `proxy.ts`: Clerk route protection, CORS origin check, per-user rate limiting; daily per-user cap controls API spend

## Run locally
```bash
npm install
cp .env.example .env.local   # fill in Clerk, Gemini and Upstash keys
npm run dev
```
