import { generateText } from "ai";
import { google } from "@ai-sdk/google";
import { auth } from "@clerk/nextjs/server";
import { redis } from "@/lib/store";
import { perDay } from "@/lib/ratelimit";
import { MODEL, NO_THINKING } from "@/lib/prompt";

export const maxDuration = 60;

const EXTRACT = `Summarise this resume as a plain-text candidate profile for an interviewer (max 350 words, no markdown).
Include: target role/headline, key skills, work experience (company, role, technologies, achievements), projects (name, stack, what it does), education.
Do NOT include name, phone, email, address or links.`;

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return new Response("Unauthorized", { status: 401 });
  if (!(await perDay.limit(userId)).success) {
    return new Response("Daily usage limit reached. Try again tomorrow.", { status: 429 });
  }

  let source: { type: "text"; text: string } | { type: "file"; data: Uint8Array; mediaType: string };
  let fileName = "Pasted text";

  if ((req.headers.get("content-type") ?? "").includes("application/json")) {
    const { text } = await req.json();
    const t = String(text ?? "").trim().slice(0, 8000);
    if (t.length < 100) return new Response("Please paste more of your resume (at least a few lines).", { status: 400 });
    source = { type: "text", text: t };
  } else {
    const file = (await req.formData()).get("file");
    if (!(file instanceof File) || file.type !== "application/pdf") {
      return new Response("Please upload a PDF file.", { status: 400 });
    }
    if (file.size > 4 * 1024 * 1024) return new Response("PDF must be under 4 MB.", { status: 413 });
    fileName = file.name.slice(0, 100);
    source = { type: "file", data: new Uint8Array(await file.arrayBuffer()), mediaType: "application/pdf" };
  }

  let text = "";
  try {
    const r = await generateText({
      model: google(MODEL),
      system: EXTRACT,
      messages: [{ role: "user", content: [{ type: "text", text: "Here is the resume." }, source] }],
      maxOutputTokens: 900,
      providerOptions: NO_THINKING,
    });
    text = r.text.trim();
  } catch (e) {
    console.error("[resume] model error:", e);
    return new Response("The AI service couldn't read your resume right now. Try again.", { status: 502 });
  }
  if (text.length < 50) return new Response("Couldn't read this resume. Try pasting the text instead.", { status: 422 });

  await redis.set(`resume:${userId}`, { text, fileName, updatedAt: Date.now() });
  return Response.json({ ok: true });
}
