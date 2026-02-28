"use client";

import { useState } from "react";
import { UserButton } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { ConversationList } from "./ConversationList";
import { UserList } from "./UserList";
import { cn } from "@/lib/utils";

type View = "conversations" | "users";

interface SidebarProps {
  selectedConversationId: Id<"conversations"> | null;
  onSelectConversation: (id: Id<"conversations">) => void;
}

export function Sidebar({
  selectedConversationId,
  onSelectConversation,
}: SidebarProps) {
  const [view, setView] = useState<View>("users");
  const [searchTerm, setSearchTerm] = useState("");
  const currentUser = useQuery(api.users.getCurrent);

  return (
    <>
      <header className="flex h-14 items-center justify-between border-b border-slate-800 px-3">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-white">Chat</span>
          {currentUser && (
            <span className="truncate text-sm text-slate-400">
              {currentUser.name}
            </span>
          )}
        </div>
        <UserButton
          afterSignOutUrl="/"
          appearance={{
            elements: {
              avatarBox: "h-8 w-8",
            },
          }}
        />
      </header>
      <div className="flex border-b border-slate-800">
        <button
          type="button"
          onClick={() => setView("conversations")}
          className={cn(
            "flex-1 cursor-pointer py-3 text-sm font-medium transition",
            view === "conversations"
              ? "border-b-2 border-emerald-500 text-white"
              : "text-slate-400 hover:text-slate-300"
          )}
        >
          Conversations
        </button>
        <button
          type="button"
          onClick={() => setView("users")}
          className={cn(
            "flex-1 cursor-pointer py-3 text-sm font-medium transition",
            view === "users"
              ? "border-b-2 border-emerald-500 text-white"
              : "text-slate-400 hover:text-slate-300"
          )}
        >
          Find users
        </button>
      </div>
      {view === "users" && (
        <div className="border-b border-slate-800 p-2">
          <input
            type="search"
            placeholder="Search by name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>
      )}
      <div className="flex-1 overflow-y-auto">
        {view === "conversations" ? (
          <ConversationList
            selectedConversationId={selectedConversationId}
            onSelectConversation={onSelectConversation}
          />
        ) : (
          <UserList
            searchTerm={searchTerm}
            onSelectUser={onSelectConversation}
          />
        )}
      </div>
    </>
  );
}
