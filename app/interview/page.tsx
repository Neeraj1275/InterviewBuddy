import { Suspense } from "react";
import InterviewSetup from "./interview-setup";
import { fetchInterviewSessions } from "@/app/actions";

function SessionsLoading() {
  return <p className="text-sm text-gray-500">Loading interviews...</p>;
}

export default function InterviewPage() {
  return (
    <main className="mx-auto max-w-4xl space-y-10 px-6 py-10">
      <header>
        <h1 className="text-3xl font-bold">AI Interview Buddy</h1>
        <p className="mt-2 text-gray-500">
          Practice interviews, improve your answers, and build confidence.
        </p>
      </header>

      <InterviewSetup />

      <Suspense fallback={<SessionsLoading />}>
        <InterviewHistory />
      </Suspense>
    </main>
  );
}

async function InterviewHistory() {
  const sessions = await fetchInterviewSessions();

  return (
    <section>
      <h2 className="mb-4 text-xl font-semibold">Your interviews</h2>

      {sessions.length === 0 ? (
        <p className="rounded-xl border p-6 text-sm text-gray-500">
          No interviews yet. Start your first interview above.
        </p>
      ) : (
        <div className="space-y-3">
          {sessions.map((session) => (
            <a
              key={session.id}
              href={
                session.status === "closed"
                  ? `/interview/${session.id}/feedback`
                  : `/interview/${session.id}`
              }
              className="block rounded-xl border p-4 hover:bg-gray-50"
            >
              <h3 className="font-semibold">{session.title}</h3>
              <p className="mt-1 text-sm text-gray-500">
                {session.difficulty} · {session.type} · {session.count}{" "}
                questions
              </p>
              <p className="mt-2 text-xs text-gray-400">
                {new Date(session.createdAt).toLocaleString()}
              </p>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
