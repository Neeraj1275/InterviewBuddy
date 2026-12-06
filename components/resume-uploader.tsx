"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { FileUp, Trash2 } from "lucide-react";
import { deleteResume } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { Resume } from "@/lib/store";

export function ResumeUploader({ resume }: { resume: Resume | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [paste, setPaste] = useState("");

  async function send(body: BodyInit, headers?: HeadersInit) {
    setBusy(true);
    setErr("");
    try {
      const r = await fetch("/api/resume", { method: "POST", body, headers });
      if (!r.ok) throw new Error((await r.text()) || "Upload failed");
      setPaste("");
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {resume && (
        <section className="rounded-2xl border bg-card p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold">{resume.fileName}</p>
              <p className="text-xs text-muted-foreground">
                Saved {new Date(resume.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}
              </p>
            </div>
            <form action={deleteResume} onSubmit={() => router.refresh()}>
              <Button type="submit" variant="outline" size="sm"><Trash2 /> Delete</Button>
            </form>
          </div>
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer font-medium text-primary">What the interviewer sees</summary>
            <p className="mt-2 whitespace-pre-wrap rounded-lg bg-muted/50 p-3 text-xs leading-relaxed text-muted-foreground">{resume.text}</p>
          </details>
        </section>
      )}

      <section className="rounded-2xl border bg-card p-5">
        <h2 className="mb-1 text-sm font-semibold">{resume ? "Replace your resume" : "Upload your resume"}</h2>
        <p className="mb-4 text-xs text-muted-foreground">PDF, up to 4 MB.</p>
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed p-8 text-center hover:bg-muted/50">
          <FileUp className="size-6 text-primary" />
          <span className="text-sm font-medium">{busy ? "Reading your resume…" : "Click to choose a PDF"}</span>
          <input
            type="file"
            accept="application/pdf"
            className="sr-only"
            disabled={busy}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              if (f.size > 4 * 1024 * 1024) return setErr("PDF must be under 4 MB.");
              const fd = new FormData();
              fd.append("file", f);
              send(fd);
            }}
          />
        </label>

        <p className="my-4 text-center text-xs text-muted-foreground">or paste the text</p>
        <Textarea value={paste} onChange={(e) => setPaste(e.target.value)} rows={5} maxLength={8000} placeholder="Paste your resume text here…" disabled={busy} />
        <Button className="mt-3" disabled={busy || paste.trim().length < 100} onClick={() => send(JSON.stringify({ text: paste }), { "Content-Type": "application/json" })}>
          Save pasted resume
        </Button>
        {err && <p className="mt-3 text-sm text-destructive">{err}</p>}
      </section>

      <p className="text-xs text-muted-foreground">
        We keep a short AI-written summary (without contact details), not your PDF. It is used only to personalise your interviews. Delete it any time.
      </p>
    </div>
  );
}
