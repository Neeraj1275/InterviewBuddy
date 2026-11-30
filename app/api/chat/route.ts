import { streamText, convertToModelMessages, createIdGenerator, type UIMessage } from "ai";
import { google } from "@ai-sdk/google";
import { auth } from "@clerk/nextjs/server";
import { getSession, saveMessages, getResume } from "@/lib/store";
import { perDay } from "@/lib/ratelimit";
import { MODEL, NO_THINKING, interviewerPrompt, textOf } from "@/lib/prompt";

export const maxDuration = 30;

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return new Response("Unauthorized", { status: 401 });

  const { sessionId, messages }: { sessionId: string; messages: UIMessage[] } = await req.json();
  const s = await getSession(sessionId);
  if (!s || s.userId !== userId) return new Response("Not found", { status: 404 });
  if (s.status === "closed") return new Response("Interview is closed", { status: 403 });

  const last = messages.at(-1);
  if (!last || textOf(last).length > 2000) return new Response("Message too long", { status: 413 });
  if (!(await perDay.limit(userId)).success) {
    return new Response("Daily usage limit reached. Please come back tomorrow.", { status: 429 });
  }

  const resume = s.useResume ? await getResume(userId) : null;

  const result = streamText({
    model: google(MODEL),
    system: interviewerPrompt(s, resume?.text),
    messages: await convertToModelMessages(messages.slice(-40)),
    maxOutputTokens: 600,
    providerOptions: NO_THINKING,
    onError: ({ error }) => console.error("[chat] model error:", error), // full detail in your terminal
  });

  return result.toUIMessageStreamResponse({
    originalMessages: messages,
    generateMessageId: createIdGenerator({ prefix: "msg", size: 16 }),
    onError: (e) =>
      String(e).includes("API key")
        ? "The Gemini API key is missing. Add GOOGLE_GENERATIVE_AI_API_KEY to .env.local and restart the server."
        : `The AI interviewer is unavailable right now (model: ${MODEL}). Check the terminal for details, then press Retry.`,
    onFinish: async ({ messages: all }) => {
      await saveMessages(sessionId, all.filter((m) => m.role !== "assistant" || textOf(m).trim()));
    },
  });
}
