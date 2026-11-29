"use client";

import { useState } from "react";
import { createSession } from "@/app/actions";

export default function InterviewSetup() {
  const [mode, setMode] = useState<"template" | "custom">("template");

  return (
    <form action={createSession} className="space-y-6 rounded-xl border p-6">
      <div>
        <h2 className="text-xl font-semibold">Configure your interview</h2>
        <p className="mt-1 text-sm text-gray-500">
          Choose a template or tailor the interview to a job.
        </p>
      </div>

      <input type="hidden" name="mode" value={mode} />

      <div>
        <label className="mb-2 block text-sm font-medium">Interview type</label>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setMode("template")}
            className={`rounded-lg border px-4 py-2 text-sm ${
              mode === "template"
                ? "border-blue-600 bg-blue-50 text-blue-700"
                : ""
            }`}
          >
            Software Engineer
          </button>

          <button
            type="button"
            onClick={() => setMode("custom")}
            className={`rounded-lg border px-4 py-2 text-sm ${
              mode === "custom"
                ? "border-blue-600 bg-blue-50 text-blue-700"
                : ""
            }`}
          >
            Custom interview
          </button>
        </div>
      </div>

      {mode === "custom" && (
        <div className="space-y-4">
          <div>
            <label htmlFor="title" className="mb-2 block text-sm font-medium">
              Job title
            </label>
            <input
              id="title"
              name="title"
              required
              maxLength={100}
              placeholder="e.g. Junior Backend Developer"
              className="w-full rounded-lg border px-3 py-2"
            />
          </div>

          <div>
            <label htmlFor="jobDesc" className="mb-2 block text-sm font-medium">
              Job description
            </label>
            <textarea
              id="jobDesc"
              name="jobDesc"
              required
              maxLength={3000}
              rows={5}
              placeholder="Paste the job description here..."
              className="w-full rounded-lg border px-3 py-2"
            />
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="difficulty"
            className="mb-2 block text-sm font-medium"
          >
            Difficulty
          </label>
          <select
            id="difficulty"
            name="difficulty"
            defaultValue="medium"
            className="w-full rounded-lg border px-3 py-2"
          >
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>

        <div>
          <label htmlFor="type" className="mb-2 block text-sm font-medium">
            Question style
          </label>
          <select
            id="type"
            name="type"
            defaultValue="mixed"
            className="w-full rounded-lg border px-3 py-2"
          >
            <option value="behavioral">Behavioral</option>
            <option value="technical">Technical</option>
            <option value="mixed">Mixed</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="count" className="mb-2 block text-sm font-medium">
          Number of questions
        </label>
        <select
          id="count"
          name="count"
          defaultValue="5"
          className="w-full rounded-lg border px-3 py-2"
        >
          <option value="3">3 — Quick practice</option>
          <option value="5">5 — Short interview</option>
          <option value="10">10 — Standard interview</option>
          <option value="15">15 — Comprehensive interview</option>
        </select>
      </div>

      <button
        type="submit"
        className="w-full rounded-lg bg-blue-600 px-4 py-3 font-medium text-white hover:bg-blue-700"
      >
        Start interview
      </button>
    </form>
  );
}
