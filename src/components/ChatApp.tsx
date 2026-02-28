"use client";

import { useEffect, useState, useRef } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { Sidebar } from "./Sidebar";
import { ChatView } from "./ChatView";
import { PresenceHeartbeat } from "./PresenceHeartbeat";
import { cn } from "@/lib/utils";

export function ChatApp() {
  const syncUser = useMutation(api.users.syncCurrentUser);
  const currentUser = useQuery(api.users.getCurrent);
  const [selectedConversationId, setSelectedConversationId] = useState<
    Id<"conversations"> | null
  >(null);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const syncRetries = useRef(0);

  useEffect(() => {
    syncUser().catch(() => {});
  }, [syncUser]);

  // If Convex has auth but we're not in the users table yet, retry sync a few times
  useEffect(() => {
    if (currentUser !== undefined && currentUser === null && syncRetries.current < 5) {
      const t = setTimeout(() => {
        syncRetries.current += 1;
        syncUser().catch(() => {});
      }, 500 * syncRetries.current);
      return () => clearTimeout(t);
    }
  }, [currentUser, syncUser]);

  return (
    <div className="flex h-screen bg-slate-950 text-white">
      <PresenceHeartbeat />
      <aside
        className={cn(
          "flex w-full flex-col border-r border-slate-800 bg-slate-900 md:w-80 md:flex-shrink-0",
          mobileChatOpen && "hidden md:flex"
        )}
      >
        <Sidebar
          selectedConversationId={selectedConversationId}
          onSelectConversation={(id) => {
            setSelectedConversationId(id);
            setMobileChatOpen(true);
          }}
        />
      </aside>
      <main
        className={cn(
          "flex flex-1 flex-col min-w-0",
          !selectedConversationId && "hidden md:flex"
        )}
      >
        {selectedConversationId ? (
          <ChatView
            conversationId={selectedConversationId}
            onBack={() => {
              setMobileChatOpen(false);
              setSelectedConversationId(null);
            }}
          />
        ) : (
          <div className="hidden flex-1 items-center justify-center md:flex">
            <p className="text-slate-500">
              Select a conversation or start a new chat.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
