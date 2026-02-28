"use client";

import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface ConversationListProps {
  selectedConversationId: Id<"conversations"> | null;
  onSelectConversation: (id: Id<"conversations">) => void;
}

export function ConversationList({
  selectedConversationId,
  onSelectConversation,
}: ConversationListProps) {
  const previews = useQuery(api.conversations.listWithPreviews);
  const onlineIds = useQuery(api.presence.listOnlineUserIds);

  if (previews === undefined) {
    return (
      <div className="flex justify-center py-8">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-600 border-t-emerald-400" />
      </div>
    );
  }

  if (previews.length === 0) {
    return (
      <div className="px-4 py-8 text-center text-sm text-slate-500">
        <p className="font-medium text-slate-400">No conversations yet.</p>
        <p className="mt-2">
          Click the <strong>&quot;Find users&quot;</strong> tab above, then click a user to start a chat.
        </p>
      </div>
    );
  }

  type Preview = {
    conversationId: Id<"conversations">;
    otherParticipant: { _id: Id<"users">; name: string; imageUrl?: string } | null;
    lastMessage: { content: string; createdAt: number } | null;
    unreadCount: number;
  };
  return (
    <ul className="py-2">
      {(previews as Preview[]).map((p) => {
        const other = p.otherParticipant;
        const name = other?.name ?? "Unknown";
        const imageUrl = other?.imageUrl;
        const isOnline = other && onlineIds?.includes(other._id);
        const isSelected = p.conversationId === selectedConversationId;
        return (
          <li key={p.conversationId}>
            <button
              type="button"
              onClick={() => onSelectConversation(p.conversationId)}
              className={cn(
                "flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition",
                isSelected ? "bg-slate-800" : "hover:bg-slate-800"
              )}
            >
              <div className="relative h-10 w-10 flex-shrink-0 overflow-hidden rounded-full bg-slate-700">
                {imageUrl ? (
                  <Image
                    src={imageUrl}
                    alt={name}
                    fill
                    className="object-cover"
                  />
                ) : (
                  <span className="flex h-full items-center justify-center text-lg font-medium text-slate-400">
                    {name.charAt(0).toUpperCase()}
                  </span>
                )}
                {isOnline && (
                  <span
                    className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-slate-900 bg-emerald-500"
                    title="Online"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium text-white">{name}</span>
                  {p.unreadCount > 0 && (
                    <span className="flex h-5 min-w-[20px] flex-shrink-0 items-center justify-center rounded-full bg-emerald-600 px-1.5 text-xs font-medium text-white">
                      {p.unreadCount > 99 ? "99+" : p.unreadCount}
                    </span>
                  )}
                </div>
                <p className="truncate text-sm text-slate-400">
                  {p.lastMessage
                    ? p.lastMessage.content
                    : "No messages yet"}
                </p>
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
