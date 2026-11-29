import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { generateText } from "ai";
import { google } from "@ai-sdk/google";
import { CheckCircle2, TrendingUp, ListChecks, Target } from "lucide-react";
import { redis, getSession, getMessages } from "@/lib/store";
import { perDay } from "@/lib/ratelimit";
import { MODEL, KICKOFF, NO_THINKING, FEEDBACK_SYSTEM, textOf } from "@/lib/prompt";
import { parseFeedback } from "@/lib/feedback";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const maxDuration = 60;

function ScoreRing({ score }: { score: number }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative size-28 shrink-0">
      <svg viewBox="0 0 100 100" className="size-full -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="8" className="stroke-muted" />
        <circle
          cx="50" cy="50" r={r} fill="none" strokeWidth="8" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - score / 10)} className="stroke-primary"
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <p className="text-3xl font-bold leading-none">{score}<span className="text-sm font-medium text-muted-foreground">/10</span></p>
      </div>
    </div>
  );
}

function Card({ title, icon: Icon, items, tone }: { title: string; icon: typeof Target; items: string[]; tone: string }) {
  if (!items.length) return null;
  return (
    <section className="rounded-2xl border bg-card p-5">
      <h2 className={cn("mb-3 flex items-center gap-2 text-sm font-semibold", tone)}>
        <Icon className="size-4" /> {title}
      </h2>
      <ul className="space-y-2 text-sm leading-relaxed">
        {items.map((t, i) => (
          <li key={i} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-border" />{t}</li>
        ))}
      </ul>
    </section>
  );
}

export default async function Feedback({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { userId } = await auth();
  const s = await getSession(id);
  if (!userId || !s || s.userId !== userId) notFound();

  let body = "";
  let notice = "";
  if (s.status !== "closed") {
    notice = "End the interview first to receive your feedback.";
  } else {
    const key = `feedback:${id}`;
    body = (await redis.get<string>(key)) ?? ""; // cached
    if (!body) {
      const msgs = (await getMessages(id)).filter((m) => textOf(m) !== KICKOFF);
      if (msgs.length < 2) {
        notice = "There weren't enough answers to analyse. Try a longer interview.";
      } else if (!(await perDay.limit(userId)).success) {
        notice = "Daily usage limit reached. Please try again tomorrow.";
      } else {
        const transcript = msgs
          .map((m) => `${m.role === "user" ? "Candidate" : "Interviewer"}: ${textOf(m)}`)
          .join("\n");
        const r = await generateText({
          model: google(MODEL),
          system: FEEDBACK_SYSTEM,
          prompt: `Role: ${s.title}\n\n${transcript}`,
          maxOutputTokens: 1200,
          providerOptions: NO_THINKING,
        });
        body = r.text;
        if (body) await redis.set(key, body);
        else notice = "Couldn't generate feedback right now. Refresh to try again.";
      }
    }
  }

  const fb = body ? parseFeedback(body) : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6 sm:p-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-primary">Interview feedback</p>
          <h1 className="text-2xl font-bold">{s.title}</h1>
          <p className="text-sm capitalize text-muted-foreground">{s.difficulty} · {s.type} · {s.count} questions</p>
        </div>
        <div className="flex gap-2">
          <Link href={`/interview/${id}`} className={buttonVariants({ variant: "outline" })}>Review transcript</Link>
          <Link href="/interview" className={buttonVariants()}>Practice again</Link>
        </div>
      </header>

      {notice && <p className="rounded-xl border bg-muted/40 p-4 text-sm">{notice}</p>}

      {fb && (
        <>
          <section className="flex items-center gap-6 rounded-2xl border bg-card p-6">
            {fb.score !== null && <ScoreRing score={fb.score} />}
            <div>
              <h2 className="text-sm font-semibold text-muted-foreground">Overall assessment</h2>
              <p className="mt-1 text-lg font-medium leading-snug">{fb.summary || "Here is how your interview went."}</p>
            </div>
          </section>
          <div className="grid gap-4 sm:grid-cols-2">
            <Card title="Strengths" icon={CheckCircle2} items={fb.strengths} tone="text-emerald-700" />
            <Card title="Areas to improve" icon={TrendingUp} items={fb.improve} tone="text-amber-700" />
          </div>
          <Card title="Question by question" icon={ListChecks} items={fb.questions} tone="text-foreground" />
          <Card title="Next steps" icon={Target} items={fb.next} tone="text-primary" />
        </>
      )}

      {body && !fb && (
        <div className="whitespace-pre-wrap rounded-2xl border bg-card p-6 text-sm leading-relaxed">{body}</div>
      )}
    </div>
  );
}
