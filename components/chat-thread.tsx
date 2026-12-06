"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import {
  Flag,
  Lightbulb,
  ListChecks,
  Mic,
  RotateCcw,
  SendHorizontal,
  SkipForward,
  Square,
  Volume2,
  VolumeX,
} from "lucide-react";
import { closeSession } from "@/app/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { KICKOFF, textOf } from "@/lib/prompt";
import { cn } from "@/lib/utils";
import type { Session } from "@/lib/store";

const QUICK = [
  {
    icon: RotateCcw,
    label: "Repeat question",
    text: "Could you repeat or rephrase that question?",
  },
  {
    icon: Lightbulb,
    label: "Give me a hint",
    text: "Could you give me a small hint?",
  },
  {
    icon: SkipForward,
    label: "Skip question",
    text: "I'd like to skip this question.",
  },
];
const CANNED = new Set(QUICK.map((q) => q.text));
const STAR = "Situation: \nTask: \nAction: \nResult: ";

const TIPS: Record<string, string[]> = {
  behavioral: [
    "Use STAR: Situation, Task, Action, Result.",
    "Be specific: real numbers and outcomes beat generalities.",
    "Say “I” for your own actions, not only “we”.",
    "Finish with what you learned.",
  ],
  technical: [
    "Restate the problem and clarify constraints first.",
    "Explain your approach before diving into details.",
    "Mention complexity and trade-offs.",
    "Walk through an example or an edge case.",
  ],
  mixed: [
    "Behavioral: structure answers with STAR.",
    "Technical: clarify, outline your approach, then detail it.",
    "Quantify impact wherever you can.",
    "It's fine to take a moment to think before answering.",
  ],
};

