"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CheckCircle2, CircleDot, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { deleteSession, deleteAllSessions } from "@/app/actions";
import type { Session } from "@/lib/store";

// UTC so server and browser render the same text (avoids hydration mismatch)
const fmt = (t: number) =>
  new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export function SidebarNav({ sessions }: { sessions: Session[] }) {
  const path = usePathname();
  if (!sessions.length) {
    return (
      <p className="px-3 py-8 text-center text-sm text-muted-foreground">
        No interviews yet.
        <br />
        Start your first one to see it here.
      </p>
    );
  }
  return (
    <div>
      <nav className="space-y-1">
        {sessions.map((s) => {
          const closed = s.status === "closed";
          const active = path.startsWith(`/interview/${s.id}`);
          return (
            <div key={s.id} className="relative">
              <Link
                href={closed ? `/interview/${s.id}/feedback` : `/interview/${s.id}`}
                className={cn(
                  "block rounded-lg border border-transparent px-3 py-2.5 pr-10 text-sm transition-colors hover:bg-muted",
                  active && "border-border bg-background shadow-sm",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium">{s.title}</span>
                  {closed ? (
                    <CheckCircle2 className="size-4 shrink-0 text-emerald-600" aria-label="Completed" />
                  ) : (
                    <CircleDot className="size-4 shrink-0 text-amber-500" aria-label="In progress" />
                  )}
                </div>
                <p className="mt-0.5 text-xs capitalize text-muted-foreground">
                  {s.difficulty} · {s.type} · {fmt(s.createdAt)}
                </p>
              </Link>
              <form
                action={deleteSession.bind(null, s.id)}
                onSubmit={(e) => {
                  if (!window.confirm("Delete this interview and its feedback? This can't be undone.")) e.preventDefault();
                }}
                className="absolute bottom-2 right-2"
              >
                <button
                  type="submit"
                  aria-label="Delete interview"
                  title="Delete interview"
                  className="rounded p-1 text-muted-foreground/70 hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                </button>
              </form>
            </div>
          );
        })}
      </nav>
      <form
        action={deleteAllSessions}
        onSubmit={(e) => {
          if (!window.confirm("Delete ALL your interviews and feedback? This can't be undone.")) e.preventDefault();
        }}
        className="mt-3 px-1"
      >
        <button type="submit" className="text-xs text-muted-foreground hover:text-destructive">
          Delete all interviews
        </button>
      </form>
    </div>
  );
}
