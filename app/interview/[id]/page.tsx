import { Suspense } from "react";
import { connection } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import { getSession, getMessages } from "@/lib/store";
import { ChatThread } from "@/components/ui/chat-thread";

function InterviewLoading() {
  return (
    <main className="mx-auto max-w-4xl p-6">
      <p className="text-gray-500">Loading your interview...</p>
    </main>
  );
}

export default function InterviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<InterviewLoading />}>
      <InterviewContent params={params} />
    </Suspense>
  );
}

async function InterviewContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();

  const { id } = await params;
  const { userId } = await auth();

  const session = await getSession(id);

  if (!userId || !session || session.userId !== userId) {
    notFound();
  }

  const messages = await getMessages(id);

  return <ChatThread session={session} initialMessages={messages} />;
}
