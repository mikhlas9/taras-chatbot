"use client";

import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import Image from "next/image";
import { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { PinIcon } from "@/components/PinIcon";

type Preview = {
  conversationId: Id<"conversations">;
  isGroup: boolean;
  name: string | null;
  memberCount: number;
  otherParticipant: { _id: Id<"users">; name: string; imageUrl?: string } | null;
  lastMessage: { content: string; createdAt: number } | null;
  unreadCount: number;
  isPinned?: boolean;
};

type FilterTab = "all" | "unread" | "groups";

export function ChatListPanel() {
  const pathname = usePathname();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<FilterTab>("all");
  const [openMenuId, setOpenMenuId] = useState<Id<"conversations"> | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const previews = useQuery(api.conversations.listWithPreviews);
  const onlineIds = useQuery(api.presence.listOnlineUserIds);
  const leaveGroup = useMutation(api.conversations.leaveGroup);
  const deleteConversation = useMutation(api.conversations.deleteConversation);
  const pinConversation = useMutation(api.userConversationPrefs.pinConversation);
  const unpinConversation = useMutation(api.userConversationPrefs.unpinConversation);

  useEffect(() => {
    if (!openMenuId) return;
    const onMouseDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [openMenuId]);

  const isGroupChatPage = pathname?.startsWith("/inbox/group/");
  const currentConversationId = isGroupChatPage ? pathname?.replace("/inbox/group/", "").split("/")[0] : null;
  const currentUserId = pathname?.replace("/inbox/", "").split("/")[0];
  const is1To1Page = currentUserId && currentUserId !== "find" && currentUserId !== "group" && currentUserId.length > 10;

  const filtered =
    previews === undefined
      ? []
      : (previews as Preview[]).filter((p) => {
          const name = p.isGroup
            ? (p.name?.trim() || `Group (${p.memberCount})`)
            : p.otherParticipant?.name ?? "";
          const matchSearch = !searchQuery.trim() || name.toLowerCase().includes(searchQuery.toLowerCase());
          const matchFilter =
            filter === "all" ||
            (filter === "unread" && p.unreadCount > 0) ||
            (filter === "groups" && p.isGroup);
          return matchSearch && matchFilter;
        });

  return (
    <div className="flex h-full flex-col bg-[var(--clay-surface)]">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--clay-border)] px-4">
        <h1 className="text-lg font-semibold text-[var(--clay-text)]">Chats</h1>
        <Link
          href="/inbox/find"
          className="cursor-pointer rounded-xl p-1.5 text-stone-500 transition hover:bg-[var(--clay-surface-hover)] hover:text-stone-700 hover:shadow-[var(--clay-inset)]"
          aria-label="New chat"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        </Link>
      </header>
      <div className="border-b border-[var(--clay-border)] p-2">
        <div className="flex items-center gap-2 rounded-2xl bg-[var(--clay-bg)] px-3 py-2.5 shadow-[var(--clay-inset)]">
          <svg className="h-4 w-4 shrink-0 text-stone-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="search"
            placeholder="Search or start a new chat"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-sm text-[var(--clay-text)] placeholder-stone-400 focus:outline-none"
          />
        </div>
      </div>
      <div className="flex gap-1 border-y border-[var(--clay-border)] px-3 py-2.5">
        {(["all", "unread", "groups"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={cn(
              "cursor-pointer rounded-2xl px-3 py-1.5 text-sm font-medium capitalize transition",
              filter === tab
                ? "bg-emerald-500 text-white shadow-[var(--clay-shadow-sm)]"
                : "text-stone-500 hover:bg-[var(--clay-surface-hover)] hover:text-stone-700 hover:shadow-[var(--clay-inset)]"
            )}
          >
            {tab === "all" ? "All" : tab === "unread" ? "Unread" : "Groups"}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto">
        {previews === undefined ? (
          <div className="flex justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-stone-300 border-t-emerald-500" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-[var(--clay-text-muted)]">
            {searchQuery.trim() || filter !== "all"
              ? "No chats match."
              : "No conversations yet. Use Find user or New group to start."}
          </div>
        ) : (
          <ul className="py-1">
            {filtered.map((p) => {
              const isGroup = p.isGroup;
              const name = isGroup
                ? (p.name && p.name.trim() ? p.name : `Group (${p.memberCount})`)
                : (p.otherParticipant?.name ?? "Unknown");
              const imageUrl = p.otherParticipant?.imageUrl;
              const other = p.otherParticipant;
              const isOnline = other && !isGroup && onlineIds?.includes(other._id);
              const href = isGroup ? `/inbox/group/${p.conversationId}` : other ? `/inbox/${other._id}` : "/inbox";
              const isSelected =
                isGroup
                  ? currentConversationId === p.conversationId
                  : is1To1Page && currentUserId === other?._id;
              return (
                <li key={p.conversationId}>
                  <div
                    className={cn(
                      "group relative flex w-full items-center gap-0 rounded-2xl transition",
                      isSelected ? "bg-[var(--clay-surface-hover)] shadow-[var(--clay-inset)]" : "hover:bg-[var(--clay-surface-hover)] hover:shadow-[var(--clay-inset)]"
                    )}
                    ref={openMenuId === p.conversationId ? menuRef : undefined}
                  >
                    <Link
                      href={href}
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-2.5 pl-3 pr-0 text-left"
                    >
                      <div className="relative h-11 w-11 shrink-0">
                        <div className="relative h-full w-full overflow-hidden rounded-2xl bg-stone-200 shadow-[var(--clay-inset)]">
                          {!isGroup && imageUrl ? (
                            <Image src={imageUrl} alt={name} fill className="object-cover" />
                          ) : (
                            <span className="flex h-full items-center justify-center text-base font-semibold text-stone-500">
                              {isGroup ? (p.name?.trim().charAt(0)?.toUpperCase() ?? "G") : name.charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>
                        {isOnline && (
                          <span
                            className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[var(--clay-surface)] bg-emerald-500"
                            title="Online"
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className={cn("truncate font-medium", isSelected ? "text-[var(--clay-text)]" : "text-stone-600")}>
                            {name}
                          </span>
                          {p.isPinned && (
                            <PinIcon className="h-4 w-4 shrink-0 text-stone-500" size={16} />
                          )}
                        </div>
                        <p className="truncate text-sm text-[var(--clay-text-muted)]">
                          {p.lastMessage ? p.lastMessage.content : "No messages yet"}
                          {isGroup && ` · ${p.memberCount} members`}
                        </p>
                      </div>
                      {p.unreadCount > 0 && (
                        <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-xs font-medium text-white shadow-[var(--clay-shadow-sm)]">
                          {p.unreadCount > 99 ? "99+" : p.unreadCount}
                        </span>
                      )}
                    </Link>
                    <div className="flex shrink-0 flex-col items-end justify-center gap-0 py-2.5 pr-3 pl-0">
                      {p.lastMessage && (
                        <span className="text-xs text-[var(--clay-text-muted)]">
                          {new Date(p.lastMessage.createdAt).toLocaleDateString(undefined, {
                            day: "2-digit",
                            month: "2-digit",
                            year: "2-digit",
                          })}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setOpenMenuId((id) => (id === p.conversationId ? null : p.conversationId));
                        }}
                        className={cn(
                          "flex h-6 w-6 cursor-pointer items-center justify-center rounded text-stone-400 transition hover:bg-[var(--clay-surface-hover)] hover:text-stone-700 opacity-0 group-hover:opacity-100",
                          openMenuId === p.conversationId && "opacity-100"
                        )}
                        aria-label="Chat options"
                      >
                        <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    </div>
                    {openMenuId === p.conversationId && (
                      <div className="absolute right-2 top-full z-50 mt-0.5 min-w-48 rounded-xl border border-[var(--clay-border)] bg-[var(--clay-surface)] py-1 shadow-[var(--clay-shadow)]">
                        <button
                          type="button"
                          className="flex w-full cursor-pointer items-center gap-2 px-3 py-2.5 text-left text-sm text-[var(--clay-text)] transition hover:bg-[var(--clay-surface-hover)]"
                          onClick={async () => {
                            try {
                              if (p.isPinned) {
                                await unpinConversation({ conversationId: p.conversationId });
                              } else {
                                await pinConversation({ conversationId: p.conversationId });
                              }
                              setOpenMenuId(null);
                            } catch (err) {
                              console.error(err);
                            }
                          }}
                        >
                          <PinIcon className="h-4 w-4 shrink-0 text-stone-500" size={16} />
                          {p.isPinned ? "Unpin chat" : "Pin chat"}
                        </button>
                        {isGroup ? (
                          <button
                            type="button"
                            className="flex w-full cursor-pointer items-center gap-2 px-3 py-2.5 text-left text-sm text-[var(--clay-text)] transition hover:bg-[var(--clay-surface-hover)]"
                            onClick={async () => {
                              try {
                                await leaveGroup({ conversationId: p.conversationId });
                                setOpenMenuId(null);
                                router.push("/inbox");
                              } catch (err) {
                                console.error(err);
                              }
                            }}
                          >
                            <svg className="h-4 w-4 shrink-0 text-stone-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                            </svg>
                            Exit group
                          </button>
                          ) : (
                            <button
                              type="button"
                              className="flex w-full cursor-pointer items-center gap-2 px-3 py-2.5 text-left text-sm text-red-600 transition hover:bg-red-50"
                              onClick={async () => {
                                if (!window.confirm("Delete this chat? All messages will be removed for both you and the other person.")) return;
                                try {
                                  await deleteConversation({ conversationId: p.conversationId });
                                  setOpenMenuId(null);
                                  router.push("/inbox");
                                } catch (err) {
                                  console.error(err);
                                }
                              }}
                            >
                            <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                            Delete chat
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
