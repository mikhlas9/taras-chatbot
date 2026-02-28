"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { ChatView } from "@/components/ChatView";

export default function InboxConversationPage() {
  const params = useParams();
  const router = useRouter();
  const userId = params.userId as string;
  const otherUserId = userId as Id<"users">;
  const getOrCreate = useMutation(api.conversations.getOrCreate);
  const [conversationId, setConversationId] = useState<Id<"conversations"> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId || userId === "find") {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setError(null);
    setLoading(true);
    getOrCreate({ otherUserId })
      .then((id) => {
        if (!cancelled) {
          setConversationId(id);
        }
      })
      .catch((e) => {
        if (!cancelled) {
          setError(e?.message ?? "Failed to open conversation");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userId, otherUserId, getOrCreate]);

  if (!userId || userId === "find") {
    router.replace("/inbox/find");
    return null;
  }

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-600 border-t-emerald-400" />
      </div>
    );
  }

  if (error || !conversationId) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-4">
        <p className="text-slate-400">{error ?? "Conversation not found."}</p>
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