// Free browser text-to-speech (no API key, no billing)
function speak(t: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t);
  u.lang = "en-US";
  speechSynthesis.speak(u);
}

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
  const { messages, sendMessage, regenerate, status, error } = useChat({
    id: session.id,
    messages: initialMessages,
    transport,
  });

  const [input, setInput] = useState("");
  const [voice, setVoice] = useState(false);
  const [listening, setListening] = useState(false);
  const [notice, setNotice] = useState("");
  const started = useRef(false);
  const prev = useRef(status);
  const bottom = useRef<HTMLDivElement>(null);
  const rec = useRef<any>(null);
  const busy = status === "submitted" || status === "streaming";

  const visible = messages.filter(
    (m) =>
      textOf(m) !== KICKOFF && !(m.role === "assistant" && !textOf(m).trim()),
  );
  const answered = visible.filter(
    (m) => m.role === "user" && !CANNED.has(textOf(m)),
  ).length;
  const pct = Math.min(answered / session.count, 1);
  const allDone = answered >= session.count;
  const words = input.trim() ? input.trim().split(/\s+/).length : 0;
  const tips = TIPS[session.type] ?? TIPS.mixed;

  useEffect(() => {
    if (!closed && !started.current && messages.length === 0) {
      started.current = true;
      sendMessage({ text: KICKOFF });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, status]);

  useEffect(() => {
    if (prev.current === "streaming" && status === "ready" && voice) {
      const last = messages.at(-1);
      if (last?.role === "assistant") speak(textOf(last));
    }
    prev.current = status;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  useEffect(
    () => () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window)
        speechSynthesis.cancel();
      rec.current?.stop();
    },
    [],
  );

  function send(text: string) {
    const t = text.trim();
    if (!t || busy) return;
    rec.current?.stop();
    sendMessage({ text: t.slice(0, 2000) });
    setInput("");
  }

  function toggleVoice() {
    if (voice && typeof window !== "undefined" && "speechSynthesis" in window)
      speechSynthesis.cancel();
    setVoice((v) => !v);
  }

  function toggleMic() {
    if (listening) return rec.current?.stop();
    const SR =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!SR) {
      setNotice(
        "Speaking your answer works in Chrome, Edge and Safari. You can still type.",
      );
      return;
    }
    setNotice("");
    const r = new SR();
    r.lang = "en-US";
    r.interimResults = true;
    r.continuous = true;
    const base = input.trim() ? input.trim() + " " : "";
    r.onresult = (e: any) => {
      let t = "";
      for (let i = 0; i < e.results.length; i++)
        t += e.results[i][0].transcript;
      setInput(base + t);
    };
    r.onend = () => setListening(false);
    r.onerror = () => {
      setListening(false);
      setNotice("Microphone unavailable. Check your browser's mic permission.");
    };
    rec.current = r;
    setListening(true);
    r.start();
  }

  const label = closed
    ? "Interview completed"
    : allDone
      ? "All questions answered — end the interview to get feedback"
      : `Question ${Math.max(1, answered + 1)} of ${session.count}`;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold">
            {session.title} interview
          </h1>
          <div className="mt-1 flex flex-wrap gap-1.5 text-xs">
            {[
              session.difficulty,
              session.type,
              `${session.count} questions`,
            ].map((t) => (
              <span
                key={t}
                className="rounded-full bg-muted px-2 py-0.5 capitalize text-muted-foreground"
              >
                {t}
              </span>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="lg"
            onClick={toggleVoice}
            aria-pressed={voice}
            title="Read the interviewer's questions aloud"
          >
            {voice ? <Volume2 /> : <VolumeX />} Voice {voice ? "on" : "off"}
          </Button>
          {closed ? (
            <Link
              href={`/interview/${session.id}/feedback`}
              className={cn(buttonVariants({ size: "lg" }))}
            >
              <Flag /> View feedback
            </Link>
          ) : (
            <form
              action={closeSession.bind(null, session.id)}
              onSubmit={(e) => {
                if (
                  !window.confirm(
                    "End this interview and get your feedback? You won't be able to send more answers.",
                  )
                )
                  e.preventDefault();
              }}
            >
              <Button
                type="submit"
                size="lg"
                variant={allDone ? "default" : "outline"}
              >
                <Flag /> End interview
              </Button>
            </form>
          )}
        </div>
      </header>

      <div className="border-b px-4 py-2 sm:px-6">
        <div className="flex justify-between text-xs text-muted-foreground">
          <span
            className={cn(allDone && !closed && "font-medium text-primary")}
          >
            {label}
          </span>
          <span>{Math.round((closed ? Math.max(pct, 1) : pct) * 100)}%</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${(closed ? 1 : pct) * 100}%` }}
          />
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
            <div className="mx-auto max-w-2xl space-y-5">
              {visible.map((m, i) => {
                const t = textOf(m);
                return m.role === "user" ? (
                  <div key={`${i}-${m.id}`} className="flex justify-end">
                    <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-tr-sm bg-primary px-4 py-2.5 text-sm leading-relaxed text-primary-foreground">
                      {t}
                    </p>
                  </div>
                ) : (
                  <div key={`${i}-${m.id}`} className="flex gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                      AI
                    </span>
                    <div className="max-w-[85%]">
                      <p className="whitespace-pre-wrap rounded-2xl rounded-tl-sm bg-muted px-4 py-2.5 text-sm leading-relaxed">
                        {t}
                      </p>
                      <button
                        type="button"
                        onClick={() => speak(t)}
                        className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                      >
                        <Volume2 className="size-3.5" /> Listen
                      </button>
                    </div>
                  </div>
                );
              })}
              {status === "submitted" && (
                <div className="flex items-center gap-3 text-sm text-muted-foreground">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    AI
                  </span>
                  <span className="animate-pulse">
                    Interviewer is thinking…
                  </span>
                </div>
              )}
              {error && (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                  <span>{error.message || "Something went wrong."}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => regenerate()}
                  >
                    Retry
                  </Button>
                </div>
              )}
              <div ref={bottom} />
            </div>
          </div>

          <div className="border-t bg-background px-4 py-3 sm:px-6">
            {closed ? (
              <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/40 p-4">
                <p className="text-sm">
                  This interview has ended and your answers are locked.
                </p>
                <div className="flex gap-2">
                  <Link
                    href={`/interview/${session.id}/feedback`}
                    className={buttonVariants()}
                  >
                    View feedback
                  </Link>
                  <Link
                    href="/interview"
                    className={buttonVariants({ variant: "outline" })}
                  >
                    Practice again
                  </Link>
                </div>
              </div>
            ) : (
              <div className="mx-auto max-w-2xl space-y-2">
                <div className="flex flex-wrap gap-2">
                  {QUICK.map(({ icon: Icon, label, text }) => (
                    <Button
                      key={label}
                      size="sm"
                      variant="outline"
                      disabled={busy || visible.length === 0}
                      onClick={() => send(text)}
                    >
                      <Icon /> {label}
                    </Button>
                  ))}
                  {session.type !== "technical" && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => setInput(STAR)}
                    >
                      <ListChecks /> STAR outline
                    </Button>
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    send(input);
                  }}
                  className="flex items-end gap-2"
                >
                  <Textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        send(input);
                      }
                    }}
                    rows={2}
                    maxLength={2000}
                    disabled={busy}
                    placeholder={
                      listening
                        ? "Listening… speak your answer"
                        : "Type your answer. Enter to send, Shift+Enter for a new line."
                    }
                    className="max-h-40 min-h-[3.25rem] resize-none"
                  />
                  <Button
                    type="button"
                    size="icon-lg"
                    variant={listening ? "destructive" : "outline"}
                    onClick={toggleMic}
                    disabled={busy}
                    aria-label={
                      listening ? "Stop recording" : "Answer with your voice"
                    }
                    title={
                      listening ? "Stop recording" : "Answer with your voice"
                    }
                  >
                    {listening ? <Square /> : <Mic />}
                  </Button>
                  <Button
                    type="submit"
                    size="icon-lg"
                    disabled={busy || !input.trim()}
                    aria-label="Send answer"
                    title="Send answer"
                  >
                    <SendHorizontal />
                  </Button>
                </form>

                <p className="flex justify-between text-xs text-muted-foreground">
                  <span>
                    {notice ||
                      (words === 0
                        ? "Aim for roughly 120–250 words (1–2 minutes spoken)."
                        : words < 40
                          ? "Add a concrete example to strengthen your answer."
                          : words > 250
                            ? "Consider tightening this — interviewers value concise answers."
                            : "Good length.")}
                  </span>
                  <span>{words} words</span>
                </p>
              </div>
            )}
          </div>
        </div>

        <aside className="hidden w-72 shrink-0 overflow-y-auto border-l bg-muted/30 p-5 lg:block">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Lightbulb className="size-4 text-amber-500" /> Answer tips
          </h2>
          <ul className="mt-3 space-y-2.5 text-sm text-muted-foreground">
            {tips.map((t) => (
              <li key={t} className="flex gap-2">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary/60" />
                {t}
              </li>
            ))}
          </ul>
          <div className="mt-6 rounded-lg border bg-background p-3 text-xs text-muted-foreground">
            <p className="mb-1 font-medium text-foreground">Practice mode</p>
            Ask for a hint or a repeat any time. Turn Voice on to hear
            questions, and use the mic to answer out loud.
          </div>
        </aside>
      </div>
    </div>
  );
}
