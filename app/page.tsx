import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Briefcase, FileText, MessageCircle, Target } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const cta = (v: "default" | "outline") => cn(buttonVariants({ variant: v, size: "lg" }), "h-11 px-6 text-base");

const FEATURES = [
  { icon: FileText, title: "Tailored to the role", text: "Paste a job description and get questions built around its responsibilities and requirements." },
  { icon: MessageCircle, title: "Realistic follow-ups", text: "The interviewer remembers your earlier answers and probes the way a real hiring manager would." },
  { icon: Target, title: "Instant, actionable feedback", text: "A scored review with strengths, gaps and next steps the moment you finish." },
];

export default async function Home() {
  const { userId } = await auth();
  if (userId) redirect("/interview");
  return (
    <div className="min-h-screen bg-gradient-to-b from-primary/5 via-background to-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <span className="flex items-center gap-2 font-semibold">
          <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground"><Briefcase className="size-4" /></span>
          InterviewBuddy
        </span>
        <Link href="/sign-in" className={buttonVariants({ variant: "ghost" })}>Sign in</Link>
      </header>

      <main className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-20 pt-10 lg:grid-cols-2">
        <section>
          <p className="mb-3 inline-block rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">AI mock interviews</p>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Walk into your next interview prepared.</h1>
          <p className="mt-4 max-w-lg text-lg text-muted-foreground">
            Practice with an AI interviewer tailored to the job you want, answer by typing or speaking, and review every session.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/sign-up" className={cta("default")}>Start practicing</Link>
            <Link href="/sign-in" className={cta("outline")}>Sign in</Link>
          </div>
        </section>

        <section aria-label="Example interview" className="rounded-2xl border bg-card p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between border-b pb-3 text-sm">
            <span className="font-medium">Backend Engineer interview</span>
            <span className="text-xs text-muted-foreground">Question 2 of 5</span>
          </div>
          <div className="space-y-3 text-sm">
            <div className="flex gap-2"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">AI</span><p className="rounded-2xl rounded-tl-sm bg-muted px-3 py-2">Tell me about a time you debugged a production incident under pressure.</p></div>
            <div className="flex justify-end"><p className="max-w-[80%] rounded-2xl rounded-tr-sm bg-primary px-3 py-2 text-primary-foreground">Our API latency spiked after a release. I traced it to an unindexed query and shipped a fix within an hour…</p></div>
            <div className="flex gap-2"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">AI</span><p className="rounded-2xl rounded-tl-sm bg-muted px-3 py-2">Good. How did you confirm the fix and prevent it happening again?</p></div>
          </div>
        </section>
      </main>

      <section className="mx-auto grid max-w-6xl gap-4 px-6 pb-24 sm:grid-cols-3">
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <div key={title} className="rounded-2xl border bg-card p-5">
            <span className="mb-3 grid size-9 place-items-center rounded-lg bg-primary/10 text-primary"><Icon className="size-5" /></span>
            <h3 className="font-semibold">{title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
