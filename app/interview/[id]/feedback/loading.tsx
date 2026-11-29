export default function Loading() {
  return (
    <div className="mx-auto max-w-3xl space-y-4 p-6 sm:p-8">
      <p className="text-sm font-medium text-primary">Analysing your interview…</p>
      <div className="h-8 w-48 animate-pulse rounded bg-muted" />
      <div className="h-40 animate-pulse rounded-2xl bg-muted" />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="h-48 animate-pulse rounded-2xl bg-muted" />
        <div className="h-48 animate-pulse rounded-2xl bg-muted" />
      </div>
    </div>
  );
}
