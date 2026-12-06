import Link from "next/link";
import { CheckCircle2, Target, TrendingUp, Trophy } from "lucide-react";
import { fetchInterviewSessions } from "@/app/actions";
import { redis, type Session } from "@/lib/store";
import { parseFeedback, type ParsedFeedback } from "@/lib/feedback";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Row = { s: Session; score: number | null; fb: ParsedFeedback | null };

const fmt = (t: number) => new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);

function groupBy(rows: Row[], key: "type" | "difficulty") {
  const m = new Map<string, number[]>();
  rows.forEach(({ s, score }) => {
    if (score !== null) m.set(s[key], [...(m.get(s[key]) ?? []), score]);
  });
  return [...m].map(([label, v]) => ({ label, avg: avg(v), n: v.length })).sort((a, b) => b.avg - a.avg);
}

function Stat({ icon: Icon, label, value, sub }: { icon: typeof Trophy; label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border bg-card p-5">
      <span className="mb-3 grid size-9 place-items-center rounded-lg bg-primary/10 text-primary"><Icon className="size-5" /></span>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-sm text-muted-foreground">{label}</p>
      {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

function Breakdown({ title, groups }: { title: string; groups: { label: string; avg: number; n: number }[] }) {
  return (
    <section className="rounded-2xl border bg-card p-5">
      <h2 className="mb-4 text-sm font-semibold">{title}</h2>
      {groups.length === 0 ? (
        <p className="text-sm text-muted-foreground">No scored interviews yet.</p>
      ) : (
        <ul className="space-y-3">
          {groups.map((g) => (
            <li key={g.label}>
              <div className="mb-1 flex justify-between text-sm">
                <span className="capitalize">{g.label}</span>
                <span className="text-muted-foreground">{g.avg.toFixed(1)}/10 · {g.n}</span>
              </div>
              <div className="h-2 rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${g.avg * 10}%` }} /></div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default async function Dashboard() {
  const sessions = await fetchInterviewSessions(); // newest first
  const closed = sessions.filter((s) => s.status === "closed").slice(0, 50);
  const texts = closed.length ? await redis.mget<(string | null)[]>(...closed.map((s) => `feedback:${s.id}`)) : [];
  const rows: Row[] = closed.map((s, i) => {
    const fb = texts[i] ? parseFeedback(texts[i] as string) : null;
    return { s, score: fb?.score ?? null, fb };
  });
  const scored = rows.filter((r) => r.score !== null) as (Row & { score: number })[];
  const scores = scored.map((r) => r.score);
  const delta = scored.length >= 2 ? scored[0].score - avg(scores.slice(1)) : null;
  const trend = scored.slice(0, 10).reverse();
  const byType = groupBy(rows, "type");
  const weakest = byType.length > 1 ? byType[byType.length - 1] : null;
  const latest = scored[0]?.fb;

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6 sm:p-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Your progress</h1>
          <p className="mt-1 text-muted-foreground">Track how your interview performance changes over time.</p>
        </div>
        <Link href="/interview" className={buttonVariants({ size: "lg" })}>New interview</Link>
      </header>

      {sessions.length === 0 ? (
        <div className="rounded-2xl border bg-card p-10 text-center">
          <p className="font-medium">No interviews yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Complete your first interview and your progress will appear here.</p>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat icon={CheckCircle2} label="Interviews completed" value={`${closed.length}`} sub={`${sessions.length} started`} />
            <Stat icon={Target} label="Average score" value={scored.length ? `${avg(scores).toFixed(1)}/10` : "–"} />
            <Stat icon={Trophy} label="Best score" value={scored.length ? `${Math.max(...scores)}/10` : "–"} />
            <Stat
              icon={TrendingUp}
              label="Latest vs earlier"
              value={delta === null ? "–" : `${delta >= 0 ? "+" : ""}${delta.toFixed(1)}`}
              sub={delta === null ? "Needs 2 scored interviews" : delta >= 0 ? "You're improving" : "Keep practicing"}
            />
          </div>

          <section className="rounded-2xl border bg-card p-5">
            <h2 className="mb-4 text-sm font-semibold">Score trend (last {trend.length || 10} interviews)</h2>
            {trend.length === 0 ? (
              <p className="text-sm text-muted-foreground">Open the feedback page of a completed interview to record its score.</p>
            ) : (
              <div className="flex h-44 items-stretch gap-2">
                {trend.map(({ s, score }) => (
                  <div key={s.id} className="flex flex-1 flex-col items-center justify-end gap-1">
                    <span className="text-xs font-medium">{score}</span>
                    <div className="w-full max-w-12 rounded-t-md bg-primary/80" style={{ height: `${score * 7}%` }} />
                    <span className="text-[10px] text-muted-foreground">{fmt(s.createdAt)}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="grid gap-4 md:grid-cols-2">
            <Breakdown title="Average score by question style" groups={byType} />
            <Breakdown title="Average score by difficulty" groups={groupBy(rows, "difficulty")} />
          </div>

          {(weakest || latest?.next.length) && (
            <section className="rounded-2xl border border-primary/30 bg-primary/5 p-5">
              <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-primary"><Target className="size-4" /> Focus next</h2>
              {weakest && (
                <p className="text-sm">Your lowest average is in <span className="font-medium capitalize">{weakest.label}</span> questions ({weakest.avg.toFixed(1)}/10). Practice that style next.</p>
              )}
              {latest && latest.next.length > 0 && (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                  {latest.next.slice(0, 3).map((t, i) => <li key={i}>{t}</li>)}
                </ul>
              )}
            </section>
          )}

          <section className="rounded-2xl border bg-card">
            <h2 className="border-b p-5 text-sm font-semibold">Recent interviews</h2>
            <ul className="divide-y">
              {sessions.slice(0, 8).map((s) => {
                const r = rows.find((x) => x.s.id === s.id);
                const done = s.status === "closed";
                return (
                  <li key={s.id}>
                    <Link href={done ? `/interview/${s.id}/feedback` : `/interview/${s.id}`} className="flex items-center justify-between gap-3 px-5 py-3 text-sm hover:bg-muted/50">
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{s.title}</span>
                        <span className="text-xs capitalize text-muted-foreground">{s.difficulty} · {s.type} · {fmt(s.createdAt)}</span>
                      </span>
                      <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-medium", r?.score != null ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground")}>
                        {r?.score != null ? `${r.score}/10` : done ? "Feedback pending" : "In progress"}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
