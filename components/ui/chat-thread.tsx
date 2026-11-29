"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { closeSession } from "@/app/actions";
import { KICKOFF, textOf } from "@/lib/prompt";
import type { Session } from "@/lib/store";

export function ChatThread({
  session,
  initialMessages,
}: {
  session: Session;
  initialMessages: UIMessage[];
}) {
  const closed = session.status === "closed";

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: { sessionId: session.id },
      }),
    [session.id],
  );

  const { messages, sendMessage, status, error } = useChat({
    id: session.id,
    messages: initialMessages,
    transport,
  });

  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  const busy = status === "submitted" || status === "streaming";

  // Automatically start the interview once.
  useEffect(() => {
    if (!closed && !started.current && messages.length === 0) {
      started.current = true;
      sendMessage({ text: KICKOFF });
    }
  }, [closed, messages.length, sendMessage]);

  // Keep the latest message visible.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const answer = input.trim();

    if (!answer || busy || closed) return;

    sendMessage({ text: answer.slice(0, 2000) });
    setInput("");
  }

  const visibleMessages = messages.filter(
    (message) => textOf(message) !== KICKOFF,
  );

  return (
    <main className="mx-auto flex h-[calc(100vh-2rem)] max-w-4xl flex-col p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div>
          <h1 className="text-xl font-bold">{session.title}</h1>
          <p className="mt-1 text-sm text-gray-500">
            {session.difficulty} · {session.type} · {session.count} questions
          </p>
        </div>

        {closed ? (
          <Link
            href={`/interview/${session.id}/feedback`}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white"
          >
            View feedback
          </Link>
        ) : (
          <form action={closeSession.bind(null, session.id)}>
            <button
              type="submit"
              className="rounded-lg bg-red-600 px-4 py-2 text-sm text-white"
            >
              End interview
            </button>
          </form>
        )}
      </header>

      <section className="flex-1 space-y-4 overflow-y-auto py-6">
        {visibleMessages.map((message) => (
          <div
            key={message.id}
            className={`flex ${
              message.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                message.role === "user"
                  ? "bg-blue-600 text-white"
                  : "border bg-gray-50 text-gray-900"
              }`}
            >
              {textOf(message)}
            </div>
          </div>
        ))}

        {busy && (
          <p className="text-sm text-gray-500">Interviewer is thinking...</p>
        )}

        {error && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error.message}
          </p>
        )}

        <div ref={bottomRef} />
      </section>

      {closed ? (
        <p className="border-t py-4 text-sm text-gray-500">
          This interview has ended. View your feedback above.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="flex gap-2 border-t pt-4">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={2000}
            disabled={busy}
            placeholder="Type your answer..."
            className="min-w-0 flex-1 rounded-lg border px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
          />

          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            Send
          </button>
        </form>
      )}
    </main>
  );
}
