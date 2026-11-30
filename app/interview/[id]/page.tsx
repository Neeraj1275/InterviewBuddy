import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import { getSession, getMessages } from "@/lib/store";
import { ChatThread } from "@/components/chat-thread";

export default async function InterviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { userId } = await auth();
  const session = await getSession(id);
  if (!userId || !session || session.userId !== userId) notFound();
  // repair any older messages that were saved without an id
  const messages = (await getMessages(id)).map((m, i) => ({ ...m, id: m.id || `m${i}` }));
  return <ChatThread session={session} initialMessages={messages} />;
}
