"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { ChatView } from "@/components/ChatView";

export default function InboxGroupChatPage() {
  const params = useParams();
  const router = useRouter();
  const conversationId = params.conversationId as Id<"conversations">;
  const conversation = useQuery(
    api.conversations.get,
    conversationId ? { conversationId } : "skip"
  );
  const currentUser = useQuery(api.users.getCurrent);

  if (!conversationId) {
    router.replace("/inbox");
    return null;
  }

  if (conversation === undefined || currentUser === undefined) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-600 border-t-emerald-400" />
      </div>
    );
  }

  if (!conversation || !currentUser || !conversation.participantIds.includes(currentUser._id)) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-4">
        <p className="text-slate-400">Conversation not found or you’re not a member.</p>
        <button
          type="button"
          onClick={() => router.push("/inbox")}
          className="cursor-pointer rounded-lg bg-slate-700 px-4 py-2 text-white hover:bg-slate-600"
        >
          Back to inbox
        </button>
      </div>
    );
  }

  return (
    <ChatView
      conversationId={conversationId}
      onBack={() => router.push("/inbox")}
    />
  );
}
