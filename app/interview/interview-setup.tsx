"use client";
import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Briefcase, Code } from "lucide-react";
import { createSession } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type Opt = { value: string; label: string; sub?: string };

function Segmented({ name, label, options, value, onChange }: {
  name: string; label: string; options: Opt[]; value: string; onChange: (v: string) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <input type="hidden" name={name} value={value} />
      <div className={cn("grid gap-2", options.length === 4 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3")}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className={cn(
              "rounded-lg border px-3 py-2 text-left transition-colors hover:bg-muted",
              value === o.value && "border-primary bg-primary/5 ring-1 ring-primary",
            )}
          >
            <span className="block text-sm font-medium">{o.label}</span>
            {o.sub && <span className="block text-xs text-muted-foreground">{o.sub}</span>}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="h-11 w-full text-base">
      {pending ? "Preparing your interview…" : "Start interview"}
    </Button>
  );
}

export default function InterviewSetup() {
  const [mode, setMode] = useState<"template" | "custom">("template");
  const [difficulty, setDifficulty] = useState("medium");
  const [type, setType] = useState("mixed");
  const [count, setCount] = useState("5");
  const [desc, setDesc] = useState("");

  const roles = [
    { v: "template" as const, icon: Code, t: "Software Engineer", d: "Ready-made questions for software roles. Start immediately." },
    { v: "custom" as const, icon: Briefcase, t: "Custom role", d: "Paste a job description and get questions tailored to it." },
  ];

  return (
    <form action={createSession} className="space-y-6 rounded-2xl border bg-card p-6 shadow-sm">
      <input type="hidden" name="mode" value={mode} />

      <fieldset>
        <legend className="mb-2 text-sm font-medium">Interview type</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {roles.map(({ v, icon: Icon, t, d }) => (
            <button
              key={v}
              type="button"
              aria-pressed={mode === v}
              onClick={() => setMode(v)}
              className={cn(
                "flex gap-3 rounded-xl border p-4 text-left transition-colors hover:bg-muted",
                mode === v && "border-primary bg-primary/5 ring-1 ring-primary",
              )}
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><Icon className="size-5" /></span>
              <span><span className="block text-sm font-semibold">{t}</span><span className="block text-xs text-muted-foreground">{d}</span></span>
            </button>
          ))}
        </div>
      </fieldset>

      {mode === "custom" && (
        <div className="space-y-4 rounded-xl bg-muted/40 p-4">
          <div>
            <label htmlFor="title" className="mb-1.5 block text-sm font-medium">Job title</label>
            <Input id="title" name="title" required maxLength={100} placeholder="e.g. Junior Backend Developer" className="h-10 bg-background" />
          </div>
          <div>
            <label htmlFor="jobDesc" className="mb-1.5 block text-sm font-medium">Job description</label>
            <Textarea
              id="jobDesc" name="jobDesc" required maxLength={3000} rows={6} value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Paste the responsibilities and requirements here…" className="bg-background"
            />
            <p className="mt-1 flex justify-between text-xs text-muted-foreground">
              <span>Tip: include required skills — the interviewer will build questions around them.</span>
              <span>{desc.length}/3000</span>
            </p>
          </div>
        </div>
      )}

      <Segmented name="difficulty" label="Difficulty" value={difficulty} onChange={setDifficulty} options={[
        { value: "easy", label: "Easy", sub: "Fundamentals" },
        { value: "medium", label: "Medium", sub: "Realistic" },
        { value: "hard", label: "Hard", sub: "Challenging" },
      ]} />
      <Segmented name="type" label="Question style" value={type} onChange={setType} options={[
        { value: "behavioral", label: "Behavioral", sub: "Past experience" },
        { value: "technical", label: "Technical", sub: "Skills & design" },
        { value: "mixed", label: "Mixed", sub: "Both" },
      ]} />
      <Segmented name="count" label="Length" value={count} onChange={setCount} options={[
        { value: "3", label: "3", sub: "Quick" },
        { value: "5", label: "5", sub: "Short" },
        { value: "10", label: "10", sub: "Standard" },
        { value: "15", label: "15", sub: "Full mock" },
      ]} />

      <Submit />
    </form>
  );
}
