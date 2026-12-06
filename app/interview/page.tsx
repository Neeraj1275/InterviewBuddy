import { currentUser } from "@clerk/nextjs/server";
import { getResume } from "@/lib/store";
import InterviewSetup from "./interview-setup";

const STEPS = [
  ["1", "Set up", "Pick a role, difficulty and number of questions."],
  ["2", "Practice", "Answer by typing or speaking. Ask for hints any time."],
  ["3", "Get feedback", "End the session for a scored review with next steps."],
];

export default async function NewInterviewPage() {
  const user = await currentUser();
  const resume = user ? await getResume(user.id) : null;
  return (
    <div className="mx-auto max-w-3xl space-y-8 p-6 sm:p-8">
      <header>
        <p className="text-sm font-medium text-primary">Welcome back{user?.firstName ? `, ${user.firstName}` : ""}</p>
        <h1 className="text-3xl font-bold tracking-tight">Start a mock interview</h1>
        <p className="mt-1 text-muted-foreground">Choose how you want to practice — it takes less than a minute to set up.</p>
      </header>

      <ol className="grid gap-3 sm:grid-cols-3">
        {STEPS.map(([n, t, d]) => (
          <li key={n} className="flex gap-3 rounded-xl border bg-card p-4">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{n}</span>
            <div><p className="text-sm font-medium">{t}</p><p className="text-xs text-muted-foreground">{d}</p></div>
          </li>
        ))}
      </ol>

      <InterviewSetup hasResume={!!resume} />
    </div>
  );
}
