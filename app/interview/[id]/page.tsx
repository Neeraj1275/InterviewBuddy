import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import { getSession, getMessages } from "@/lib/store";
import { ChatThread } from "@/components/chat-thread";

export default async function InterviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { userId } = await auth();
  const session = await getSession(id);
  if (!userId || !session || session.userId !== userId) notFound();
  return <ChatThread session={session} initialMessages={await getMessages(id)} />;
}
