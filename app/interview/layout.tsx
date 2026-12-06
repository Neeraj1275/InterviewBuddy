import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { Briefcase, FileText, LayoutDashboard, Plus } from "lucide-react";
import { fetchInterviewSessions } from "@/app/actions";
import { SidebarNav } from "@/components/sidebar-nav";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function Brand() {
  return (
    <Link href="/interview" className="flex items-center gap-2 font-semibold">
      <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
        <Briefcase className="size-4" />
      </span>
      InterviewBuddy
    </Link>
  );
}

export default async function InterviewLayout({ children }: { children: React.ReactNode }) {
  const sessions = await fetchInterviewSessions();
  const newBtn = cn(buttonVariants(), "h-9 w-full gap-1.5");
  return (
    <div className="flex h-dvh flex-col md:flex-row">
      {/* desktop sidebar */}
      <aside className="hidden w-72 shrink-0 flex-col gap-4 border-r bg-muted/30 p-4 md:flex">
        <Brand />
        <Link href="/interview" className={newBtn}><Plus className="size-4" /> New interview</Link>
        <div className="space-y-1">
          <Link href="/interview/dashboard" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-muted"><LayoutDashboard className="size-4" /> Dashboard</Link>
          <Link href="/interview/resume" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-muted"><FileText className="size-4" /> My resume</Link>
        </div>
        <p className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Your interviews</p>
        <div className="-mx-1 flex-1 overflow-y-auto px-1"><SidebarNav sessions={sessions} /></div>
        <div className="border-t pt-3"><UserButton showName /></div>
      </aside>

      {/* mobile header */}
      <header className="border-b md:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <Brand />
          <div className="flex items-center gap-3">
            <Link href="/interview" className={cn(buttonVariants({ size: "sm" }), "gap-1")}><Plus className="size-3.5" /> New</Link>
            <UserButton />
          </div>
        </div>
        <nav className="flex gap-5 border-t px-4 py-2 text-sm font-medium">
          <Link href="/interview/dashboard">Dashboard</Link>
          <Link href="/interview/resume">My resume</Link>
        </nav>
        <details className="border-t px-4 py-2 text-sm">
          <summary className="cursor-pointer font-medium">Your interviews ({sessions.length})</summary>
          <div className="max-h-64 overflow-y-auto py-2"><SidebarNav sessions={sessions} /></div>
        </details>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
